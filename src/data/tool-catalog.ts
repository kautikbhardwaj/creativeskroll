// Single source for the public directory and its structured data.
export const tools = [
  {category:'File conversion', href:'/image-compressor', title:'Image compressor', description:'Reduce image file size for quicker uploads and websites.', keywords:'compress photo picture JPG JPEG PNG WebP 20 KB 50 KB 100 KB 200 KB 500 KB 1 MB reduce size shrink'},
  {category:'File conversion', href:'/image-format-converter', title:'Image format converter', description:'Convert supported images to JPG, PNG, WebP, BMP or AVIF where supported.', keywords:'convert photo picture JPEG JPG PNG WebP BMP AVIF extension change file format'},
  {category:'Resize & crop', href:'/square-image-maker', title:'Square image maker', description:'Crop or fit your image into a square canvas.', keywords:'1:1 1080x1080 square Instagram post profile picture product photo fit no crop'},
  {category:'Resize & crop', href:'/reel-size-maker', title:'Reel image size maker', description:'Prepare a vertical 9:16 still image for Reels and Stories.', keywords:'9:16 1080x1920 portrait vertical Instagram Reels story stories cover still image'},
  {category:'Resize & crop', href:'/bulk-image-resizer', title:'Bulk image resizer', description:'Resize multiple images to consistent dimensions.', keywords:'batch multiple photos dimensions'},
  {category:'Resize & crop', href:'/image-resizer', title:'Image resizer', description:'Resize an image to your chosen pixel dimensions.', keywords:'resize photo picture pixel dimensions width height'},
  {category:'Resize & crop', href:'/youtube-thumbnail-resizer', title:'YouTube thumbnail resizer', description:'Resize a thumbnail image to a 16:9 canvas with fit or crop controls.', keywords:'16:9 1280x720 thumbnail video cover'},
  {category:'Resize & crop', href:'/photo-signature-resizer', title:'Photo & signature resizer', description:'Prepare an existing photo or signature image to exact pixel dimensions.', keywords:'resize scanned signature application form photo dimensions'},
  {category:'Image editing', href:'/image-watermark-maker', title:'Image watermark maker', description:'Add a custom text watermark and download your image privately.', keywords:'mark add text stamp photo'},
  {category:'Size & print', href:'/image-dpi-calculator', title:'Image DPI & print pixel calculator', description:'Calculate print pixel dimensions, effective PPI and aspect ratios.', keywords:'resolution print inches centimetres cm mm pixels dots per inch PPI'},
  {category:'Image editing', href:'/photo-collage-maker', title:'Photo collage maker', description:'Combine two to four photos in a custom layout.', keywords:'photo grid combine pictures layout'},
  {category:'Image editing', href:'/favicon-generator', title:'Favicon generator', description:'Create six downloadable PNG favicon and icon sizes.', keywords:'website icon PNG browser tab'},
  {category:'Colour & typography', href:'/gradient-generator', title:'CSS gradient generator', description:'Create custom colour gradients and copy CSS.', keywords:'CSS linear background color colour'},
  {category:'Resize & crop', href:'/image-cropper', title:'Image cropper, rotator & flipper', description:'Crop to exact pixels, rotate and mirror images privately.', keywords:'crop rotate flip mirror photo picture'},
  {category:'Image editing', href:'/image-blur-pixelation', title:'Image blur & pixelation', description:'Create blur or pixel effects on an image locally.', keywords:'blur pixelate photo picture mosaic'},
  {category:'Colour & typography', href:'/image-color-picker', title:'Image colour picker', description:'Sample exact pixel colours from your image.', keywords:'eyedropper colour color HEX RGB sample picture'},
  {category:'Colour & typography', href:'/color-code-converter', title:'Colour code converter', description:'Convert HEX, RGB and HSL colours instantly.', keywords:'convert colour color HEX RGB HSL'},
  {category:'File conversion', href:'/image-to-pdf', title:'Image to PDF converter', description:'Combine up to ten JPG, PNG or WebP images into a PDF.', keywords:'convert jpg jpeg png webp photo picture document PDF'},
  {category:'Colour & typography', href:'/font-pairing-generator', title:'Font pairing generator', description:'Preview six typography pairs and copy CSS font stacks.', keywords:'typeface lettering typography design CSS fonts'},
  {category:'Size & print', href:'/aspect-ratio-calculator', title:'Aspect ratio calculator', description:'Calculate proportional sizes and compare centred crop or fit.', keywords:'aspect ratio dimensions proportional width height 16:9 4:3 1:1 9:16'},
  {category:'File conversion', href:'/bulk-image-format-converter', title:'Bulk image format converter', description:'Convert up to ten images to your chosen supported format.', keywords:'batch convert photos pictures file format'},
  {category:'Image editing', href:'/social-banner-maker', title:'Social banner maker', description:'Create an original banner with text, typography and custom colours.', keywords:'social media banner header cover'},
  {category:'File conversion', href:'/bulk-image-compressor', title:'Bulk image compressor', description:'Compress up to ten images individually to a target file size.', keywords:'batch compress photos pictures reduce size shrink 50 KB 100 KB 200 KB'},
  {category:'Image editing', href:'/image-grayscale-converter', title:'Black and white image converter', description:'Adjust grayscale strength or create a two-tone effect.', keywords:'black white grey gray grayscale greyscale monochrome photo'},
  {category:'Image editing', href:'/business-card-maker', title:'Business card maker', description:'Design a single-sided card with trim, bleed and safe-area guides.', keywords:'visiting card print bleed'},
  {category:'Colour & typography', href:'/color-palette-generator', title:'Colour palette generator', description:'Generate coordinated brand colours and copy HEX codes.', keywords:'colour color scheme brand hex'},
  {category:'Colour & typography', href:'/color-contrast-checker', title:'Colour contrast checker', description:'Check text and background colours against WCAG thresholds.', keywords:'colour color WCAG accessibility text readability'},
  {category:'Size & print', href:'/social-image-size-planner', title:'Social image size planner', description:'Calculate dimensions for common social aspect ratios.', keywords:'social media size dimensions ratio'},
  {category:'Brand planning', href:'/tools#brand-audit', title:'Brand consistency audit', description:'Check your brand’s visual consistency against eight practical statements.', keywords:'brand audit checklist guidelines identity'},
  {category:'Brand planning', href:'/tools#design-brief', title:'Design brief generator', description:'Prepare a design brief and copy it or review it on WhatsApp.', keywords:'project brief requirements creative questionnaire'},
] as const;

export const toolCategories = ['All tools', 'File conversion', 'Resize & crop', 'Image editing', 'Colour & typography', 'Size & print', 'Brand planning'] as const;

const normalize = (value: string) => value.toLowerCase()
  .replace(/colour/g, 'color')
  .replace(/jpeg/g, 'jpg')
  .replace(/(\d)\s*[×x]\s*(?=\d)/g, '$1x')
  .replace(/(\d)\s*(kb|mb)\b/g, '$1$2')
  .replace(/[^a-z0-9:]+/g, ' ')
  .trim();

export function findTools(query: string, category: string = 'All tools') {
  const keywords = normalize(query).split(/\s+/).filter(Boolean);
  // Ignore common connective words while keeping meaningful file and dimension terms.
  const meaningful = keywords.filter(word => !['a', 'an', 'the', 'to', 'for', 'in', 'on', 'with', 'free', 'online'].includes(word));
  return tools.filter(tool => (category === 'All tools' || tool.category === category) &&
    meaningful.every(word => normalize([tool.title, tool.description, tool.category, tool.keywords].join(' ')).includes(word)));
}
