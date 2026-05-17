export function buildImageUrl(request, imagePath) {
  if (!imagePath) return null;
  return `${request.protocol}://${request.host}/uploads${imagePath}`;
}

export function withImageUrl(request, item) {
  if (!item) return item;
  return { ...item, image: buildImageUrl(request, item.image) };
}
