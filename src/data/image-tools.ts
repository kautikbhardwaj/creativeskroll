export type ImageToolMode = 'convert' | 'square' | 'reel' | 'bulk' | 'resize' | 'youtube' | 'document';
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
  {
    path: '/youtube-thumbnail-resizer', mode: 'youtube', name: 'YouTube thumbnail resizer', title: 'Free YouTube Thumbnail Resizer (16:9) | Creative Skroll',
    description: 'Resize artwork into a 16:9 thumbnail with 1280 × 720 or other standard landscape sizes. Crop or fit, preview and download privately.',
    intro: 'Turn an existing photograph or graphic into a landscape 16:9 thumbnail. Select a target resolution, crop the centre to fill the frame or fit the full image with padding, then download the result. No sign-up or file upload is required.',
    useCase: 'Resizing an original landscape image for a video thumbnail without stretching the subject.',
    tips: ['Choose 1280 × 720 or another 16:9 canvas that suits your artwork.', 'Check how text and faces look in the preview after centre cropping.', 'Use a smaller output resolution or lower JPEG quality if your file exceeds your destination’s size limit.'],
    faqs: [
      { question: 'How do I resize a thumbnail to 16:9?', answer: 'Choose a photo, select a preset such as 1280 × 720, then choose Fill canvas to crop or Fit entire image to add padding without changing proportions.' },
      { question: 'Will this tool create a thumbnail design for me?', answer: 'No. It resizes existing artwork and does not generate new graphics, text or video thumbnails.' },
      { question: 'Does this tool guarantee YouTube accepts my thumbnail?', answer: 'No. Check YouTube’s current upload guidance, including file format and file size limits, before uploading. You can see dimensions and file size in your result.' },
    ],
  },
  {
    path: '/photo-signature-resizer', mode: 'document', name: 'Photo & signature resizer', title: 'Free Photo and Signature Resizer Online | Creative Skroll',
    description: 'Resize an existing photo or signature image to exact pixel dimensions, with white padding and JPEG quality controls. No file upload.',
    intro: 'Prepare an existing photograph or scanned signature for an application form. Enter the required width and height in pixels, choose a white or custom background, and preserve proportions or centre crop. Files stay on your device.',
    useCase: 'Fitting a scanned signature into the pixel dimensions specified by a form while preserving the shape of the signature.',
    tips: ['Read the form instructions and enter the exact dimensions specified there; no single size fits every form.', 'Choose Fit entire image so your signature is not clipped or distorted.', 'Check the downloaded file size and preview. Adjust JPEG quality manually as needed; exact kilobyte targets are not guaranteed.'],
    faqs: [
      { question: 'Can I resize my signature without changing its shape?', answer: 'Yes. Fit entire image preserves proportions while adding padding to fill the requested canvas. A white background is the default.' },
      { question: 'What dimensions should my application photo or signature have?', answer: 'Each destination sets its own requirements. Use the width and height stated by your form rather than relying on the example dimensions in this tool.' },
      { question: 'Can I resize a signature to an exact number of KB?', answer: 'You can lower the JPEG quality and check the resulting file size, but this editor does not automatically target an exact KB value or verify a form’s requirements.' },
    ],
  },
];
