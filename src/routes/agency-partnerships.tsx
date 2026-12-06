import { createFileRoute } from '@tanstack/react-router';
import { PageFrame, Breadcrumbs, QuestionList, ProjectCta } from '@/components/ServiceLanding';
export const Route = createFileRoute('/agency-partnerships')({
  staticData: {seo:{title:'White-Label Design Support for Agencies | Creative Skroll',description:'Discuss remote white-label graphic design for agencies in India and internationally: branding, social media, packaging and motion design.'}},
  component: AgencyPartnerships,
});
function AgencyPartnerships(){ return <PageFrame><div className="mx-auto max-w-5xl px-6 md:px-10">
  <Breadcrumbs current="Agency partnerships"/>
  <p className="text-xs uppercase tracking-[.3em] text-primary">Creative collaboration</p>
  <h1 className="mt-4 font-serif text-5xl md:text-7xl">White-label design support for <span className="text-gold italic">agencies.</span></h1>
  <p className="mt-6 max-w-3xl text-lg text-muted-foreground">Need extra creative capacity for a client brief? Discuss project-based production or recurring support with Sanchita Bhatia at Creative Skroll. The scope, availability and commercial terms are agreed before work begins.</p>
  <div className="mt-8 flex flex-wrap gap-3"><a href="/contact?service=white-label" className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Discuss agency support →</a><a href="/portfolio" className="rounded-full border border-border px-6 py-3">View portfolio</a></div>
  <div className="mt-8 grid gap-5 md:grid-cols-2">{[
    ['Brand identity','Logo systems, visual identity and brand applications.','/services/brand-identity'],
    ['Social media production','Campaign artwork, creative variations and branded templates.','/services/social-media-design'],
    ['Print and packaging','Design layouts and artwork prepared against supplier requirements.','/services/print-packaging'],
    ['Motion and video','Discuss creative direction, graphic animation and editing requirements.','/services/motion-graphics']
  ].map(([title,body,link])=><a key={title} href={link} className="rounded-2xl border border-border bg-card p-6"><h2 className="font-serif text-2xl">{title}</h2><p className="mt-3 text-muted-foreground">{body}</p></a>)}</div>
  <section className="mt-12 space-y-4"><h2 className="font-serif text-3xl">How to scope a white-label project</h2><ol className="list-decimal space-y-2 pl-6"><li>Share the client's brand guidelines, project scope, deliverables and target date.</li><li>Agree on design ownership, confidentiality, feedback process and handover formats before work starts.</li><li>Confirm scope and pricing in writing; discuss recurring support separately if required.</li></ol><p>For recurring design work, define the deliverable mix and expected review process rather than treating the arrangement as unlimited work.</p></section>
  <section className="mt-12"><h2 className="font-serif text-3xl">Choose the right collaboration model</h2>
    <div className="mt-6 grid gap-5 md:grid-cols-2">
      <article className="rounded-2xl border border-border bg-card p-6"><h3 className="font-serif text-2xl">Project-based overflow</h3><p className="mt-3 text-muted-foreground">Best for a launch, pitch, campaign or defined production backlog. Share the deadline, asset list and approval process for a project-specific quote.</p></article>
      <article className="rounded-2xl border border-border bg-card p-6"><h3 className="font-serif text-2xl">Recurring production</h3><p className="mt-3 text-muted-foreground">Best when client accounts need regular creative assets. Agree the expected workload, review cadence and scope before confirming availability.</p><a href="/services/monthly-design-support" className="mt-4 inline-block text-primary underline">Explore monthly design support</a></article>
    </div>
  </section>
  <section className="mt-12"><h2 className="font-serif text-3xl">Frequently asked questions</h2><QuestionList faqs={[
    {question:"What is white-label graphic design?",answer:"White-label design is outsourced creative production where the agency manages its client relationship and a design partner produces agreed assets. Credit, ownership and confidentiality depend on the written agreement."},
    {question:"Can an agency request confidential creative work?",answer:"Discuss confidentiality, portfolio permissions, file access and any NDA requirements before sharing sensitive client information. Terms are confirmed individually before work starts."},
    {question:"How is agency design support priced?",answer:"Pricing depends on deliverables, complexity, revisions, file formats and deadlines. Share a brief for a project-specific or recurring quote; no fixed rate or unlimited workload is assumed."},
    {question:"What should an agency include in its design brief?",answer:"Provide the brand guidelines, approved copy and assets, output dimensions, file formats, deadlines, revision expectations and designated reviewer. Confirm that you have permission to share client materials."},
    {question:"Can agencies outside India enquire?",answer:"Yes, remote enquiries are welcome. Share the working time zone, currency, project milestones and approval schedule so both parties can agree workable conditions."}
  ]}/></section>
  <section className="mt-12 rounded-3xl border border-border bg-card p-6">
    <h2 className="font-serif text-3xl">Working across borders</h2>
    <p className="mt-3 text-muted-foreground">Creative Skroll is based in Jaipur, India, and welcomes remote enquiries from international agencies. Share the following details at project enquiry so both teams can confirm a workable approach, rather than assuming fixed hours or response times.</p>
    <ul className="mt-5 list-disc space-y-3 pl-5 text-muted-foreground">
      <li><strong>Review schedule:</strong> specify your time zone, preferred meeting windows, milestones and who sends consolidated feedback.</li>
      <li><strong>Deliverables:</strong> list required sizes, platforms, editable files and exports; confirm brand assets and approval responsibilities.</li>
      <li><strong>Project terms:</strong> discuss quote currency, invoicing requirements, payment milestones, usage rights and confidentiality before work starts.</li>
      <li><strong>Client materials:</strong> share only materials you are authorised to use, through an agreed file-sharing method. Confirm whether work can be shown publicly.</li>
    </ul>
    <p className="mt-5 text-muted-foreground">See the <a href="/international-graphic-design" className="text-primary underline">international design services guide</a> for market-specific briefing considerations. Use our <a href="/blog/prepare-a-design-brief" className="text-primary underline">design brief guide</a> and <a href="/blog/design-file-handover-checklist" className="text-primary underline">file handover checklist</a> to define a scope. <a href="/pricing" className="text-primary underline">Compare pricing factors</a> before requesting a tailored estimate.</p>
    <div className="mt-6 flex flex-wrap items-center gap-4">
      <a href="/contact?service=white-label" className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Discuss agency support →</a>
      <a href="/portfolio" className="text-primary underline">View portfolio</a>
    </div>
  </section>
  <ProjectCta service="white-label agency design support" serviceSlug="white-label"/>
</div></PageFrame>}
