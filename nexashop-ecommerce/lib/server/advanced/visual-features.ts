import sharp from "sharp";

export const visualVersion = 1;
const length = 32;
const colorBins = 64;
const paletteLength = 4 * 4 * 3;
const edgeBins = 9;

export async function imageFeatures(buffer: Buffer) {
  const source = sharp(buffer, { limitInputPixels: 25_000_000 });
  const metadata = await source.metadata();
  if (!["jpeg", "png", "webp"].includes(metadata.format ?? "")) throw new Error("Unsupported image.");
  const pixels = await source.rotate().resize(length, length, { fit: "cover" })
    .flatten({ background: "#efefef" }).toColourspace("srgb").removeAlpha().raw().toBuffer();

  const histogram = new Array<number>(colorBins).fill(0);
  const palette = new Array<number>(paletteLength).fill(0);
  const edges = new Array<number>(edgeBins).fill(0);
  const lum = (offset: number) => (0.299 * pixels[offset] + 0.587 * pixels[offset + 1] + 0.114 * pixels[offset + 2]) / 255;
  let totalWeight = 0;

  for (let y = 0; y < length; y++) {
    for (let x = 0; x < length; x++) {
      const offset = (y * length + x) * 3;
      const [r, g, b] = [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
      const central = x >= 6 && x < 26 && y >= 6 && y < 26;
      const weight = central ? 3 : 1;
      const levels = [r, g, b].map((value) => {
        const level = value * 3 / 255;
        const lower = Math.floor(level);
        return [[lower, 1 - (level - lower)], [Math.min(3, lower + 1), level - lower]];
      });
      for (const [red, rw] of levels[0]) {
        for (const [green, gw] of levels[1]) {
          for (const [blue, bw] of levels[2]) histogram[red * 16 + green * 4 + blue] += weight * rw * gw * bw;
        }
      }
      totalWeight += weight;

      const block = (Math.floor(y / 8) * 4 + Math.floor(x / 8)) * 3;
      palette[block] += r / (255 * 64);
      palette[block + 1] += g / (255 * 64);
      palette[block + 2] += b / (255 * 64);

      if (x < length - 1 && y < length - 1) {
        const dx = lum(offset + 3) - lum(offset);
        const dy = lum(offset + length * 3) - lum(offset);
        const intensity = Math.hypot(dx, dy);
        const angle = (Math.atan2(dy, dx) + Math.PI) % Math.PI;
        const bin = intensity < 0.025 ? 0 : 1 + Math.floor(angle / Math.PI * (edgeBins - 1));
        edges[bin] += weight;
      }
    }
  }
  const totalEdges = edges.reduce((sum, value) => sum + value, 0);
  return [...histogram.map((value) => Math.sqrt(value / totalWeight)), ...palette,
    ...edges.map((value) => Math.sqrt(value / totalEdges))];
}

export function imageDistance(a: number[], b: number[]) {
  if (a.length !== colorBins + paletteLength + edgeBins || a.length !== b.length) return Infinity;
  let colour = 0;
  let layout = 0;
  let texture = 0;
  for (let index = 0; index < a.length; index++) {
    const squared = (a[index] - b[index]) ** 2;
    if (index < colorBins) colour += squared;
    else if (index < colorBins + paletteLength) layout += squared;
    else texture += squared;
  }
  return 0.55 * colour / 2 + 0.3 * layout / paletteLength + 0.15 * texture / 2;
}
