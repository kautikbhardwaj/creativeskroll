import previewMap from "@/data/image-previews.json";

const previews: Record<string, (string | number)[][]> = previewMap;
const uri = (path: string) => encodeURI(path).replace(/,/g, "%2C");

export function responsiveImage(src: string, sizes: string) {
  const variants = previews[src];
  if (!variants) return {};
  // Use original artwork for unoptimized browsers, while modern browsers
  // choose appropriately sized candidates from this list. No external service.
  return { srcSet: variants.flatMap(([width, path]) => typeof width === "number" && typeof path === "string" ? [`${uri(path)} ${width}w`] : []).join(", "), sizes };
}
