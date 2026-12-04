/** Search a bounded number of encoding settings. This is deliberately
 * best-effort: browser encoders do not guarantee monotonic byte sizes. */
export type CompressionCandidate = { blob: Blob; width: number; height: number; quality: number };
type CompressionPlan = {
  width: number;
  height: number;
  quality: number;
  targetBytes: number;
  lossless: boolean;
  prepare: (width: number, height: number) => void;
  encode: (quality: number) => Promise<Blob>;
  active?: () => boolean;
};

export async function compressWithTarget(plan: CompressionPlan): Promise<CompressionCandidate> {
  let { width, height } = plan;
  const { targetBytes, lossless, quality, encode, prepare, active = () => true } = plan;
  if (!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096)
    throw new Error('Image dimensions must be 1–4096 pixels per side.');
  if (!Number.isFinite(quality)||quality<.05||quality>1||!Number.isInteger(targetBytes)||targetBytes<0)
    throw new Error('Invalid compression settings.');
  let best: CompressionCandidate|null = null;
  const check = () => { if (!active()) throw new Error('Compression cancelled.'); };
  async function attempt(q: number) {
    check();
    const blob = await encode(q);
    check();
    if (!blob.size) throw new Error('Image encoder returned an empty file.');
    const candidate = { blob,width,height,quality:q };
    if (!best || blob.size<best.blob.size) best = candidate;
    return candidate;
  }
  for (let round=0; round<8; round++) {
    check();
    prepare(width,height);
    const first=await attempt(quality);
    if (!targetBytes||first.blob.size<=targetBytes) return first;
    let smallest=first;
    if (!lossless) {
      let low=.05,high=quality;
      const minimum=low<quality?await attempt(low):first;
      if(minimum.blob.size<smallest.blob.size)smallest=minimum;
      if(minimum.blob.size<=targetBytes) {
        // Keep a successful candidate during search, preferring the largest quality.
        let acceptable=minimum;
        for(let step=0;step<6;step++) {
          const middle=(low+high)/2;
          const trial=await attempt(middle);
          if(trial.blob.size<=targetBytes){low=middle;acceptable=trial;}else high=middle;
        }
        return acceptable;
      }
    }
    if (width===1&&height===1) break;
    const shrink=Math.max(.35,Math.min(.80,Math.sqrt(targetBytes/smallest.blob.size)*.9));
    const nextWidth=Math.max(1,Math.floor(width*shrink));
    const nextHeight=Math.max(1,Math.floor(height*shrink));
    if(nextWidth===width&&nextHeight===height)break;
    width=nextWidth;height=nextHeight;
  }
  if (!best) throw new Error('Could not encode the selected image.');
  return best;
}
