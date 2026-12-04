// Shrinks a phone photo in the browser before upload (a 5 MB photo becomes ~300 KB),
// so uploading works even on a slow mobile connection. The server shrinks it once more.
export async function shrinkImage(file, maxSize = 1600) {
  if (!file.type.startsWith('image/') || file.type === 'image/heic') return file; // let the server handle it
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob ? new File([blob], 'photo.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file; // old browser: send the original
  }
}
