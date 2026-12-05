export type Article = {
  slug: string;
  title: string;
  description: string;
  intro: string;
  sections: [string, string][];
  service: string;
  examples?: string[];
  showreel?: boolean;
  resources?: { href: string; label: string }[];
  checklist?: string[];
  faqs?: { question: string; answer: string }[];
};
export const articles: Article[] = [
 {slug:'logo-vs-brand-identity',title:'Logo design vs brand identity: what does your business need?',description:'Understand the difference between a logo and a complete brand identity, with a practical checklist for choosing scope.',intro:'A logo is a recognisable mark. Brand identity is the broader visual system that makes a business recognisable and consistent across every customer touchpoint.',sections:[['When a logo is enough','A new business with a narrow initial launch may need a distinctive mark with basic colour and typography guidance. Consider where it must appear: storefront signs, invoices, packaging, profile icons and small screens.'],['When you need a brand identity','If multiple people will create marketing materials, or you sell across several channels, a documented visual system can help reduce inconsistent design. It can include permitted logo versions, spacing, type, colour and real usage examples.'],['What to include in your brief','Explain your audience, existing visual assets, competitor landscape, target applications, and business goals. Ask for a clear list of file formats, ownership terms and revision boundaries before work begins.']],service:'/services/brand-identity'},
 {slug:'restaurant-branding-checklist',title:'Restaurant branding checklist: before you open your doors',description:'A practical checklist for restaurant logo, menu, packaging and social media design.',intro:'Restaurant branding should make it easy for people to recognise, find and remember your restaurant, from the signboard to a takeaway order.',sections:[['Define the customer experience','Decide the audience, price positioning, food concept and atmosphere. A family restaurant and a premium tasting menu need different visual cues, even if they offer similar cuisines.'],['Design for real environments','Check logo legibility at small sizes and on signs; maintain clear menu hierarchy and readable typography. Confirm the printer’s dimensions, bleed and materials before finalising print assets.'],['Create a connected launch kit','Coordinate menu layouts, takeaway labels, social announcements, storefront graphics and ordering illustrations. Start with the most important customer touchpoints instead of designing every possible asset.']],service:'/services/brand-identity'},
 {slug:'prepare-a-design-brief',title:'How to prepare a graphic design brief',description:'Save time and communicate clearly with a designer using this brief structure.',intro:'A good design brief tells the designer what the business needs to achieve, who it needs to reach and what deliverables are required. It leaves room for creative solutions.',sections:[['Describe the business','Share what you sell, your primary audience, your brand values and current assets. Explain the context in which customers encounter your business.'],['Set measurable objectives','State whether you need awareness, clearer communication, a launch asset or a consistent identity. List the formats and channels you expect to use, alongside timing and constraints.'],['Agree the scope','Discuss review points, revision limits, file formats, usage rights and dependencies. Share references as inspiration rather than asking for an exact copy.']],service:'/services'},
 {slug:'social-media-design-consistency',title:'How to keep social media designs consistent',description:'Build recognisable campaign graphics through templates, typography, spacing and visual guidelines.',intro:'Consistency does not mean every post should look identical. A recognizable visual system allows variety while preserving the signals that make your brand distinct.',sections:[['Create a small template system','Start with recurring content types such as announcements, educational posts, product highlights and promotions. Establish text hierarchy, safe areas and adaptable layouts.'],['Design for the channel','Use the correct aspect ratio and check legibility on mobile. Keep important copy and branding away from areas that interface elements may cover.'],['Review and iterate','Check whether graphics are aligned with actual campaign objectives. Retain the components that serve the audience and refine layouts that are difficult to read.']],service:'/services/social-media-design'},
  {
    slug: "logo-design-quote",
    title: "How much does logo design cost? Compare quotes without guessing",
    description: "Learn which deliverables, revisions, research and handover requirements influence a logo design quote, and what to check before hiring a designer.",
    intro: "There is no single useful price for a professional logo without understanding the scope. A fair quote compares the same set of deliverables, revision boundaries, usage needs and file formats. Creative Skroll prepares project-specific estimates after understanding the business brief.",
    sections: [
      ["Decide what you are actually buying", "Ask whether the scope covers an original primary logo, alternative arrangements, a simplified mark for small spaces, or a complete identity system. A logo and a brand identity are different projects. Starting with a precise list of needs makes otherwise similar quotes easier to compare."],
      ["Consider the required design exploration", "A business launching in an established category may need research into competitors and audience expectations. A redesign may also require reviewing existing visual equity and documenting which visual elements should stay. Confirm that proposed concepts and review steps are included in the quote."],
      ["Check the number and scope of revisions", "Agree which deliverables are reviewed, how feedback will be consolidated and what counts as a new concept. A change to an approved design direction is not the same as a small adjustment to a logo. Plan a final approval point before preparing production files."],
      ["Compare file formats and ownership", "Vector files are useful for scalable applications such as signs and print. Raster exports serve other everyday uses, including web and social media. Ask for the required colour versions, file formats, source files, usage rights and any third-party font or asset licences. Confirm legal ownership in the actual agreement."],
      ["Explain where the logo will be used", "A logo for a food outlet may need to work on stickers, packaging, menus and signage. A digital brand may prioritize app or profile icons and web graphics. List these examples in the request so the designer can scope realistic usage checks."],
      ["Request a written, like-for-like comparison", "Instead of comparing one number alone, put deliverables, timeline, revision rounds, client-supplied assets, handover, and exclusions into the same table for each designer. A cheaper quote with different scope is not automatically better value."]
    ],
    service: "/services/logo-design",
    examples: ["logo-1", "logo-4", "logo-7"],
    checklist: ["Business name, audience and visual direction", "Primary mark, variants and intended applications", "Number of design directions and review steps", "Timeline, revision limits and payment terms", "Final export formats, source files and usage rights"],
    faqs: [
      { question: "Can Creative Skroll quote a logo price before seeing the brief?", answer: "Provide a short overview of the brand, intended applications and desired deliverables first. Creative Skroll does not publish a single fixed price for every logo project." },
      { question: "Should I ask for a logo and brand identity together?", answer: "If you need a consistent visual system across multiple applications, scope the identity alongside the logo. If you only need the mark, discuss a smaller initial project and future requirements." }
    ]
  },
  {
    slug: "print-ready-packaging-design",
    title: "Print-ready packaging design: what to prepare before the designer starts",
    description: "Prepare product data, printer dielines, bleed, materials and approvals before designing retail packaging, tags or labels.",
    intro: "Packaging design starts with production constraints as well as visual choices. Before commissioning artwork, the business should obtain the manufacturer's exact dimensions and production specifications and supply approved product information to the designer.",
    sections: [
      ["Get the finished dimensions and dieline", "Ask your packaging manufacturer for the actual dieline or layout template. A dieline indicates where the material is cut, folded or joined; artwork intended for those panels must respect the manufacturer's boundaries. Do not estimate dimensions from a photograph."],
      ["Supply the product content", "Compile the approved product name, description, variants, instructions, barcode and any mandatory declarations your business is required to include. Keep a single approved text source to prevent different versions of the same package from contradicting each other."],
      ["Choose materials and finishing requirements", "Paper, flexible film, tags and cartons may have different production constraints. Ask the manufacturer about bleed, safe areas, colour setup, coating and finishes. An on-screen preview is not a substitute for approving a physical proof."],
      ["Plan the visual hierarchy", "Make the product identity, variant and important information easy to distinguish at its actual printed size. Test how the design reads at a shelf-viewing distance and in realistic lighting, rather than only when enlarged on a monitor."],
      ["Build a design system for multiple variants", "Decide which design elements remain common and which change between flavors, sizes or product lines. A clear shared system helps the customer recognize a product family without confusing individual variants."],
      ["Review and approve production artwork", "Ask your printer to confirm file requirements and perform a technical review of the artwork. The brand owner should separately verify the accuracy of product information and legal declarations, then approve the proof before authorizing production."]
    ],
    service: "/services/print-packaging",
    examples: ["tag-1", "tag-2", "catalogue-1"],
    checklist: ["Manufacturer-provided dieline and finished dimensions", "Approved text and product information", "Brand guidelines and licensed image assets", "Colour, bleed and finish specifications", "Variant list and physical proof review responsibility"],
    faqs: [
      { question: "Does a designer automatically know my printer's specifications?", answer: "No. Production tolerances and file requirements vary, so obtain them directly from the printer or packaging supplier." },
      { question: "Who approves mandatory packaging information?", answer: "The business commissioning the design should approve required legal and product information. The designer can place supplied copy, but that is not a regulatory compliance certification." }
    ]
  },
  {
    slug: "meta-ad-creative-brief",
    title: "How to write a Meta ad creative brief for a graphic designer",
    description: "Prepare a campaign objective, offer, visual direction, copy, placements and creative variants for Facebook and Instagram advertising design.",
    intro: "A Meta ad creative brief should tell the designer who the campaign is for, what it offers, what the audience should do and where the visual will run. That helps the designer create assets with purpose rather than simply making a graphic attractive.",
    sections: [
      ["Identify the campaign objective", "A new product introduction, an event registration and a promotional offer need different visual priorities. Explain the audience's existing knowledge of the brand and the action you want them to take after seeing the asset."],
      ["Supply the offer and accurate copy", "Provide the approved headline, relevant price or offer terms, call to action, expiry details and a link to the destination. Specify whether the designer should use supplied wording exactly or explore layout-friendly alternatives for approval."],
      ["List placements and output formats", "Tell the designer which assets the media team plans to use, such as feed posts, stories or other campaign placements. Check current platform requirements when exporting rather than assuming one composition can be cropped everywhere without loss."],
      ["Prepare the brand assets", "Share current logos, colours, typography, product images, examples of approved recent graphics, and any restrictions on image usage. Asset ownership and permissions should be resolved before a campaign is published."],
      ["Scope variants without confusing the test", "If the campaign needs several executions, decide what each version is intended to vary: imagery, visual hierarchy, message or format. Coordinate the testing approach with the media buyer rather than expecting design alone to prove campaign performance."],
      ["Check the final creative before launch", "Review legibility on a small screen, consistency with the destination, accuracy of promotional details and the presence of any required disclosures. Confirm the approved exports, then hand them to the campaign team. Design work and media spending are separate scopes."]
    ],
    service: "/services/meta-ad-creatives",
    examples: ["meta-1", "meta-2", "meta-5"],
    checklist: ["Campaign goal, audience and intended next action", "Approved offer, headline and call to action", "Target placements and asset formats", "Brand and product images with usage permissions", "Creative variants, delivery deadline and approval owner"],
    faqs: [
      { question: "Does a graphic designer need access to my Meta Ads account?", answer: "Not necessarily for asset design. A designer can usually work from a clear brief and brand assets. Account management and ad deployment should be scoped separately." },
      { question: "How many creative variants should I order?", answer: "The right number depends on the planned campaign, placement requirements, budget and testing approach. Agree the intended variations with your campaign team." }
    ]
  },
  {
    slug: "fashion-brand-launch-design",
    title: "Fashion brand launch design: a practical visual asset checklist",
    description: "Plan a cohesive visual launch for a fashion or retail business, including identity, product tags, collection banners and social posts.",
    intro: "A fashion launch should communicate the collection's identity across product packaging, online listings, promotional banners and social content. Prioritize the assets shoppers actually encounter first, then extend the visual system as additional collections require it.",
    sections: [
      ["Define the brand positioning and customer", "Describe the audience, the product range, the price positioning and the customer experience you want to create. A collection of activewear, premium occasionwear or casual basics may require different visual treatment and messaging."],
      ["Build identity around real touchpoints", "Decide how the visual identity needs to appear on garment tags, packaging, digital profile icons, storefronts and printed materials. Identify common constraints such as small tag sizes, limited colour production and image cropping."],
      ["Plan the collection photography and visual direction", "Create a shared direction for the visual mood, styling, product photography and typography. Confirm that product images are accurate and cleared for use. The designer can then build artwork from consistent source material."],
      ["Prepare hangtags and physical artwork", "Collect exact tag dimensions, approved product details and printer instructions. Plan a hierarchy that makes the brand and useful information readable without overwhelming a small printed surface."],
      ["Make the digital launch kit", "Prepare a collection banner, launch announcement and product-focused social graphics around the same visual language. List the channels and formats needed before asking for a quote so versions and exports can be included in the scope."],
      ["Create reusable design guidelines", "Record the approved colour references, typography, logo variants and image treatment. When a new promotion or seasonal collection launches, apply the underlying identity rather than inventing a new style for every campaign."]
    ],
    service: "/services/brand-identity",
    examples: ["tag-1", "banner-5", "banner-6"],
    checklist: ["Audience and collection positioning", "Logo variants, colours and typography", "Product photography and usage rights", "Hangtag and packaging dimensions", "Launch banners, announcements and product creatives"],
    faqs: [
      { question: "Can I order only launch graphics without a new logo?", answer: "Yes, a brand with an established identity can enquire about collection banners, campaign designs and social media assets using its existing guidelines." },
      { question: "Can the same design be used on tags, banners and Instagram?", answer: "The visual system can be shared, but each format needs its own layout and production checks. Agree the required versions before work begins." }
    ]
  },
  {
    slug: "motion-graphics-vs-video-editing",
    title: "Motion graphics vs video editing: which service does your project need?",
    description: "Understand the difference between animation-led graphics and footage-led editing, and scope a promotional film, event recap or brand video.",
    intro: "Motion graphics animate visual elements such as type, illustrations, logos or shapes. Video editing assembles and refines recorded footage and sound into a coherent sequence. Many promotional films combine both, but the work should be scoped around the message and final deliverable.",
    sections: [
      ["Choose the service based on your source material", "If your project has recorded footage from an event, interview or product shoot, editing may be the main requirement. If you need an animated explanatory message or a graphic-led sequence without footage, motion design may be a more suitable starting point."],
      ["Define the viewer and message", "Identify who should watch the video and what they need to understand. A short promotional cut needs a clear central message, while an event recap may prioritize an authentic sequence and atmosphere. Decide what information must appear in captions or graphics."],
      ["Confirm the creative inputs", "List available footage, brand assets, reference material, approved wording and music or voice assets. Agree who provides each item and who holds the rights. Do not assume that music popular on a social platform can be used in every client video."],
      ["Discuss animation and editing complexity", "A straightforward footage edit differs from a sequence involving custom animated illustrations, complex typography or visual effects. Describe the expected treatment and provide references that explain style and pacing, without requiring imitation of another creator's work."],
      ["Scope delivery length, formats and reviews", "Confirm the intended runtime, aspect ratios, channel requirements and any subtitle files. If you need short cutdowns from a longer video, specify how many and whether each version requires a separate message or layout. Agree on review and revision milestones before production."],
      ["Review the intended channel", "Test whether the sequence remains understandable on the intended device and in contexts where viewers may not hear audio. Check text legibility, captions, brand treatment and final export quality. Request a quote based on the complete set of requirements."]
    ],
    service: "/services/motion-graphics",
    showreel: true,
    checklist: ["Objective and audience", "Runtime and target channels", "Footage and brand asset availability", "Animation, text, audio and subtitle needs", "Number of versions and feedback milestones"],
    faqs: [
      { question: "Can a brand film combine motion graphics with recorded footage?", answer: "Yes. A film may use footage editing as its foundation and motion graphics for titles, brand elements or explanatory sequences. Scope both parts of the work." },
      { question: "How do I get a motion or editing quote from Creative Skroll?", answer: "Share your brief, target duration, available source material and a description of the desired visual treatment. Creative Skroll features event films and brand promotions in its motion portfolio." }
    ]
  },
  {
    slug: "design-file-handover-checklist",
    title: "Design file handover checklist: what should a business receive?",
    description: "Plan your design handover with a practical checklist of editable source files, final exports, fonts, asset licences, usage rights and acceptance checks.",
    intro: "A useful design handover contains the agreed files for everyday use plus any editable materials needed for future work. An editable file and a finished export serve different purposes: one lets an appropriate editor make changes, while the other is ready for a defined channel or production workflow. Agree what you need before approving the project scope, not after the design is finished.",
    sections: [
      ["Start with the people who will use the files", "Think beyond the person commissioning the artwork. A marketing team may only need export-ready images and reusable templates, while another designer may need an editable master. A printer needs the files and technical setup specified for that job. List who will receive which files, what software they can use, where the design will appear, and whether they need to update text, artwork or dimensions later."],
      ["Distinguish editable source files and finished deliverables", "An editable master might be a layered illustration or image file, a layout document, a motion project or a shared design document. It may contain objects, layers, text, effects and references to linked assets. An exported file is produced from that master for a particular purpose. A PDF can be an excellent print deliverable, but not every PDF preserves editable objects. A PNG or JPG contains pixels rather than a reusable collection of editable design layers. Confirm which editable file types, software versions and dependencies are included, and whether drafts or unused concepts are excluded."],
      ["Match formats to actual applications", "For a logo, consider scalable vector artwork (such as SVG or a suitable vector PDF), transparent PNG versions for documents and digital graphics, and agreed colour variations. Confirm that the vector file actually contains vector artwork, rather than just an embedded raster image. For campaign graphics, list the required pixel dimensions and whether JPG, PNG or another supported image format is preferred. For print or packaging, ask the supplier for the required page dimensions, bleed, colour setup and export specification, then review the proof. For motion work, scope the final video format, aspect ratios, caption files if needed and whether the editable timeline and linked media are required."],
      ["Check fonts, stock assets and project dependencies", "Ask for a list of fonts with their names, styles and the applicable source or licensing information. Editable text may require the recipient to obtain a compatible font licence. Outlined text can preserve the look of some artwork but may remove easy text editing, so request the appropriate versions separately if needed. For photographs, illustrations, icons, audio, stock video and software plug-ins, clarify whether assets can be provided, which licences cover intended use and what future editors must obtain themselves. Do not assume a font or asset may be redistributed simply because it appears in the design."],
      ["Agree ownership, permitted use and transfer terms", "File access, software access, copyright ownership and permission to use the design are separate questions. Ask which final approved materials are covered, whether the business may use or modify them in the intended channels, whether other designers or suppliers may work with them, and when any agreed rights or access take effect. Clarify how rejected concepts, pre-existing assets, third-party materials and portfolio use are treated. Record the answers in the actual agreement and obtain appropriate professional advice if legal interpretation matters. This checklist provides project-planning questions, not legal advice or a promise that any particular terms apply."],
      ["Request a simple folder structure and handover note", "One practical approach is to use folders named Final exports, Editable masters, Linked assets, and Instructions and licences. Add a short note naming the approved version, which files to use for specific channels, required software or font setup, any missing dependencies and relevant print specifications. Separate obsolete drafts from approved artwork, and avoid including customer information or unrelated working files in a shared handover. If you are maintaining files in a shared workspace, agree how access, permissions and download copies will be handled."],
      ["Review the delivered files before closing the project", "Open exports independently, check the approved wording and imagery, and compare dimensions and colour versions with the brief. Open any agreed editable masters in the relevant software, identify missing fonts or links, and test a simple copy or layout change if future editing is required. For print, ask the supplier to check specifications and review a proof rather than relying on a screen preview alone. Keep a backed-up approved version. The free SkrollKit tools directory contains an image format converter, print pixel calculator and colour contrast checker for practical checks; these do not restore missing editable layers or certify production readiness."]
    ],
    service: "/services/brand-identity",
    checklist: [
      "Agreed deliverables list by channel, audience, dimensions and file format",
      "Editable masters, required software version and final exported files",
      "Linked assets, font names, licensing information and any dependencies",
      "Actual agreement covering intended usage, ownership questions and access",
      "Approved version labels, usage instructions and secure access or file transfer",
      "Independent opening and visual review of final files; supplier proof if relevant"
    ],
    faqs: [
      { question: "Is a JPG or PNG the editable source file?", answer: "Generally no. A raster export contains pixels, not the original layered or vector construction. You can modify the image itself, but it may not be practical to change individual text or design elements. Ask for an editable master if future changes are needed." },
      { question: "Does receiving a source file automatically settle ownership or usage rights?", answer: "Do not infer ownership or permitted use from having a copy of an editable file. Review the actual project agreement and any third-party licences. Confirm questions about legal interpretation with a qualified professional." },
      { question: "Which files should I provide to my printer?", answer: "First get written artwork specifications from the printer, including dimensions, bleed, colour setup and format. Supply the corresponding agreed production export and review the printer's proof. Requirements vary by supplier and job." },
      { question: "Can a designer hand over every font, image or plug-in used?", answer: "Not necessarily. Some assets or software have restrictions on transfer, redistribution or use. Ask for an asset and dependency list, copies where permitted, and instructions on how to obtain any required licences." }
    ]
  },
];

// Restore established search URLs with original, scope-based guidance.
// Prices remain project-specific; these guides distinguish buyer intent from service pages.
articles.push(
  {
    slug: "motion-graphics-cost-india-2026",
    title: "How much do motion graphics cost in India? A practical quote guide",
    description: "Understand motion graphics pricing in India: animation complexity, runtime, footage, sound, revisions and exports. Compare quotes and prepare your project brief.",
    intro: "Motion graphics cost depends on what needs to be designed, animated and delivered—not just the video's duration. A short custom animation can require more work than a longer edit of supplied footage. Creative Skroll prepares project-specific quotes after reviewing the creative brief, source materials and intended use; there is no single published price for every project.",
    sections: [
      ["Start with the type of video", "An animated logo reveal may need one approved mark, a motion treatment and a few export sizes. A product explainer may also need a visual storyboard, custom illustrations, on-screen text and scene transitions. Editing existing event footage requires selecting and arranging clips, while motion-led storytelling involves designing and animating graphical elements. Ask which of these tasks the quotation actually covers."],
      ["Compare the scope of three example briefs", "For a 6-second logo reveal, list the logo assets, animation approach, background variants and final formats. For a 15-second product promotion, list the product visuals, approved offer, scene sequence, captions and a vertical export. For a 60-second explainer, identify script approval, illustration complexity, the number of scenes, voiceover and sound. These are illustrative scopes, not fixed packages or pricing promises. Length alone does not make them comparable."],
      ["Account for the look and production effort", "Simple typography animation may reuse existing brand elements; custom illustrations, compositing or detailed motion sequences may require additional design and iteration. Share two or three style references, describe the movement you want and clarify which visual assets already exist. References are a guide to direction, not a request to reproduce another studio's work."],
      ["Separate production costs from design and editing", "Clarify whether you will supply approved footage, a script, voice recording, music and brand files. If the project requires shooting, licensed stock, a voice artist, new illustration or other specialist work, ask whether those are included, excluded or separately authorised. Confirm usage permissions before production."],
      ["Decide the deliverables before comparing quotes", "A master video and platform-ready cutdowns are different deliverables. Specify runtime, aspect ratios (such as 9:16 vertical and 16:9 landscape), caption requirements, resolution, and whether alternate durations or languages are needed. Different compositions may need more than a simple crop. Agree if editable project files and linked assets are part of the handover."],
      ["Compare revision and timing arrangements", "A useful schedule includes a direction or storyboard approval, a rough motion review and final delivery. Agree who approves the brief and who consolidates feedback. Ask what changes are included after each approval and what triggers additional scope. Share necessary deadlines and allow time for asset preparation, feedback and exports."],
      ["Get an estimate you can evaluate", "Send a short brief including purpose, audience, reference style, approximate duration, available assets, output list, review contact and deadline. Ask for the scope, exclusions and any third-party costs to be shown clearly in the quote. Discuss your budget range and priorities rather than asking multiple designers to price an undefined video."]
    ],
    service: "/services/motion-graphics",
    showreel: true,
    checklist: ["Video objective, audience and message", "Approximate duration, scene requirements and visual references", "Source footage, logo, approved script and brand assets", "Required aspect ratios, cutdowns, captions and audio", "Approval steps, revisions, deadline and budget range", "Usage rights, handover and third-party production costs"],
    faqs: [
      {question: "Is a 30-second motion graphic always cheaper than a 60-second video?", answer: "No. Complexity, original asset design and review requirements may matter more than duration. Compare the actual tasks and outputs."},
      {question: "Can I get a motion graphics estimate without footage?", answer: "Yes, you can discuss a scope without final footage. Explain what material is available or must be produced, so the estimate can identify those requirements."},
      {question: "Does a quote include voiceover and music?", answer: "Only if agreed. Ask whether audio sourcing, recording, licensing and editing are included or separate."},
      {question: "How can I request a Creative Skroll quote?", answer: "Use the project enquiry form with the motion graphics service selected and share your duration, style, assets, delivery formats and deadline."}
    ]
  },
  {
    slug: "motion-graphics-vs-static-design",
    title: "Motion graphics vs static graphic design: which should you use?",
    description: "Compare static graphics and motion graphics for social media, product promotions and brand storytelling, with examples and a practical decision checklist.",
    intro: "Static graphic design communicates through a still composition. Motion graphics adds movement and timing to designed elements such as text, shapes, illustration and branding. Choose according to the message, audience and placement rather than assuming one format is better.",
    sections: [
      ["Use a static visual for a message that should be understood at a glance", "A menu card, an offer announcement, a product detail graphic or a poster often needs information that can be read in any order. Make the hierarchy clear through scale, spacing, contrast and typography. Static assets also work when a viewer needs time to examine details or refer back to information."],
      ["Use movement when the sequence adds information", "Animation is useful when the viewer benefits from seeing steps in order, a before-and-after progression, a product feature revealed over time or a brand mark entering a composition. Motion should support the message. Decorative movement that makes the text difficult to read adds complexity without improving understanding."],
      ["Example: one product campaign in two formats", "A hypothetical product launch may use a static hero graphic to show the product and offer together. A short vertical sequence can introduce the problem, reveal the product and end with the intended action. Both should use the same approved brand assets and offer information, but the composition and reading order can differ."],
      ["Design for the way people experience the asset", "For short video, make the first frame understandable, ensure text has sufficient reading time, and account for viewing without sound. For still artwork, check contrast and legibility at actual display size. Consider an accessible static alternative when important information might otherwise be available only through movement."],
      ["Compare production requirements", "Static and motion work may share brand assets, but motion typically adds timing, storyboarding, animation or editing, and export reviews. Ask for a clear list of deliverables and the intended placements before comparing quotes. Start with the simplest format that achieves the objective."],
      ["Combine assets into a coherent system", "A launch can use motion for storytelling and static visuals for repeated information such as product specifications, menus or offers. Plan the shared colour, typography and visual hierarchy first, followed by channel-specific adaptations. Approve the same core message before producing variants."]
    ],
    service: "/services/motion-graphics",
    showreel: true,
    checklist: ["Define the important message and desired audience action", "Decide whether sequence or movement clarifies that message", "List the target placements and formats", "Check reading time, silent viewing and static alternatives", "Compare asset production and review requirements"],
    faqs: [
      {question: "Is motion graphics the same as video editing?", answer: "Not necessarily. Motion graphics animates designed visual elements; editing assembles and treats moving-image footage. The two can be combined."},
      {question: "Are static social media graphics outdated?", answer: "No. A clear static design is appropriate for many information-led posts, carousels and offers. Select a format based on the task."},
      {question: "Can a brand campaign use both?", answer: "Yes. A shared identity and message can be adapted for both still layouts and motion sequences."}
    ]
  },
  {
    slug: "social-media-design-packages-india-2026",
    title: "Social media design packages in India: what should your business include?",
    description: "Plan social media graphic design packages around post formats, campaign assets, templates, revisions and monthly workload. Request a scope-based quote.",
    intro: "A useful social media design package specifies what creative assets are produced each month, in which formats, with what review process and which responsibilities lie with the business. The cost depends on workload and complexity. Creative Skroll discusses project-based and recurring design support; there is no fixed public package price.",
    sections: [
      ["Count design deliverables, not only publishing days", "A single-image announcement, a five-slide carousel and a reel cover are different design tasks. List the quantity of each that your content plan needs, then identify alternate language versions, platform adaptations and campaign variations. A monthly total without this breakdown is difficult to compare."],
      ["Example: build a small monthly scope", "For a hypothetical business, a brief might request four educational single-image posts, two carousels of four slides each and two promotional creatives with story versions. This example helps explain deliverable counting, not a published package or recommendation to post a particular number of times. The actual plan should reflect your products and audience."],
      ["Choose a reusable visual system", "Provide current brand guidelines, approved logos, colours, type and product imagery. Agree the recurring post types that can share a layout structure, and which campaigns need original concepts. A template system helps future assets remain recognisable without making every post identical."],
      ["Clarify design, copy and social management", "Decide who supplies approved headlines, captions, product facts, offer terms, photography and video footage. Design production is not automatically content writing, account management, scheduling, ad buying or analytics. Ask that these tasks be listed separately if requested."],
      ["Agree deadlines and approval rules", "Share a planning calendar and a single approval contact. Agree when content and images are due, how revisions are handled, and what happens when an urgent new campaign replaces planned work. Confirm final export sizes for the intended channels."],
      ["Compare proposals using a common brief", "Ask for the included number and types of assets, design complexity, review rounds, delivery schedule, template handover, usage terms and exclusions. Explain seasonal needs and whether you want recurring support. An estimate based on these details is more informative than comparing a price without scope."]
    ],
    service: "/services/social-media-design",
    checklist: ["Monthly asset list with slide counts and channel versions", "Approved brand kit, product imagery and content responsibilities", "Recurring templates and original campaign work", "Delivery schedule, review process and revision scope", "Export formats, source-file requirements and budget range"],
    faqs: [
      {question: "Does a social media design package include publishing?", answer: "Not automatically. Creative Skroll focuses on design production; publishing and other account-management activities need separate agreement."},
      {question: "Can I request monthly design support?", answer: "Yes. Share your expected monthly workload, channels, deadlines and existing brand assets for a scope discussion."},
      {question: "Can I start with one campaign before recurring work?", answer: "You can enquire about a defined project first, then discuss recurring support based on the next set of deliverables."}
    ]
  },
  {
    slug: "youtube-thumbnail-design-cost-india-2026",
    title: "YouTube thumbnail design cost in India: how to compare quotes",
    description: "Compare thumbnail design quotes by concept, imagery, revisions, variants, channel workload and file handover. See portfolio examples and request a tailored estimate.",
    intro: "The cost of a YouTube thumbnail design depends on the work needed to turn a video's subject into a clear visual concept. A straightforward adaptation of an approved series layout and a new composition involving image research, retouching and custom typography are different tasks. Creative Skroll discusses project-specific quotes instead of publishing a universal price.",
    sections: [
      ["Start with what the video should communicate", "Share the video title, a short summary, audience, intended tone and one main message. A tutorial may need a readable demonstration; an interview may centre the guest and subject. The design should reflect what the viewer will actually find in the video, not promise an unrelated result. If you are still choosing the video's title or angle, explain which parts are final before design begins."],
      ["Separate design complexity from the number of files", "A series thumbnail adapted from supplied, approved artwork may need a different scope from an original concept. Identify whether photographs are ready, whether backgrounds or subjects need masking or retouching, whether custom illustration is needed, and whether there are licensed third-party assets. A second exported file is not automatically a second concept."],
      ["Plan recurring thumbnail work by video and variation", "As a hypothetical example, a creator producing four videos could request four distinct designs, plus a second concept for one video. That is five visual concepts, not simply four exports. Discuss which layouts may be reused for a series, which must be unique, who supplies the photographs and text, and how quickly feedback is available. This example is a way to count work, not a fixed package or published price."],
      ["Check legibility and prepare the final files", "Review the thumbnail at small display sizes, avoid overcrowding faces and key words, and check that its message remains clear when reduced. For a standard landscape composition, a 16:9 canvas such as 1280 × 720 is a useful preview size; verify the platform's current upload requirements before publishing. If artwork already exists and only its dimensions need adjustment, a resizer may be enough. It will not create a new design."],
      ["Specify revisions, alternatives and source files", "Agree whether the quote includes one approved layout or multiple concept directions, the expected review rounds, final file formats and editable files, if needed. Ask about usage rights, fonts and other licensed assets. Tell the designer if thumbnails must be updated after titles change or adapted for additional placements. Specify what happens if the brief changes after approval."],
      ["Request a quote with a clear channel brief", "Provide the channel reference, video topics, expected publishing schedule, imagery, preferred direction, due dates and budget range. Ask for a defined scope, review arrangements, handover list and any separate production or licensing costs. If you plan to test visual alternatives, scope the additional artwork separately. Clicks and views depend on the content, title, audience and distribution as well as the thumbnail; no design can guarantee them."]
    ],
    service: "/services/youtube-thumbnail-design",
    examples: ["yt-1", "yt-4", "yt-9"],
    resources: [
      { href: "/youtube-thumbnail-resizer", label: "Resize existing thumbnail artwork for free" },
      { href: "/blog/prepare-a-design-brief", label: "Prepare a design brief" },
      { href: "/blog/design-file-handover-checklist", label: "Compare file handover and ownership terms" }
    ],
    checklist: ["Channel reference, video title, summary and audience", "Approved photographs, copy and brand guidelines", "Number of videos, distinct concepts and alternate versions", "Expected approval schedule, revisions and completion date", "Delivery dimensions, file formats, source-file needs and budget range"],
    faqs: [
      {question: "How much does Creative Skroll charge for a YouTube thumbnail?", answer: "Creative Skroll prepares a quote based on the video brief, design complexity, image preparation, concept count, revisions and turnaround. There is no advertised fixed per-thumbnail rate."},
      {question: "Can I request recurring YouTube thumbnail design?", answer: "Yes. Share your expected publishing schedule, video topics, supplied assets and review process so the recurring scope and availability can be discussed."},
      {question: "Is resizing a thumbnail the same as design?", answer: "No. Resizing modifies existing artwork to fit a canvas. A design project develops the visual concept, composition and typography around the video's actual message."},
      {question: "Will a professionally designed thumbnail guarantee more views?", answer: "No. A clear visual can help viewers understand a video's subject, but views also depend on its content, title, distribution and audience."}
    ]
  }
);
