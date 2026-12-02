export function relativeLuminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('Use a six-digit HEX colour.');
  const rgb = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
export function contrastRatio(a: string, b: string): number {
  const x = relativeLuminance(a), y = relativeLuminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function imageHeight(width: number, horizontal: number, vertical: number): number {
  if (![width, horizontal, vertical].every(v => Number.isFinite(v) && v > 0)) throw new Error('Dimensions must be positive.');
  return Math.max(1, Math.round(width * vertical / horizontal));
}
