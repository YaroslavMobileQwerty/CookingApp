import type { ModelImage, ModelProvider, ModelTask } from './model';

// Real model providers over plain `fetch`, no SDK (docs/05-open-questions.md, question 36: OpenAI
// first, then a blind test against Google). A provider is named `<vendor>:<model id>` in
// `ai_settings.provider`, and its key is a function secret; the key never leaves the server.
//
// The JSON schema goes with the request so the model writes the right shape, but it is not
// trusted: the caller parses the answer with the same zod schema and retries once. Schema
// adherence is not made strict, because strict modes need every optional field turned into a
// nullable one, which our schemas do not accept.

export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export interface RemoteDeps {
  env: (key: string) => string | undefined;
  fetch: Fetch;
}

export const REMOTE_VENDORS = {
  openai: { secret: 'OPENAI_API_KEY' },
  gemini: { secret: 'GEMINI_API_KEY' },
} as const;
export type RemoteVendor = keyof typeof REMOTE_VENDORS;

// The longest answer a task may need: a recipe of about 30 steps laid out on tracks.
const MAX_OUTPUT_TOKENS = 8000;
// An edge function call has a wall clock limit; a model that has not answered by then has failed.
const TIMEOUT_MS = 60_000;

const MODEL_ID = /^[A-Za-z0-9._-]{1,80}$/;

export class ModelCallError extends Error {}

// The model ran into the answer-length cap. On a recipe that fits easily it got stuck repeating
// itself, which a second try usually avoids, so the tasks retry it like a refused answer.
export class AnswerCutOffError extends ModelCallError {}

export const parseProviderName = (name: string): { vendor: RemoteVendor; model: string } | null => {
  const [vendor, model, ...rest] = name.split(':');
  if (rest.length > 0 || !model || !MODEL_ID.test(model)) return null;
  return vendor === 'openai' || vendor === 'gemini' ? { vendor, model } : null;
};

const parseJsonText = (text: string | null | undefined, vendor: string): unknown => {
  if (!text) throw new ModelCallError(`${vendor}: empty answer`);
  try {
    return JSON.parse(text);
  } catch {
    throw new ModelCallError(`${vendor}: answer is not JSON`);
  }
};

const post = async (
  deps: RemoteDeps,
  url: string,
  headers: Record<string, string>,
  body: unknown,
) => {
  const response = await deps.fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    // The body may name the problem (bad key, unknown model); it never holds the key itself.
    const detail = (await response.text().catch(() => '')).slice(0, 300);
    throw new ModelCallError(`HTTP ${response.status}: ${detail}`);
  }
  return (await response.json()) as unknown;
};

// The schema name OpenAI asks for: letters, digits, `_` and `-`, up to 64.
const schemaName = (task: ModelTask) => task.name.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64);

interface OpenAiAnswer {
  choices?: {
    message?: { content?: string | null; refusal?: string | null };
    finish_reason?: string;
  }[];
}

// Chat Completions takes a picture as a content part with a data URL.
const openAiUserContent = (prompt: string, images: readonly ModelImage[] = []) =>
  images.length === 0
    ? prompt
    : [
        { type: 'text', text: prompt },
        ...images.map(image => ({
          type: 'image_url',
          image_url: { url: `data:${image.mimeType};base64,${image.data}` },
        })),
      ];

const openAi = (model: string, key: string, deps: RemoteDeps): ModelProvider => ({
  id: `openai:${model}`,
  generateJson: async task => {
    const answer = (await post(
      deps,
      'https://api.openai.com/v1/chat/completions',
      { Authorization: `Bearer ${key}` },
      {
        model,
        messages: [
          { role: 'system', content: task.system },
          { role: 'user', content: openAiUserContent(task.prompt, task.images) },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: schemaName(task), schema: task.schema, strict: false },
        },
        max_completion_tokens: MAX_OUTPUT_TOKENS,
      },
    )) as OpenAiAnswer;
    const choice = answer.choices?.[0];
    if (choice?.message?.refusal) throw new ModelCallError('openai: refused');
    if (choice?.finish_reason === 'length') throw new AnswerCutOffError('openai: answer cut off');
    return parseJsonText(choice?.message?.content, 'openai');
  },
});

interface GeminiAnswer {
  promptFeedback?: { blockReason?: string };
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
}

const gemini = (model: string, key: string, deps: RemoteDeps): ModelProvider => ({
  id: `gemini:${model}`,
  generateJson: async task => {
    const answer = (await post(
      deps,
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      { 'x-goog-api-key': key },
      {
        systemInstruction: { parts: [{ text: task.system }] },
        contents: [
          {
            role: 'user',
            parts: [
              { text: task.prompt },
              // `generateContent` reads an inline picture as a `Blob` part.
              ...(task.images ?? []).map(image => ({
                inlineData: { mimeType: image.mimeType, data: image.data },
              })),
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseJsonSchema: task.schema,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
        },
      },
    )) as GeminiAnswer;
    const blocked = answer.promptFeedback?.blockReason;
    if (blocked) throw new ModelCallError(`gemini: prompt blocked (${blocked})`);
    const candidate = answer.candidates?.[0];
    if (candidate?.finishReason === 'MAX_TOKENS')
      throw new AnswerCutOffError('gemini: answer cut off');
    if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
      throw new ModelCallError(`gemini: stopped (${candidate.finishReason})`);
    }
    const text = candidate?.content?.parts?.map(part => part.text ?? '').join('');
    return parseJsonText(text, 'gemini');
  },
});

// Null when the name is not a remote provider or its key is not set: the call is `unavailable`.
export const createRemoteProvider = (name: string, deps: RemoteDeps): ModelProvider | null => {
  const parsed = parseProviderName(name);
  if (!parsed) return null;
  const key = deps.env(REMOTE_VENDORS[parsed.vendor].secret);
  if (!key) return null;
  return parsed.vendor === 'openai'
    ? openAi(parsed.model, key, deps)
    : gemini(parsed.model, key, deps);
};
