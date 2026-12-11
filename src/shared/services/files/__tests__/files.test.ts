import { reportError } from '~/shared/services/crashReporting';

import { currentFileUri, keepPickedPhoto } from '..';

jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const mockCopy = jest.fn((_to: unknown) => Promise.resolve());
const mockExisting = new Set<string>();

jest.mock('expo-file-system', () => {
  const join = (parts: unknown[]) =>
    parts.map(part => (typeof part === 'string' ? part : (part as { uri: string }).uri)).join('/');
  class File {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    copy(to: unknown) {
      return mockCopy(to);
    }
    get exists() {
      return mockExisting.has(this.uri);
    }
  }
  class Directory {
    uri: string;
    exists = false;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    create() {}
  }
  return { File, Directory, Paths: { document: new Directory('file:///documents') } };
});

describe('keepPickedPhoto (П2, П10)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('copies the picked file into the documents folder, keeping its type', async () => {
    const uri = await keepPickedPhoto('file:///cache/ImagePicker/abc.PNG');
    expect(uri).toMatch(/^file:\/\/\/documents\/pending-photos\/[0-9a-f-]+\.png$/);
    expect(mockCopy).toHaveBeenCalledWith(expect.objectContaining({ uri }));
  });

  it('falls back to the picked file when the copy fails, so the pick still works', async () => {
    mockCopy.mockRejectedValueOnce(new Error('disk full'));
    await expect(keepPickedPhoto('file:///cache/x.jpg')).resolves.toBe('file:///cache/x.jpg');
    expect(reportError).toHaveBeenCalled();
  });
});

describe('currentFileUri', () => {
  beforeEach(() => mockExisting.clear());

  it('keeps a file that is where it was saved', () => {
    mockExisting.add('file:///documents/pending-photos/here.jpg');
    expect(currentFileUri('file:///documents/pending-photos/here.jpg')).toBe(
      'file:///documents/pending-photos/here.jpg',
    );
  });

  it('finds a kept photo by its name after a reinstall moved the folder', () => {
    mockExisting.add('file:///documents/pending-photos/moved.jpg');
    expect(currentFileUri('file:///old-container/Documents/pending-photos/moved.jpg')).toBe(
      'file:///documents/pending-photos/moved.jpg',
    );
  });

  it('answers nothing once the file is gone', () => {
    expect(
      currentFileUri('file:///old-container/Documents/pending-photos/gone.jpg'),
    ).toBeUndefined();
    expect(currentFileUri('file:///cache/ImagePicker/gone.jpg')).toBeUndefined();
  });
});
