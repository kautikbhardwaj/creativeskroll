import { createFileRoute } from '@tanstack/react-router';
import { Breadcrumbs, PageFrame, ProjectCta, QuestionList } from '@/components/ServiceLanding';

export const Route = createFileRoute('/pricing')({
  staticData: { seo: {
    title: 'Graphic Design Pricing & Packages in India | Creative Skroll',
    description: 'Compare logo, branding, packaging, social media and motion design scopes. Learn what affects your quote and request a project-specific estimate from Creative Skroll.',
  } },
  component: Pricing,
});

const offers = [
  {
    title: 'Packaging and print', slug: 'print-packaging',
    scope: 'Discuss packaging or printed artwork based on supplier requirements.',
    items: ['Artwork for agreed dimensions and print process', 'Design layout and visual direction', 'Agreed print-ready files and handover'],
    guide: ['/blog/print-ready-packaging-design', 'Prepare packaging artwork for print'],
  },
  {
    title: 'Social media creative', slug: 'social-media-design',
    scope: 'Scope campaign or channel-specific design assets.',
    items: ['Artwork sizes and placements', 'Creative direction and design variations', 'Agreed export formats and deliverables'],
    guide: ['/blog/social-media-design-packages-india-2026', 'Compare social media design packages'],
  },
  {
    title: 'Logo design', slug: 'logo-design',
    scope: 'Logo design for a new brand or business refresh.',
    items: ['Logo design and agreed variations', 'File formats based on intended usage', 'Scope and revisions agreed in writing'],
    guide: ['/blog/logo-design-quote', 'What to include in a logo design quote'],
  },
  {
    title: 'Brand identity', slug: 'brand-identity',
    scope: 'A consistent visual system across relevant customer touchpoints.',
    items: ['Logo and visual identity system', 'Colour palette and typography', 'Brand guidelines and agreed applications'],
    guide: ['/blog/logo-vs-brand-identity', 'Compare a logo with a full brand identity'],
  },
  {
    title: 'Monthly creative support', slug: 'monthly-design-support',
    scope: 'Discuss ongoing design requirements for regular campaigns.',
    items: ['Social media creative design', 'Advertising assets or campaign collateral', 'Monthly scope agreed before start'],
    guide: ['/blog/social-media-design-packages-india-2026', 'Plan your monthly creative workload'],
  },
  {
    title: 'Motion and video', slug: 'motion-graphics',
    scope: 'Visual storytelling for brand promotions and project requirements.',
    items: ['Motion graphics or editing', 'Agreed output formats and duration', 'Timeline based on complexity'],
    guide: ['/blog/motion-graphics-cost-india-2026', 'Understand motion graphics cost factors'],
  },
];

function Pricing() {
  return <PageFrame><div className="mx-auto max-w-6xl px-6 md:px-10">
    <Breadcrumbs current="Pricing and packages" />
    <h1 className="font-serif text-5xl md:text-7xl">Design packages <span className="italic text-gold">&amp; pricing.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Every business has different requirements. Creative Skroll prepares individual quotes for clients in India and internationally based on project scope, turnaround, deliverables and revision needs. These are typical package scopes, not fixed-price offers.</p>
    <p className="mt-4 text-muted-foreground">Outside India? <a href="/contact?scope=international" className="text-primary underline">Request an international quote</a> in your preferred currency, or learn about <a href="/international-graphic-design" className="text-primary underline">remote project collaboration</a>.</p>
    <div className="mt-10 grid gap-6 md:grid-cols-2">
      {offers.map(o => <section key={o.title} className="flex flex-col rounded-3xl border border-border bg-card p-8">
        <h2 className="font-serif text-3xl"><a className="hover:text-primary hover:underline" href={'/services/' + o.slug}>{o.title}</a></h2>
        <p className="mt-3 text-muted-foreground">{o.scope}</p>
        <ul className="mt-5 list-disc space-y-2 pl-5">{o.items.map(i => <li key={i}>{i}</li>)}</ul>
        <p className="mt-5 text-sm"><a href={o.guide[0]} className="text-primary underline">{o.guide[1]}</a></p>
        <div className="mt-auto pt-7">
          <a href={`/contact?service=${o.slug}`} className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Request a {o.title.toLowerCase()} quote →</a>
        </div>
      </section>)}
    </div>
    <section className="mt-14">
      <h2 className="font-serif text-3xl">What determines the project price?</h2>
      <p className="mt-4 max-w-3xl text-muted-foreground">Compare quotes based on what is included, not just the final amount. These four details help you ask for an estimate that matches your actual requirements.</p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          ['Deliverables and complexity', 'List each distinct design and every required size, variation or format. A logo alone is a different scope from a documented brand identity system.'],
          ['Timeline and revisions', 'Explain your launch date, feedback process, number of review stages and who makes final approvals.'],
          ['Files and usage', 'Confirm which editable files, finished exports, usage rights and licensed third-party assets are required.'],
          ['Production costs', 'Identify external costs such as printing, photography, stock assets, fonts or ad spend separately; do not assume they are included in the design quote.'],
        ].map(([label, copy]) => <div key={label} className="rounded-2xl border border-border bg-card p-6"><dt className="font-serif text-xl">{label}</dt><dd className="mt-3 text-muted-foreground">{copy}</dd></div>)}
      </dl>
      <p className="mt-5 text-muted-foreground">Useful reading: <a href="/blog/prepare-a-design-brief" className="text-primary underline">prepare your design brief</a> · <a href="/blog/design-file-handover-checklist" className="text-primary underline">check your design file handover</a>.</p>
    </section>
    <section className="mt-14">
      <h2 className="font-serif text-3xl">Pricing questions</h2>
      <QuestionList faqs={[
        { question: 'How much does a graphic design project cost?', answer: 'Creative Skroll does not publish a universal rate. Pricing is quoted for the specific scope, number of assets, creative complexity, revisions and delivery requirements. Share a brief and budget range to discuss the right scope.' },
        { question: 'What determines packaging design cost?', answer: 'A packaging design quote depends on the number of products and unique layouts, dieline and print constraints, illustration or image requirements, artwork variants, revisions and required final files. Provide supplier dimensions, approved product copy and brand assets. Production and printing costs are scoped separately. Creative Skroll confirms a project-specific estimate rather than publishing an unverified fixed rate.' },
        { question: 'How do one-off projects and monthly design support differ?', answer: 'A one-off project has a defined outcome and asset list. Monthly creative support should specify a recurring workload, asset types and review cadence. Confirm the expected scope and availability before choosing either option.' },
        { question: 'Can an agency request a quote for white-label production?', answer: 'Yes. Discuss the project brief, ongoing workload if relevant, confidentiality, review process and file ownership before agreeing on the quote.' },
      ]} />
      <p className="mt-5"><a href="/agency-partnerships" className="text-primary underline">Explore agency and white-label collaboration</a>.</p>
    </section>
    <ProjectCta />
  </div></PageFrame>;
}
