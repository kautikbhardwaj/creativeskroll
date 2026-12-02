import { createFileRoute } from '@tanstack/react-router';
import { PageFrame, Breadcrumbs } from '@/components/ServiceLanding';
export const Route = createFileRoute('/agency-partnerships')({
  staticData: {seo:{title:'White-Label Graphic Design Support | Creative Skroll',description:'Discuss project-based or recurring creative support for design, branding, packaging, social media and motion work with Creative Skroll.'}},
  component: AgencyPartnerships,
});
function AgencyPartnerships(){ return <PageFrame><div className="mx-auto max-w-5xl px-6 md:px-10">
  <Breadcrumbs current="Agency partnerships"/>
  <p className="text-xs uppercase tracking-[.3em] text-primary">Creative collaboration</p>
  <h1 className="mt-4 font-serif text-5xl md:text-7xl">Design support for <span className="text-gold italic">agencies.</span></h1>
  <p className="mt-6 max-w-3xl text-lg text-muted-foreground">Need extra creative capacity for a client brief? Discuss project-based production or recurring support with Sanchita Bhatia at Creative Skroll. The scope, availability and commercial terms are agreed before work begins.</p>
  <div className="mt-8 grid gap-5 md:grid-cols-2">{[
    ['Brand identity','Logo systems, visual identity and brand applications.','/services/brand-identity'],
    ['Social media production','Campaign artwork, creative variations and branded templates.','/services/social-media-design'],
    ['Print and packaging','Design layouts and artwork prepared against supplier requirements.','/services/print-packaging'],
    ['Motion and video','Discuss creative direction, graphic animation and editing requirements.','/services/motion-graphics']
  ].map(([title,body,link])=><a key={title} href={link} className="rounded-2xl border border-border bg-card p-6"><h2 className="font-serif text-2xl">{title}</h2><p className="mt-3 text-muted-foreground">{body}</p></a>)}</div>
  <section className="mt-12 space-y-4"><h2 className="font-serif text-3xl">How to scope a white-label project</h2><ol className="list-decimal space-y-2 pl-6"><li>Share the client's brand guidelines, project scope, deliverables and target date.</li><li>Agree on design ownership, confidentiality, feedback process and handover formats before work starts.</li><li>Confirm scope and pricing in writing; discuss recurring support separately if required.</li></ol><p>For recurring design work, define the deliverable mix and expected review process rather than treating the arrangement as unlimited work.</p></section>
  <section className="mt-12 rounded-3xl border border-border bg-card p-6"><h2 className="font-serif text-3xl">Working across borders</h2><p className="mt-3 text-muted-foreground">Creative Skroll is based in Jaipur, India, and welcomes enquiries from international clients. Share your time zone, preferred feedback process and currency so these can be addressed when the project is scoped.</p><a href="/contact?service=white-label" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Discuss agency support →</a><a href="/portfolio" className="ml-4 inline-block text-primary underline">View portfolio</a></section>
</div></PageFrame>}
