import { responsiveImage } from "@/lib/responsive-image";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { portfolio, socials } from "@/data/portfolio";
import { servicePages, type ServicePage } from "@/data/services";
import { articles } from "@/data/articles";

const buttonStyle = "inline-flex items-center gap-3 rounded-full bg-primary px-7 py-3.5 text-xs uppercase tracking-[0.2em] text-primary-foreground shadow-[var(--shadow-gold)] hover:opacity-90";
const outlineStyle = "inline-flex items-center gap-3 rounded-full border border-border/70 px-7 py-3.5 text-xs uppercase tracking-[0.2em] hover:border-primary";

export function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <SiteNav />
      <main id="main-content" tabIndex={-1} className="relative z-10 pt-36 pb-24 md:pt-44">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function Breadcrumbs({ current, isService = false }: { current: string; isService?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap gap-2 text-xs text-muted-foreground">
      <a href="/" className="hover:text-primary">Home</a>
      <span aria-hidden="true">/</span>
      {isService && <><a href="/services" className="hover:text-primary">Services</a><span aria-hidden="true">/</span></>}
      <span aria-current="page" className="text-foreground">{current}</span>
    </nav>
  );
}
export function QuestionList({ faqs }: { faqs: { question: string; answer: string }[] }) {
  return (
    <div className="mt-8 divide-y divide-border/60 rounded-3xl border border-border/60 bg-card px-6 md:px-10">
      {faqs.map(({ question, answer }) => (
        <div key={question} className="py-6">
          <h3 className="font-serif text-xl md:text-2xl">{question}</h3>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{answer}</p>
        </div>
      ))}
    </div>
  );
}

export function ProjectCta({ service, serviceSlug }: { service?: string; serviceSlug?: string }) {
  const href = service
    ? `https://wa.me/917891447123?text=${encodeURIComponent(`Hi Sanchita, I found Creative Skroll and would like to discuss a ${service} project. Here are my requirements:`)}`
    : socials.whatsapp;
  return (
    <section className="mt-20 rounded-3xl border border-primary/25 bg-card p-8 md:p-12" style={{ boxShadow: "var(--shadow-luxe)" }}>
      <h2 className="font-serif text-3xl md:text-4xl">Let's discuss your <span className="italic text-gold">project.</span></h2>
      <p className="mt-4 max-w-2xl text-muted-foreground">Share your business, desired deliverables, budget range and expected timeline. We will discuss scope and availability before confirming a project quote.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={serviceSlug ? `/contact?service=${serviceSlug}` : "/contact"} className={buttonStyle}>Request a quote →</a>
        <a href={href} target="_blank" rel="noreferrer" className={outlineStyle}>Enquire on WhatsApp</a>
      </div>
    </section>
  );
}

export function ServiceCards({ services = servicePages }: { services?: ServicePage[] }) {
  return (
    <div className="mt-10 grid gap-5 md:grid-cols-2">
      {services.map((service) => (
        <a key={service.slug} href={`/services/${service.slug}`} className="group rounded-3xl border border-border/60 bg-card p-7 transition-colors hover:border-primary/60">
          <h3 className="font-serif text-2xl group-hover:text-primary">{service.name}</h3>
          <p className="mt-3 leading-relaxed text-muted-foreground">{service.description}</p>
          <span className="mt-6 inline-block text-xs uppercase tracking-[0.2em] text-primary">Explore service →</span>
        </a>
      ))}
    </div>
  );
}

export function ServiceLanding({ service }: { service: ServicePage }) {
  const examples = service.examples.map(id => portfolio.find(item => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const related = service.related.map(slug => servicePages.find(item => item.slug === slug)).filter((item): item is ServicePage => Boolean(item));
  const href = `https://wa.me/917891447123?text=${encodeURIComponent(`Hi Sanchita, I'd like a quote for ${service.name}. My brief is:`)}`;
  return (
    <PageFrame>
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <Breadcrumbs current={service.name} isService />
        <p className="text-xs uppercase tracking-[0.3em] text-primary">Creative Skroll · Jaipur, India · Worldwide</p>
        <h1 className="mt-4 max-w-4xl font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[1.05] tracking-tight">{service.name}</h1>
        <p className="mt-6 max-w-3xl text-xl leading-relaxed text-muted-foreground">{service.introduction}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={`/contact?service=${service.slug}`} className={buttonStyle}>Request a quote →</a>
          <a href={href} target="_blank" rel="noreferrer" className={outlineStyle}>WhatsApp</a>
          <a href={service.motion ? "/#motion" : "#selected-work"} className={outlineStyle}>View examples</a>
        </div>
        <section className="mt-20">
          <h2 className="font-serif text-3xl md:text-4xl">What we can <span className="italic text-gold">create.</span></h2>
          <p className="mt-4 max-w-3xl text-muted-foreground">Creative Skroll's projects are scoped around your actual requirements; these are typical areas to discuss rather than a fixed package.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {service.deliverables.map((item, i) => (
              <article key={item.title} className="rounded-3xl border border-border/60 bg-card p-7">
                <span className="font-serif text-4xl text-primary/50">0{i + 1}</span>
                <h3 className="mt-4 font-serif text-2xl">{item.title}</h3>
                <p className="mt-3 text-muted-foreground">{item.body}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="mt-16">
          <h2 className="font-serif text-3xl md:text-4xl">Who it's for</h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">{service.audience}</p>
        </section>
        <section id="selected-work" className="mt-20 scroll-mt-24">
          <h2 className="font-serif text-3xl md:text-4xl">Selected <span className="italic text-gold">work.</span></h2>
          {examples.length ? (
            <>
              <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {examples.map(item => (
                  <figure key={item.id} className="overflow-hidden rounded-2xl border border-border/60 bg-card">
                    <img src={item.src} {...responsiveImage(item.src, "(max-width: 640px) 90vw, 320px")} alt={item.alt} loading="lazy" className="aspect-square w-full object-contain" />
                    <figcaption className="p-4 text-sm text-muted-foreground">{item.title}</figcaption>
                  </figure>
                ))}
              </div>
              <a href="/#work" className="mt-6 inline-block text-sm text-primary hover:underline">Explore the full portfolio →</a>
            </>
          ) : (
            <div className="mt-6 rounded-2xl border border-border/60 bg-card p-8">
              <p className="text-muted-foreground">Explore the existing event films and brand promotion projects in our motion showcase.</p>
              <a href="/#motion" className="mt-5 inline-block text-primary hover:underline">Watch the motion showcase →</a>
            </div>
          )}
        </section>
        <section className="mt-20">
          <h2 className="font-serif text-3xl md:text-4xl">Frequently asked questions</h2>
          <QuestionList faqs={service.faqs} />
          <a href="/faqs" className="mt-6 inline-block text-primary hover:underline">More frequently asked questions →</a>
        </section>
        {articles.some(article => article.service === `/services/${service.slug}`) && (
          <section className="mt-16">
            <h2 className="font-serif text-3xl md:text-4xl">Practical guides for your project</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {articles.filter(article => article.service === `/services/${service.slug}`).map(article => (
                <a key={article.slug} href={`/blog/${article.slug}`} className="rounded-2xl border border-border bg-card p-6 hover:border-primary">
                  <h3 className="font-serif text-xl">{article.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{article.description}</p>
                  <span className="mt-4 inline-block text-primary text-sm">Read guide →</span>
                </a>
              ))}
            </div>
          </section>
        )}
        <ProjectCta service={service.name} serviceSlug={service.slug} />
        <section className="mt-20">
          <h2 className="font-serif text-3xl md:text-4xl">Related services</h2>
          <ServiceCards services={related} />
          <a href="/services" className="mt-6 inline-block text-primary hover:underline">Explore all services →</a>
        </section>
      </div>
    </PageFrame>
  );
}
