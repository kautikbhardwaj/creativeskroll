/** Byte-signature detection for raster input. Browser decoders still perform
 * the underlying validation; SVG and unrecognised formats are not loaded. */
export function rasterKind(bytes: Uint8Array): 'jpg' | 'png' | 'webp' | 'gif' | 'bmp' | 'avif' | null {
  const ascii = (start:number,end:number) => String.fromCharCode(...bytes.slice(start,end));
  if ([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)) return 'png';
  if (bytes[0]===255 && bytes[1]===216 && bytes[2]===255) return 'jpg';
  if (ascii(0,4)==='RIFF' && ascii(8,12)==='WEBP') return 'webp';
  if (ascii(0,6)==='GIF87a' || ascii(0,6)==='GIF89a') return 'gif';
  if (ascii(0,2)==='BM') return 'bmp';
  if (bytes.length>=16 && ascii(4,8)==='ftyp') {
    const size=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0,false);
    if(size>=16) {
      if (ascii(8,12)==='avif'||ascii(8,12)==='avis') return 'avif';
      for(let offset=16;offset+4<=Math.min(size,bytes.length);offset+=4)
        if (ascii(offset,offset+4)==='avif'||ascii(offset,offset+4)==='avis') return 'avif';
    }
  }
  return null;
}

/** File names are disambiguated by their original position in the batch. */
export function conversionSuffix(index:number) {
  return 'converted-'+String(index+1).padStart(2,'0');
}
