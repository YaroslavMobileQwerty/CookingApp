import { ANSWER_LIST_CAP } from '../answerSchema';
import { parallelizeAnswerSchema } from '../parallelize';

const lists = (node: unknown, found: Record<string, unknown>[] = []): Record<string, unknown>[] => {
  if (Array.isArray(node)) node.forEach(child => lists(child, found));
  else if (node && typeof node === 'object') {
    const record = node as Record<string, unknown>;
    if (record.type === 'array') found.push(record);
    Object.values(record).forEach(child => lists(child, found));
  }
  return found;
};

describe('answer schema', () => {
  it('caps the string lists, so a model stuck repeating ids stops at the cap', () => {
    const arrays = lists(parallelizeAnswerSchema());
    const isStrings = (array: Record<string, unknown>) =>
      (array.items as { type?: unknown }).type === 'string';

    expect(arrays.filter(isStrings).length).toBeGreaterThanOrEqual(3);
    arrays.filter(isStrings).forEach(array => expect(array.maxItems).toBe(ANSWER_LIST_CAP));
    arrays
      .filter(array => !isStrings(array))
      .forEach(array => expect(array.maxItems).toBeUndefined());
  });
});
