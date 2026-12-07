// The one place that knows which model answers (docs/02-architecture.md, «AI-функції на
// сервері»), for every function that asks one (`ai`, `moderation`). A provider gets a task with a
// prompt and the JSON schema the answer must match, and returns the parsed JSON; checking it
// against the schema is the caller's job. Real providers live in `remoteModels.ts`
// (`openai:<model>`, `gemini:<model>`), each with its key as a function secret. Nothing here
// imports the domain, so a function takes only the tasks it asks.

import { createRemoteProvider, type RemoteDeps } from './remoteModels';

// A picture that goes with the prompt (C4 · Фото продуктів), base64 without a `data:` prefix.
export interface ModelImage {
  mimeType: string;
  data: string;
}

export interface ModelTask {
  name: string;
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  // Pictures the model looks at together with the prompt.
  images?: readonly ModelImage[];
  // The structured input, for providers that do not read prompts (the stand-in).
  input?: unknown;
}

export interface ModelProvider {
  // Written into logs, never shown to users.
  id: string;
  generateJson: (task: ModelTask) => Promise<unknown>;
}

// How the stand-in answers the calling function's tasks.
export type MockAnswer = (task: ModelTask) => unknown;

// Where a real provider finds its key and how it reaches the network. Without them (tests, the
// stand-in) only `mock` answers.
const NO_REMOTE: RemoteDeps = {
  env: () => undefined,
  fetch: () => Promise.reject(new Error('no network')),
};

// `name` comes from `ai_settings.provider`. Null means no provider: the call is `unavailable`.
export const createModelProvider = (
  name: string,
  mock: MockAnswer,
  remote: RemoteDeps = NO_REMOTE,
): ModelProvider | null => {
  if (name === 'mock') return { id: 'mock', generateJson: async task => mock(task) };
  return createRemoteProvider(name, remote);
};
