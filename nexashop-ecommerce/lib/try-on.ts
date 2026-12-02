export function removeLightBorder(pixels: Uint8ClampedArray, width: number, height: number) {
  if (!width || !height) return;
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Uint32Array(total);
  let end = 0;
  function enqueue(index: number) {
    if (visited[index]) return;
    visited[index] = 1;
    const offset = index * 4;
    const channels = [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
    if (pixels[offset + 3] <= 16 || (Math.min(...channels) >= 224 && Math.max(...channels) - Math.min(...channels) <= 24)) {
      queue[end++] = index;
    }
  }
  for (let x = 0; x < width; x++) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(y * width);
    enqueue(y * width + width - 1);
  }
  for (let head = 0; head < end; head++) {
    const index = queue[head];
    pixels[index * 4 + 3] = 0;
    const x = index % width;
    if (x > 0) enqueue(index - 1);
    if (x < width - 1) enqueue(index + 1);
    if (index >= width) enqueue(index - width);
    if (index < total - width) enqueue(index + width);
  }
}
