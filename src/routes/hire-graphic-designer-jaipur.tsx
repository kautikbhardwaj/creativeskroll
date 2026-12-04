import { createFileRoute } from '@tanstack/react-router';
import { Breadcrumbs, PageFrame, ProjectCta, QuestionList } from '@/components/ServiceLanding';
import { responsiveImage } from '@/lib/responsive-image';
import { portfolio } from '@/data/portfolio';

const examples = ['logo-1', 'letterhead-chhaunk', 'menu-restaurant']
  .map(id => portfolio.find(item => item.id === id))
  .filter((item): item is NonNullable<typeof item> => Boolean(item));

export const Route = createFileRoute('/hire-graphic-designer-jaipur')({
  staticData: { seo: {
    title: 'Hire a Graphic Designer in Jaipur | Creative Skroll',
    description: 'Work with Jaipur-based graphic designer Sanchita Bhatia for logo, branding, packaging, social media and motion design. View portfolio and request a tailored quote.',
  } },
  component: HirePage,
});

function HirePage() {
  return <PageFrame><div className="mx-auto max-w-5xl px-6 md:px-10">
    <Breadcrumbs current="Hire a graphic designer in Jaipur" />
    <p className="text-xs uppercase tracking-[0.3em] text-primary">Creative Skroll · Jaipur, Rajasthan</p>
    <h1 className="mt-4 font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[1.05]">Looking for a graphic designer <span className="italic text-gold">in Jaipur?</span></h1>
    <p className="mt-6 max-w-3xl text-xl leading-relaxed text-muted-foreground">Creative Skroll is the founder-led design studio of Sanchita Bhatia, based in Jaipur. If you're launching a business, refreshing a brand, promoting a campaign or preparing print and digital collateral, start with a brief and discuss the right project scope. Remote collaboration is also welcome.</p>
    <div className="mt-7 flex flex-wrap gap-4">
      <a href="/contact" className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Request a project quote →</a>
      <a href="/portfolio" className="rounded-full border border-border px-6 py-3">View the portfolio</a>
    </div>
    <section className="mt-14">
      <h2 className="font-serif text-3xl">What kind of designer do you need?</h2>
      <p className="mt-3 text-muted-foreground">Choose the work your business needs today. Discuss connected deliverables together rather than ordering disconnected artwork.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          ['logo-design', 'Logo and visual identity', 'For a launch, discuss the mark, variants and applications. For a broader visual identity, include colour, typography and brand guidance.'],
          ['restaurant-menu-design', 'Restaurant and hospitality design', 'Coordinate the logo, menu, takeaway artwork and opening promotion. Provide menu content and printer specifications.'],
          ['print-packaging', 'Print and packaging design', 'Share the printer’s exact dimensions, dielines if relevant, and approved product text before artwork begins.'],
          ['social-media-design', 'Marketing and social media design', 'List your campaign assets, channels and monthly workload; decide who supplies the content and approves designs.'],
          ['motion-graphics', 'Motion and video design', 'Share the purpose, visual references, target duration, footage and required exports.'],
        ].map(([slug, title, copy]) => <article key={slug} className="rounded-2xl border border-border bg-card p-6"><h3 className="font-serif text-2xl"><a className="text-primary hover:underline" href={'/services/' + slug}>{title}</a></h3><p className="mt-3 leading-relaxed text-muted-foreground">{copy}</p></article>)}
      </div>
    </section>
    <section className="mt-14">
      <h2 className="font-serif text-3xl">See the designer's actual work</h2>
      <p className="mt-3 text-muted-foreground">Review these published portfolio pieces and their design categories. They illustrate visual work, not guaranteed results for your own business.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {examples.map(item => <a key={item.id} href={'/portfolio/' + item.id} className="overflow-hidden rounded-2xl border border-border bg-card hover:border-primary">
          <img src={item.src} {...responsiveImage(item.src, '(max-width: 640px) 90vw, 320px')} alt={item.alt} loading="lazy" className="aspect-square w-full object-contain" />
          <p className="p-4 text-sm">{item.title}</p>
        </a>)}
      </div>
    </section>
    <section className="mt-14">
      <h2 className="font-serif text-3xl">Before you hire: a practical checklist</h2>
      <ol className="mt-5 list-decimal space-y-3 pl-6 text-muted-foreground">
        <li>Explain what you sell, your audience, what is not working with your current design and the desired outcome.</li>
        <li>Share the usages: for example, a shop sign, menu, packaging label, Instagram post or launch video. Attach existing brand files and supplier requirements where applicable.</li>
        <li>Agree which work the studio will handle and which assets, copy or approvals your team will supply.</li>
        <li>Compare quotes with the same deliverables, revision arrangements, timeline, export formats and rights.</li>
        <li>Confirm how reviews will happen, who approves the design, and which files will be delivered at handover.</li>
      </ol>
      <p className="mt-5"><a href="/blog/prepare-a-design-brief" className="text-primary underline">Prepare a design brief</a> · <a href="/pricing" className="text-primary underline">Explore pricing factors</a> · <a href="/about" className="text-primary underline">Meet Sanchita</a></p>
    </section>
    <section className="mt-14">
      <h2 className="font-serif text-3xl">Frequently asked questions</h2>
      <QuestionList faqs={[
        {question:'Can I work with a Jaipur-based designer if my business is outside Jaipur?', answer:'Yes. Creative Skroll welcomes remote enquiries. Discuss your project requirements, communication preferences and deadlines before confirming the scope.'},
        {question:'How much does it cost to hire a graphic designer in Jaipur?', answer:'The estimate depends on deliverables, research, revisions, complexity and timeline. Creative Skroll prepares project-specific quotes rather than a universal price.'},
        {question:'Can you handle design for a new restaurant or shop?', answer:'You can enquire about identity, menus, packaging, print artwork and marketing creatives. Confirm supplier specifications and required production services separately.'},
        {question:'What should I share before asking for a quote?', answer:'Start with your business, audience, design objective, examples of the desired direction, intended applications, deadline and budget range.'},
      ]}/>
    </section>
    <ProjectCta />
  </div></PageFrame>;
}
