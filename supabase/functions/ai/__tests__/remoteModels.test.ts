import { createModelProvider } from '../model';
import {
  type Fetch,
  ModelCallError,
  createRemoteProvider,
  parseProviderName,
} from '../remoteModels';

const task = {
  name: 'parallelize',
  system: 'You lay out recipes.',
  prompt: 'Recipe language: uk.',
  schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const setup = (body: unknown, status = 200) => {
  const fetch = jest.fn<ReturnType<Fetch>, Parameters<Fetch>>(async () => reply(body, status));
  const env = (key: string) =>
    ({ OPENAI_API_KEY: 'sk-test', GEMINI_API_KEY: 'g-test' })[key as 'OPENAI_API_KEY'];
  return { fetch, deps: { env, fetch } };
};

const sentBody = (fetch: jest.Mock) => JSON.parse(String(fetch.mock.calls[0]![1].body));

describe('provider names', () => {
  it('reads vendor and model, and refuses anything else', () => {
    expect(parseProviderName('openai:gpt-6-luna')).toEqual({
      vendor: 'openai',
      model: 'gpt-6-luna',
    });
    expect(parseProviderName('gemini:gemini-3.1-flash-lite')).toEqual({
      vendor: 'gemini',
      model: 'gemini-3.1-flash-lite',
    });
    expect(parseProviderName('openai')).toBeNull();
    expect(parseProviderName('openai:')).toBeNull();
    expect(parseProviderName('anthropic:claude-haiku-5-5')).toBeNull();
    expect(parseProviderName('openai:a/b')).toBeNull();
    expect(parseProviderName('openai:a:b')).toBeNull();
  });

  it('has no provider without its key, and only the stand-in without network', () => {
    const { fetch } = setup({});
    expect(createRemoteProvider('openai:gpt-6-luna', { env: () => undefined, fetch })).toBeNull();
    expect(createModelProvider('openai:gpt-6-luna', () => null)).toBeNull();
    expect(createModelProvider('mock', () => null)?.id).toBe('mock');
  });
});

describe('OpenAI', () => {
  it('sends the prompts and schema with the key, and parses the answer', async () => {
    const { fetch, deps } = setup({
      choices: [{ message: { content: '{"ok":true}' }, finish_reason: 'stop' }],
    });
    const provider = createRemoteProvider('openai:gpt-6-luna', deps)!;
    expect(provider.id).toBe('openai:gpt-6-luna');
    await expect(provider.generateJson(task)).resolves.toEqual({ ok: true });

    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test');
    expect(sentBody(fetch)).toMatchObject({
      model: 'gpt-6-luna',
      messages: [
        { role: 'system', content: task.system },
        { role: 'user', content: task.prompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'parallelize', schema: task.schema, strict: false },
      },
    });
  });

  it('fails on a refusal, a cut-off answer, bad JSON and an HTTP error', async () => {
    const cases: [unknown, number][] = [
      [{ choices: [{ message: { content: null, refusal: 'no' } }] }, 200],
      [{ choices: [{ message: { content: '{"ok":' }, finish_reason: 'length' }] }, 200],
      [{ choices: [{ message: { content: 'not json' }, finish_reason: 'stop' }] }, 200],
      [{ error: { message: 'Incorrect API key' } }, 401],
    ];
    for (const [body, status] of cases) {
      const { deps } = setup(body, status);
      await expect(
        createRemoteProvider('openai:gpt-6-luna', deps)!.generateJson(task),
      ).rejects.toBeInstanceOf(ModelCallError);
    }
  });
});

describe('Gemini', () => {
  it('sends the prompts and schema with the key, and joins the answer parts', async () => {
    const { fetch, deps } = setup({
      candidates: [
        { content: { parts: [{ text: '{"ok":' }, { text: 'true}' }] }, finishReason: 'STOP' },
      ],
    });
    const provider = createRemoteProvider('gemini:gemini-3.1-flash-lite', deps)!;
    await expect(provider.generateJson(task)).resolves.toEqual({ ok: true });

    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',
    );
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('g-test');
    expect(sentBody(fetch)).toMatchObject({
      systemInstruction: { parts: [{ text: task.system }] },
      contents: [{ role: 'user', parts: [{ text: task.prompt }] }],
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: task.schema },
    });
  });

  it('fails on a blocked prompt, a cut-off answer and a safety stop', async () => {
    const cases = [
      { promptFeedback: { blockReason: 'SAFETY' } },
      { candidates: [{ content: { parts: [{ text: '{' }] }, finishReason: 'MAX_TOKENS' }] },
      { candidates: [{ content: { parts: [] }, finishReason: 'SAFETY' }] },
    ];
    for (const body of cases) {
      const { deps } = setup(body);
      await expect(
        createRemoteProvider('gemini:gemini-3.1-flash-lite', deps)!.generateJson(task),
      ).rejects.toBeInstanceOf(ModelCallError);
    }
  });
});

describe('C4 · a photo with the prompt', () => {
  const photoTask = {
    ...task,
    name: 'recognize',
    images: [{ mimeType: 'image/jpeg', data: 'aGVsbG8=' }],
  };

  it('Gemini reads it as an inline part after the text', async () => {
    const { fetch, deps } = setup({
      candidates: [{ content: { parts: [{ text: '{"ok":true}' }] }, finishReason: 'STOP' }],
    });
    await createRemoteProvider('gemini:gemini-3.1-flash-lite', deps)!.generateJson(photoTask);

    expect(sentBody(fetch).contents[0].parts).toEqual([
      { text: 'Recipe language: uk.' },
      { inlineData: { mimeType: 'image/jpeg', data: 'aGVsbG8=' } },
    ]);
  });

  it('OpenAI reads it as an image part with a data URL', async () => {
    const { fetch, deps } = setup({
      choices: [{ message: { content: '{"ok":true}' }, finish_reason: 'stop' }],
    });
    await createRemoteProvider('openai:gpt-6-luna', deps)!.generateJson(photoTask);

    expect(sentBody(fetch).messages[1].content).toEqual([
      { type: 'text', text: 'Recipe language: uk.' },
      { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,aGVsbG8=' } },
    ]);
  });
});
