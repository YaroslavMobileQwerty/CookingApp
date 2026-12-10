import { ImageManipulator } from 'expo-image-manipulator';

import { reportError } from '~/shared/services/crashReporting';
import { resizeForUpload } from '~/shared/services/photoResize';

jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const manipulate = jest.mocked(ImageManipulator.manipulate);

const imageOf = (width: number, height: number) => ({
  width,
  height,
  saveAsync: jest.fn(() => Promise.resolve({ uri: `file:///cache/${width}.jpg`, width, height })),
});

const contextFor = (width: number, height: number) => {
  const loaded = imageOf(width, height);
  const context = {
    resize: jest.fn((size: { width?: number; height?: number }) => {
      const scale = (size.width ?? 0) / width || (size.height ?? 0) / height;
      const resized = imageOf(Math.round(width * scale), Math.round(height * scale));
      return { renderAsync: () => Promise.resolve(resized) };
    }),
    renderAsync: jest.fn(() => Promise.resolve(loaded)),
  };
  return context;
};

describe('resizeForUpload', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shrinks a camera photo to 1600 px and makes a 480 px copy, both JPEG', async () => {
    const contexts = [contextFor(4000, 3000), contextFor(4000, 3000)];
    manipulate.mockImplementation(() => contexts.shift() as never);

    const resized = await resizeForUpload('file:///photo.heic');

    expect(resized).toEqual({ photo: 'file:///cache/1600.jpg', thumb: 'file:///cache/480.jpg' });
  });

  it('a tall photo is limited by its height; a small one keeps its size', async () => {
    const tall = contextFor(1200, 2400);
    const small = contextFor(400, 300);
    manipulate.mockReturnValueOnce(tall as never).mockReturnValueOnce(small as never);

    await resizeForUpload('file:///tall.jpg');

    expect(tall.resize).toHaveBeenCalledWith({ height: 1600 });
    expect(small.resize).not.toHaveBeenCalled();
  });

  it('a file it cannot read is reported and uploaded as it is', async () => {
    manipulate.mockImplementation(() => {
      throw new Error('not an image');
    });

    await expect(resizeForUpload('file:///broken')).resolves.toBeNull();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'photoResize');
  });
});
