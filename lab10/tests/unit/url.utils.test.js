import { describe, it, expect } from 'vitest';
import { buildImageUrl, withImageUrl } from '#utils/url.utils';

const request = { protocol: 'http', host: '127.0.0.1:3000' };

describe('buildImageUrl', () => {
  it('returns null for null/empty path', () => {
    expect(buildImageUrl(request, null)).toBeNull();
    expect(buildImageUrl(request, '')).toBeNull();
  });

  it('prefixes path with protocol + host + /uploads', () => {
    expect(buildImageUrl(request, '/42/image.jpg')).toBe(
      'http://127.0.0.1:3000/uploads/42/image.jpg'
    );
  });
});

describe('withImageUrl', () => {
  it('passes through null item', () => {
    expect(withImageUrl(request, null)).toBeNull();
  });

  it('replaces image field with absolute URL', () => {
    const item = { id: 1, device: 'Lamp', image: '/1/image.jpg' };
    const result = withImageUrl(request, item);
    expect(result).toMatchObject({
      id: 1,
      device: 'Lamp',
      image: 'http://127.0.0.1:3000/uploads/1/image.jpg',
    });
  });

  it('keeps image as null when item has no image', () => {
    const item = { id: 2, device: 'Lock', image: null };
    const result = withImageUrl(request, item);
    expect(result.image).toBeNull();
  });
});
