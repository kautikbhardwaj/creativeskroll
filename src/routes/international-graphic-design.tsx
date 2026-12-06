import { createFileRoute } from '@tanstack/react-router';
import { Breadcrumbs, PageFrame, QuestionList } from '@/components/ServiceLanding';
import { portfolio } from '@/data/portfolio';
import { responsiveImage } from '@/lib/responsive-image';
import { organization, SITE_URL } from '@/lib/seo';

const path = '/international-graphic-design';
const brief = '/contact?scope=international';
const title = 'Remote Graphic Design Services | Creative Skroll';
const description = 'Hire a remote graphic designer from India for branding, social media, packaging and motion design. International enquiries, project quotes and agency collaboration.';
const work = ['logo-1', 'menu-restaurant', 'letterhead-chhaunk'].map(id => portfolio.find(item => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item));

export const Route = createFileRoute('/international-graphic-design')({
  staticData: { seo: { title, description, schema: {
    '@context': 'https://schema.org', '@type': 'Service', '@id': SITE_URL + path + '#service',
    name: 'Remote graphic design services', description, url: SITE_URL + path,
    serviceType: 'Graphic design and brand identity', provider: { '@id': organization['@id'] },
    areaServed: 'Worldwide',
  } } },
  component: InternationalDesign,
});

const services = [
  ['Logo & brand identity', 'Build a coherent brand across digital and print applications. Tell us which markets, audience and languages your identity needs to support.', '/services/brand-identity', 'brand-identity'],
  ['Campaign & social media design', 'Share the channels, creative dimensions, approved copy and planned launch dates for coordinated creative variations.', '/services/social-media-design', 'social-media-design'],
  ['Packaging & print artwork', 'Provide the local supplier’s dieline, units, material and approved product text. Your team or supplier confirms market-specific legal and production requirements.', '/services/print-packaging', 'print-packaging'],
  ['Motion graphics & video editing', 'Discuss length, aspect ratios, source footage, captions, audio rights and final delivery formats.', '/services/motion-graphics', 'motion-graphics'],
  ['Monthly creative support', 'Plan recurring asset lists, review cadence and available capacity instead of assuming an unlimited volume of designs.', '/services/monthly-design-support', 'monthly-design-support'],
  ['White-label agency collaboration', 'Discuss client ownership, confidentiality, editable files and review responsibilities before sharing brand materials.', '/agency-partnerships', 'white-label'],
];
const regions = [
  ['United States & Canada', 'Share your local time zone and preferred meeting window. For print or packaging, confirm inch or metric dimensions and the supplier’s exact file requirements.'],
  ['United Kingdom & Europe', 'Specify the target country, spelling preferences and approved local-language copy. Ask your printer or production partner for the required formats and colour settings.'],
  ['United Arab Emirates & Gulf markets', 'For bilingual layouts, provide approved English and Arabic text and a reviewer who checks reading direction and final wording. Confirm language and typeface requirements before the quote.'],
  ['Australia & New Zealand', 'Coordinate launch dates and feedback deadlines in your time zone. Supply channel specifications and any printer-required bleeds or finishing requirements.'],
  ['Other international markets', 'Describe where your audience is, preferred language, time zone and deliverables. We can use those details to discuss a suitable scope and availability.'],
];
const faqs = [
  {question: 'Can I hire Creative Skroll from outside India?', answer: 'Yes. Creative Skroll is a founder-led graphic design studio based in Jaipur, India, and welcomes remote project enquiries worldwide. Scope, availability and communication arrangements are agreed for each project.'},
  {question: 'Can I request a quote in USD, GBP, EUR or AED?', answer: 'Include your preferred quote currency and approximate budget in the brief. Currency, invoicing, payment method and milestones must be confirmed directly before work starts; the website does not take payments.'},
  {question: 'How do we work across time zones?', answer: 'Share your local time zone and preferred review windows, agree milestones and nominate a person to consolidate feedback. Exact meeting times and turnaround depend on the confirmed scope and availability.'},
  {question: 'Do you have offices in the US, UK, UAE or Australia?', answer: 'Creative Skroll is based in Jaipur, India. This page describes remote collaboration, not physical offices or local business addresses in those countries.'},
  {question: 'Can you design for a different language or local market?', answer: 'Discuss the required languages, layout direction, approved copy and local reviewer before work starts. Translation, legal review, printing and production are not automatically included in the design scope.'},
  {question: 'What files should I expect at handover?', answer: 'Agree the editable source files, export formats, dimensions, usage rights and third-party licence requirements in writing. Different projects need different formats; do not assume every source file or licence is included.'},
];

function InternationalDesign() {
  return <PageFrame><div className="mx-auto max-w-6xl px-6 md:px-10">
    <Breadcrumbs current="International design services" />
    <p className="text-xs uppercase tracking-[.3em] text-primary">Jaipur, India · Remote collaboration worldwide</p>
    <h1 className="mt-4 max-w-4xl font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[1.05]">Remote graphic design for <span className="italic text-gold">international brands.</span></h1>
    <p className="mt-6 max-w-3xl text-xl leading-relaxed text-muted-foreground">Work directly with founder Sanchita Bhatia on branding, marketing creative, packaging artwork and motion projects. Whether you are launching a brand, growing an online business or managing agency design work, start with an agreed brief, deliverables and review schedule.</p>
    <div className="mt-8 flex flex-wrap gap-3">
      <a href={brief} className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Prepare an international project brief →</a>
      <a href="/portfolio" className="rounded-full border border-border px-6 py-3">View published work</a>
    </div>
    <section className="mt-14"><h2 className="font-serif text-3xl">What can we design remotely?</h2>
      <div className="mt-6 grid gap-5 md:grid-cols-2">{services.map(([name, copy, href, slug]) => <article key={name} className="rounded-2xl border border-border bg-card p-6"><h3 className="font-serif text-2xl"><a href={href} className="text-primary hover:underline">{name}</a></h3><p className="mt-3 leading-relaxed text-muted-foreground">{copy}</p><a href={brief + '&service=' + slug} className="mt-4 inline-block text-sm text-primary underline">Discuss this service →</a></article>)}</div>
    </section>
    <section className="mt-14"><h2 className="font-serif text-3xl">Planning a project across borders</h2>
      <p className="mt-3 max-w-3xl text-muted-foreground">These are practical briefing considerations for different markets, not claims of overseas offices, existing customers or fixed service hours. Tell us where your audience and project team are based.</p>
      <dl className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card px-6">{regions.map(([name, copy]) => <div key={name} className="py-5"><dt className="font-serif text-xl">{name}</dt><dd className="mt-2 text-muted-foreground">{copy}</dd></div>)}</dl>
    </section>
    <section className="mt-14"><h2 className="font-serif text-3xl">A clear remote design workflow</h2>
      <ol className="mt-5 list-decimal space-y-4 pl-6 text-muted-foreground">
        <li><strong>Brief:</strong> tell us the business objective, audience, target market, asset list, launch date, preferred quote currency and rough budget.</li>
        <li><strong>Scope:</strong> confirm deliverables, formats, creative direction, review stages, usage rights and a working schedule. Discuss invoicing, payment and any external costs separately.</li>
        <li><strong>Review:</strong> nominate the decision-maker and agree how consolidated feedback, local-language approvals and production proofs will be handled.</li>
        <li><strong>Handover:</strong> agree the editable files and final exports, responsible parties for supplier checks, and how project materials may be reused or displayed.</li>
      </ol>
      <p className="mt-5"><a href="/blog/prepare-a-design-brief" className="text-primary underline">Prepare a design brief</a> · <a href="/resources" className="text-primary underline">Download free templates</a> · <a href="/blog/design-file-handover-checklist" className="text-primary underline">File handover checklist</a> · <a href="/pricing" className="text-primary underline">Estimate and package factors</a></p>
    </section>
    <section className="mt-14"><h2 className="font-serif text-3xl">Explore actual portfolio examples</h2>
      <p className="mt-3 text-muted-foreground">These are published examples of Creative Skroll’s design work. They are not evidence of clients in particular countries.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">{work.map(item => <a key={item.id} href={'/portfolio/' + item.id} className="overflow-hidden rounded-2xl border border-border bg-card hover:border-primary">
        <img src={item.src} {...responsiveImage(item.src, '(max-width: 640px) 90vw, 320px')} alt={item.alt} loading="lazy" className="aspect-square w-full object-contain"/><p className="p-4 text-sm">{item.title}</p>
      </a>)}</div>
    </section>
    <section className="mt-14"><h2 className="font-serif text-3xl">International design questions</h2><QuestionList faqs={faqs}/></section>
    <section className="mt-14 rounded-3xl border border-primary/30 bg-card p-8">
      <h2 className="font-serif text-3xl">Ready to discuss your project?</h2>
      <p className="mt-3 max-w-3xl text-muted-foreground">Prepare a brief in your preferred currency and time zone. Review it in your browser before choosing to open WhatsApp. No commitment or payment is required to enquire.</p>
      <a href={brief} className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Start an international enquiry →</a>
    </section>
  </div></PageFrame>;
}
