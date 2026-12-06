/** Public claims and examples are grounded in Creative Skroll's existing portfolio. */
export type ServicePage = {
  slug: string;
  name: string;
  title: string;
  description: string;
  introduction: string;
  deliverables: { title: string; body: string }[];
  examples: string[];
  motion?: boolean;
  audience: string;
  faqs: { question: string; answer: string }[];
  related: string[];
};

export const servicePages: ServicePage[] = [
  {
    slug: "logo-design",
    name: "Logo Design",
    title: "Professional Logo Design in Jaipur | Creative Skroll",
    description: "Logo design by Sanchita Bhatia, a Jaipur-based designer. Original marks for restaurants, startups and established businesses across India and internationally.",
    introduction: "A logo is often the first thing people remember about your business. Creative Skroll develops original marks around your audience, brand purpose and intended uses, rather than using a generic template. The result should work across a business card, a social profile, packaging and signage.",
    audience: "New ventures, restaurants, independent retail brands and established businesses in need of a refreshed visual mark.",
    deliverables: [
      { title: "Visual direction", body: "Research the brief, audience and competing brands before exploring distinctive design directions." },
      { title: "Identity marks", body: "Develop a logo and useful variations that accommodate different applications and sizes." },
      { title: "Project handover", body: "Agree on the required source files, final export formats and usage requirements in the project scope." }
    ],
    examples: ["logo-1", "logo-4", "logo-7", "logo-8"],
    faqs: [
      { question: "What is the logo design process?", answer: "A logo project can be scoped around a brief and audience research, exploration of visual directions, review and refinement of the agreed choice, checks at intended sizes and applications, and final handover of agreed files. Confirm the number of concepts, review stages, deliverables and timeline before starting. The logo quote guide explains what to compare." },
      { question: "How much does logo design cost in Jaipur?", answer: "The cost depends on the brief, design exploration, revision requirements and final file formats. Share those details to receive a Creative Skroll quote rather than an estimate based on an unrelated project." },
      { question: "What is the difference between a logo and a brand identity?", answer: "A logo is the identifying mark. A brand identity is the broader visual system, potentially including colour palettes, typography, design rules and real-world applications." },
      { question: "Will I own the final logo?", answer: "Creative Skroll's stated approach is to provide clients ownership of their logo and relevant source files. Confirm the exact handover and any third-party asset licences in your project agreement." }
    ],
    related: ["brand-identity", "print-packaging", "social-media-design"]
  },
  {
    slug: "brand-identity",
    name: "Brand Identity Design",
    title: "Brand Identity Design in Jaipur | Creative Skroll",
    description: "Strategic brand identity design, logos, guidelines and brand applications from Creative Skroll, an independent Jaipur-based design studio.",
    introduction: "A consistent identity gives your customers recognizable visual signals wherever they encounter your business. Creative Skroll brings logo, type, colour and application design together into a coherent visual language rooted in your brand and audience.",
    audience: "Startups preparing to launch, existing businesses refreshing their look, restaurants, fashion labels, coaches and corporate clients.",
    deliverables: [
      { title: "Brand discovery", body: "Understand the business, market, positioning and audience to establish a visual direction." },
      { title: "Visual identity system", body: "Create coordinated logo, colour and typography choices with practical applications for the intended touchpoints." },
      { title: "Brand guidelines", body: "Define visual usage rules and examples so the identity can be applied consistently across future design work." }
    ],
    examples: ["logo-3", "logo-6", "letterhead-chhaunk", "catalogue-1"],
    faqs: [
      { question: "What is included in a brand identity package?", answer: "A typical identity scope can include a logo, colour palette, typography, brand guidelines and selected applications. The required set is agreed after understanding your business and where the brand will appear." },
      { question: "Can you redesign an existing brand identity?", answer: "Creative Skroll can discuss a redesign brief based on your current brand assets, audience and what needs to change. Share your existing identity and the reason for the refresh." },
      { question: "How long does branding take?", answer: "The schedule depends on project scope and feedback. Creative Skroll advertises a typical project start within one to two weeks; this is not a guarantee of completion within that time." }
    ],
    related: ["logo-design", "social-media-design", "print-packaging"]
  },
  {
    slug: "social-media-design",
    name: "Social Media Design",
    title: "Social Media Graphic Design Services | Creative Skroll Jaipur",
    description: "Branded Instagram grids, campaign visuals and social media creatives for businesses in Jaipur, India and worldwide.",
    introduction: "Consistent social media visuals make a feed easier to recognize and a campaign easier to follow. Creative Skroll designs editorial-style grids, campaign creatives and branded graphics that fit a business's voice and marketing requirements.",
    audience: "Brands with regular content requirements, food businesses, retailers, content creators and marketing teams.",
    deliverables: [
      { title: "Branded post designs", body: "Develop visuals around your content theme, existing brand identity and platform requirements." },
      { title: "Campaign creative", body: "Build related promotional assets around seasonal launches, offers or an editorial campaign." },
      { title: "Consistent visual system", body: "Apply coordinated colour, imagery and typography across agreed post formats." }
    ],
    examples: ["social-10", "social-15", "social-20", "camp-2"],
    faqs: [
      { question: "Can you design social media graphics for an existing brand?", answer: "Yes. Share existing logos, visual guidelines, preferred formats and campaign objectives so the design can align with your current identity." },
      { question: "Can I enquire about ongoing monthly graphic design?", answer: "Yes. Share the expected number of designs, formats, turnaround requirements and platforms for recurring-work discussion. The final scope and quote are agreed before work begins." },
      { question: "Does social media design include running my social accounts?", answer: "Graphic design focuses on creating visual assets. Posting, community management, copywriting and advertising management are separate activities and should be clarified when requesting a quote." }
    ],
    related: ["monthly-design-support", "meta-ad-creatives", "brand-identity", "youtube-thumbnail-design"]
  },
  {
    slug: "print-packaging",
    name: "Print & Packaging Design",
    title: "Print & Packaging Graphic Design in Jaipur | Creative Skroll",
    description: "Menus, catalogues, business stationery, hangtags and packaging design support for restaurants, retail and product brands.",
    introduction: "Well-considered print design makes important information easier to read and helps physical brand touchpoints look coherent. Creative Skroll designs menus, catalogues, tags, stationery and packaging around the intended audience, format and brand identity.",
    audience: "Restaurants, fashion labels, product businesses, retailers and corporate teams.",
    deliverables: [
      { title: "Layout and hierarchy", body: "Organize your supplied information and imagery for clear, purposeful reading at the intended physical size." },
      { title: "Brand application", body: "Design coordinated typography, colour and imagery across the relevant brand touchpoints." },
      { title: "Production specification", body: "Coordinate the agreed file handover around dimensions, bleed, colour requirements and specifications supplied by your printer or manufacturer." }
    ],
    examples: ["catalogue-1", "letterhead-chhaunk", "menu-restaurant", "tag-1"],
    faqs: [
      { question: "What print design services are available?", answer: "Creative Skroll's portfolio includes menu design, catalogues, stationery and product tags. Packaging and other brand applications can be scoped based on your product requirements." },
      { question: "Do you provide physical printing?", answer: "Creative Skroll primarily offers design. Physical production, material selection and printer costs should be arranged separately or explicitly included in the project agreement." },
      { question: "What should I provide for packaging design?", answer: "Provide product information, dimensions, dielines, required regulatory text, brand assets and your manufacturer's production specifications. The business remains responsible for approving mandatory product information." }
    ],
    related: ["brand-identity", "restaurant-menu-design", "logo-design"]
  },
  {
    slug: "motion-graphics",
    name: "Motion Graphics & Video",
    title: "Motion Graphics & Video Design in Jaipur | Creative Skroll",
    description: "Story-led motion graphics, brand films, event films and promotional video design by Creative Skroll.",
    introduction: "Movement can communicate a brand's story, event atmosphere or product message in a format that static artwork cannot. Creative Skroll develops visual narratives for brand films, promotional work and event recaps, with an emphasis on clear pacing and considered design.",
    audience: "Brands with promotional campaigns, event organizers, marketing teams and creators with video projects.",
    deliverables: [
      { title: "Creative direction", body: "Define the message, intended viewer, delivery platform and visual approach before production." },
      { title: "Motion and visual editing", body: "Develop the agreed sequence around timing, footage, graphics and branded visual treatment." },
      { title: "Final video formats", body: "Agree runtime, aspect ratios and export requirements for the relevant channels." }
    ],
    examples: [],
    motion: true,
    faqs: [
      { question: "What kinds of motion projects can I enquire about?", answer: "Creative Skroll's portfolio features event films and brand promotions. Send your brief for a discussion about motion graphics, event video, brand storytelling or product promotional work." },
      { question: "What information is needed for a video quote?", answer: "The brief should include target runtime, audience, platform, deliverable formats, available footage and the intended style or references." },
      { question: "How much does video or motion design cost?", answer: "Pricing depends on runtime, asset availability, animation complexity, editing scope and desired formats. Request a project-specific estimate after sharing your requirements." }
    ],
    related: ["social-media-design", "meta-ad-creatives", "brand-identity"]
  },
  {
    slug: "meta-ad-creatives",
    name: "Meta Ad Creative Design",
    title: "Meta & Facebook Ad Creative Design | Creative Skroll",
    description: "Graphic design for Meta, Facebook and Instagram ad campaigns, PR promotions and branded marketing assets.",
    introduction: "A strong campaign asset communicates its offer quickly and fits the platform where it appears. Creative Skroll designs advertising visuals around supplied campaign messaging, product information and brand identity, with formats tailored to the intended placements.",
    audience: "Marketing teams, agencies, businesses running paid social campaigns and PR teams.",
    deliverables: [
      { title: "Campaign visual concept", body: "Establish the visual hierarchy around the offer, audience and relevant brand assets." },
      { title: "Creative variations", body: "Scope different imagery, visual treatments or formats where the campaign requires multiple assets." },
      { title: "Platform-ready assets", body: "Agree export dimensions for the intended placements and hand over the approved visuals." }
    ],
    examples: ["meta-1", "meta-2", "meta-4", "meta-6"],
    faqs: [
      { question: "Can I hire Creative Skroll to design Facebook and Instagram ads?", answer: "Yes. Share your campaign objective, offer, audience, brand assets and the placement formats your marketing team requires." },
      { question: "Are advertising costs included in design services?", answer: "Advertising spend is separate from creative design. The project quote covers the agreed design scope, not the cost of media placement." },
      { question: "Will ad design improve campaign results?", answer: "A relevant and coherent visual can support a campaign, but performance also depends on the offer, targeting, landing page and other factors. No specific conversion or revenue result is guaranteed." }
    ],
    related: ["social-media-design", "motion-graphics", "brand-identity"]
  },
  {
    slug: "restaurant-menu-design",
    name: "Restaurant Menu Design",
    title: "Restaurant Menu Design in Jaipur | Creative Skroll",
    description: "Restaurant and cafe menu graphics, food brand stationery and digital menu layouts from Creative Skroll.",
    introduction: "A menu should help diners understand choices without sacrificing the restaurant's personality. Creative Skroll creates menu layouts that balance item hierarchy, photography, type, prices and identity across the formats your restaurant uses.",
    audience: "Restaurants, cafes, food delivery businesses and hospitality brands.",
    deliverables: [
      { title: "Menu hierarchy", body: "Arrange supplied dishes, categories and prices into a layout that is clear and easy to navigate." },
      { title: "Visual brand alignment", body: "Apply the restaurant's visual style, including photography and typography where relevant." },
      { title: "Print and digital versions", body: "Scope the file formats and dimensions needed for the venue, digital menus or other agreed channels." }
    ],
    examples: ["menu-restaurant", "menu-zomato", "letterhead-chhaunk", "logo-1"],
    faqs: [
      { question: "Can you design a restaurant menu for print and online use?", answer: "Creative Skroll's existing portfolio includes restaurant menu and digital menu mockups. Share where the final menu will be used so the project can specify suitable formats." },
      { question: "What should I provide to start a menu design?", answer: "Provide the menu items, approved prices, descriptions, food photographs if needed, restaurant logo and any required dimensions." },
      { question: "Can you help with my restaurant's visual identity too?", answer: "Yes, Creative Skroll offers logo and brand identity design. Discuss whether you need a standalone menu or a broader restaurant branding project." }
    ],
    related: ["logo-design", "print-packaging", "brand-identity"]
  },
  {
    slug: "youtube-thumbnail-design",
    name: "YouTube Thumbnail Design",
    title: "YouTube Thumbnail Graphic Design Services | Creative Skroll",
    description: "Custom YouTube thumbnail designs and creator graphics using strong visual hierarchy, legibility and coherent channel branding.",
    introduction: "A thumbnail communicates the subject and tone of a video before someone presses play. Creative Skroll designs visual treatments around your content, channel style and available imagery, with attention to legibility at a small display size.",
    audience: "YouTube creators, video teams, publishers and businesses producing recurring video content.",
    deliverables: [
      { title: "Visual concept", body: "Develop a thumbnail direction around the actual topic, audience and video title." },
      { title: "Channel consistency", body: "Use an agreed visual language across related videos to build a recognizable series." },
      { title: "Export files", body: "Hand over approved assets in the dimensions and file format agreed for your publishing workflow." }
    ],
    examples: ["yt-1", "yt-4", "yt-9", "yt-10"],
    faqs: [
      { question: "Can you design thumbnails for an ongoing YouTube channel?", answer: "Enquire with your channel, topic, publishing frequency and number of thumbnails required. Creative Skroll can discuss recurring scope and a project-specific quote." },
      { question: "What should be included in a thumbnail brief?", answer: "Send the video title, summary, desired style, relevant photographs and any existing channel guidelines. Make sure you have permission to use supplied assets." },
      { question: "Do thumbnails guarantee more YouTube views?", answer: "No. A clear thumbnail helps communicate a video's subject, but views also depend on content, audience, title, distribution and other factors." }
    ],
    related: ["social-media-design", "motion-graphics", "meta-ad-creatives"]
  },
  {
    slug: "monthly-design-support",
    name: "Monthly Graphic Design Support",
    title: "Monthly Graphic Design Support | Creative Skroll",
    description: "Enquire about recurring graphic design support for social posts, campaign assets, ad creative and brand collateral. Jaipur-based Creative Skroll works remotely.",
    introduction: "Monthly graphic design support is a way to plan recurring creative requirements with one designer rather than briefing a new designer for every asset. Creative Skroll discusses a defined monthly scope for businesses and agencies that need consistent social graphics, advertising creative, launch collateral or other brand assets. The deliverable mix, review process, availability and quote are agreed before work starts.",
    audience: "Small businesses with regular campaigns, marketing teams, founders, creators and agencies looking for a consistent design partner in India or remotely. A one-off logo or identity project may be a better fit if you do not need recurring production.",
    deliverables: [
      { title: "Plan the monthly scope", body: "Start with your content calendar, brand guidelines, expected number of assets, platforms and priority dates. Agree which formats and revisions are included, and how additional requests will be scoped." },
      { title: "Create coordinated assets", body: "Discuss social post artwork, campaign variations, advertising visuals and updates to existing brand collateral. Supply approved messaging, images and feedback to keep production focused." },
      { title: "Review and hand over", body: "Agree a review rhythm, a single point of contact and the required export or source-file formats. Confirm timelines, usage rights, confidentiality and commercial terms in writing." }
    ],
    examples: ["social-10", "social-15", "meta-1", "yt-4"],
    faqs: [
      { question: "How much does monthly graphic design support cost?", answer: "The quote depends on the number and complexity of assets, formats, revision allowances and turnaround expectations. Share an estimated monthly workload to receive a scope-specific quote. There is no advertised fixed monthly price." },
      { question: "What is the difference between a monthly design retainer and a one-off project?", answer: "A retainer is an agreed recurring scope for ongoing creative requirements. A one-off project is normally better for a defined deliverable, such as a logo redesign or a single launch campaign. Neither implies unlimited design requests." },
      { question: "Can overseas businesses work with Creative Skroll?", answer: "Remote enquiries are welcome. Share your time zone, preferred currency, communication preferences and approval deadlines so working arrangements can be discussed before a project is confirmed." },
      { question: "Does monthly design support include social posting or advertising management?", answer: "The core service is design production. Content writing, account management, advertising spend, publishing and performance reporting are separate activities unless explicitly included in the agreed scope." },
      { question: "What should I include in my monthly design brief?", answer: "List your typical monthly deliverables, platforms, existing brand assets, target audience, planned campaigns, review contacts, deadlines and budget range. Include a few examples of the visual direction you want." }
    ],
    related: ["social-media-design", "meta-ad-creatives", "brand-identity", "youtube-thumbnail-design"]
  }
];

export const commonFaqs = [
  { question: "Who is Creative Skroll?", answer: "Creative Skroll is the founder-led graphic design and brand identity studio of Sanchita Bhatia, based in Jaipur, India. Its founder's portfolio describes over eight years of experience and work with over 60 brands." },
  { question: "What design services does Creative Skroll offer?", answer: "The studio offers logo and brand identity design, social media and advertising graphics, print and packaging design, motion graphics and video, restaurant menus and YouTube thumbnails." },
  { question: "Do you work with clients outside Jaipur?", answer: "Yes. Creative Skroll works with clients across India and internationally; remote projects are supported." },
  { question: "How do I get a design quote?", answer: "Share your business, required deliverables, budget range and preferred timeline. Creative Skroll can then discuss the scope and provide a project-specific quote." },
  { question: "How soon can a project begin?", answer: "Creative Skroll currently advertises a typical start within one to two weeks. Availability and delivery timelines are confirmed for each project." },
  { question: "Do you take recurring design work?", answer: "Recurring social media or other design requirements can be discussed. Share expected volume, formats and timeline so a suitable scope can be agreed." },
  { question: "Can I see examples of your past work?", answer: "Yes. Creative Skroll publishes an interactive graphic design portfolio, examples on individual service pages and a motion film showcase." }
];

export const servicesIndexSeo = {
  title: "Graphic Design & Branding Services in Jaipur | Creative Skroll",
  description: "Explore Creative Skroll's logo design, branding, social media, print, packaging and motion graphics services in Jaipur and worldwide.",
};

export const faqsSeo = {
  title: "Graphic Design & Branding FAQs | Creative Skroll",
  description: "Answers about Creative Skroll's graphic design services, quotes, timelines, recurring projects, remote collaborations and portfolio.",
};

const studioId = "https://www.creativeskroll.com/#organization";
export function serviceSeo(service: ServicePage) {
  const path = `/services/${service.slug}`;
  const url = `https://www.creativeskroll.com${path}`;
  return {
    path,
    title: service.title,
    description: service.description,
    schema: [{
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": `${url}#service`,
      name: service.name,
      serviceType: service.name,
      description: service.description,
      url,
      provider: { "@id": studioId },
    }, {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.creativeskroll.com/" },
        { "@type": "ListItem", position: 2, name: "Services", item: "https://www.creativeskroll.com/services" },
        { "@type": "ListItem", position: 3, name: service.name, item: url },
      ]
    }],
  };
}
