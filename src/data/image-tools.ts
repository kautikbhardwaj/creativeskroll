export type ImageToolMode = 'convert' | 'square' | 'reel' | 'bulk' | 'resize';
export type ImageToolInfo = { path: string; mode: ImageToolMode; name: string; title: string; description: string; intro: string; useCase: string; tips: string[]; faqs: { question: string; answer: string }[] };

export const imageTools: ImageToolInfo[] = [
  {
    path: '/image-format-converter', mode: 'convert', name: 'Image format converter', title: 'Free Image Format Converter Online | Creative Skroll',
    description: 'Convert browser-supported images to JPG, PNG, WebP, BMP or AVIF when available. Private, no upload or sign-up.',
    intro: 'Choose an image and convert it to a new format. JPEG is widely compatible, PNG preserves transparency, WebP is efficient for the web, and BMP is uncompressed. AVIF encoding is available in browsers that support it.',
    useCase: 'Converting a product PNG to WebP for a storefront, or a WebP file to JPEG for a service that requires JPG.',
    tips: ['Choose PNG or WebP when you need transparency.', 'JPEG and BMP flatten transparent areas against a white or chosen background.', 'Keep an original copy if you need full-quality files, animation or original metadata.'],
    faqs: [
      { question: 'Can I convert any format to any format?', answer: 'Only formats your browser can decode can be imported. JPEG, PNG, WebP, GIF, BMP and AVIF are typical examples; HEIC, TIFF and RAW support varies. Export is JPEG, PNG, WebP, BMP or AVIF where encoding is supported. SVG, PDF and video files are not supported.' },
      { question: 'Will animated GIFs remain animated?', answer: 'No. This tool exports a single still frame. It is not an animation or video converter.' },
    ],
  },
  {
    path: '/square-image-maker', mode: 'square', name: 'Square image maker', title: 'Free Square Image Maker – 1:1 Photo Resize | Creative Skroll',
    description: 'Make any supported photo square for social posts, product photos and profile images. Fit or crop to 1:1 without uploading.',
    intro: 'Turn a landscape or portrait photo into a square image. Fit the complete image with padding, or crop the centre to fill a 1:1 canvas.',
    useCase: 'Preparing a portrait product photo for a consistent square e-commerce gallery without cutting off its edges.',
    tips: ['Use Fit entire image to preserve every part of your photo.', 'Use Fill canvas for a centre crop that reaches all four edges.', 'Choose the padding colour to match your feed or brand.'],
    faqs: [
      { question: 'What dimensions does a square image have?', answer: 'A square image has equal width and height, such as 1080 × 1080 pixels. Choose a size that fits your destination.' },
      { question: 'Can I make a picture square without cropping?', answer: 'Yes. Choose Fit entire image, add padding and select a background colour. The original aspect ratio is preserved.' },
    ],
  },
  {
    path: '/reel-size-maker', mode: 'reel', name: 'Reel & story size maker', title: 'Free Reel Size Maker – 9:16 Image Resizer | Creative Skroll',
    description: 'Resize still images to a vertical 9:16 canvas, such as 1080 × 1920, for short-form video covers and stories. Browser-only.',
    intro: 'Prepare a still image for a vertical reel cover, story or short-form video frame. Select a 9:16 size and choose to pad or centre-crop the image.',
    useCase: 'Turning a landscape campaign photo into a tall background image for a reel cover or story template.',
    tips: ['Use fit mode when text or important details touch the edges.', 'Keep important content near the centre because platforms may crop previews or add controls.', 'Exported files are still images, not finished reel videos.'],
    faqs: [
      { question: 'What is a 9:16 reel image size?', answer: 'A common full-height vertical canvas is 1080 × 1920 pixels, which is a 9:16 width-to-height ratio. This tool also provides smaller and larger proportional presets.' },
      { question: 'Can I resize a reel video?', answer: 'No. This page creates still images for covers, posters and design frames. It does not edit or generate video.' },
    ],
  },
  {
    path: '/bulk-image-resizer', mode: 'bulk', name: 'Bulk image resizer', title: 'Free Bulk Image Resizer Online | Creative Skroll',
    description: 'Resize up to ten photos in your browser, preserving aspect ratios or fitting an exact canvas. Download each result privately.',
    intro: 'Select several product or portfolio images and apply the same output settings to every file. Choose a maximum size to keep their proportions, or use exact dimensions for a uniform canvas.',
    useCase: 'Optimizing a small set of product thumbnails for an online shop, without uploading each photo to a separate service.',
    tips: ['Process up to ten files at a time, with a combined input limit of 60 MB.', 'Preserve proportions when you need images of varying aspect ratios.', 'Use the individual download button for each result.'],
    faqs: [
      { question: 'How many images can I resize at once?', answer: 'Up to ten, with a 25 MB limit per file and 60 MB limit for the batch. Files are decoded and processed sequentially in your browser.' },
      { question: 'Will every photo be forced to the same aspect ratio?', answer: 'Only if you choose exact dimensions. Maximum-size mode scales down each image while maintaining its proportions.' },
    ],
  },
  {
    path: '/image-resizer', mode: 'resize', name: 'Image resizer & crop maker', title: 'Free Online Image Resizer & Crop Maker | Creative Skroll',
    description: 'Resize a photo to custom pixel dimensions, centre crop, fit with padding or stretch. Private local browser processing.',
    intro: 'Choose the width and height for a photo, advertisement or thumbnail. Keep its aspect ratio within a maximum size, fit it on an exact canvas, or centre-crop to fill the space.',
    useCase: 'Preparing a marketing asset for a website banner with a custom width and height.',
    tips: ['Set an exact canvas to create a fixed-size deliverable.', 'Use maximum-size mode to avoid stretching and unnecessary upscaling.', 'Use centre crop only if content near the edges can be removed.'],
    faqs: [
      { question: 'Can I resize an image without losing its proportions?', answer: 'Yes. Use maximum-size mode to reduce its dimensions proportionally, or choose Fit entire image to preserve proportions within an exact-size canvas.' },
      { question: 'Can the image be made sharper by enlarging it?', answer: 'Enlargement creates more pixels but cannot restore real detail lost in a low-resolution original.' },
    ],
  },
];
