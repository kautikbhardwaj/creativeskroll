import { responsiveImage } from "@/lib/responsive-image";
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { articles } from '@/data/articles';
import { portfolio, type PortfolioItem } from '@/data/portfolio';
import { QuestionList } from '@/components/ServiceLanding';

export function ArticlePage({ index }: { index: number }) {
  const article = articles[index];
  const work = (article.examples ?? []).map(id => portfolio.find(item => item.id === id)).filter((item): item is PortfolioItem => Boolean(item));
  const related = articles.filter(item => item !== article && item.service === article.service).slice(0, 3);
  const serviceSlug = article.service.startsWith('/services/') ? article.service.slice('/services/'.length) : undefined;
  return (
    <>
      <SiteNav />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-4xl px-6 pt-36 pb-24 md:px-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          <a href="/" className="hover:text-primary">Home</a><span aria-hidden="true">/</span>
          <a href="/blog" className="text-primary">Design journal</a><span aria-hidden="true">/</span>
          <span aria-current="page">Guide</span>
        </nav>
        <article>
          <h1 className="mt-6 font-serif text-4xl leading-tight md:text-6xl">{article.title}</h1>
          <p className="mt-4 text-sm text-muted-foreground">Prepared by Creative Skroll. <a className="text-primary underline underline-offset-4" href="/about">Meet founder Sanchita Bhatia</a>.</p>
          <p className="mt-8 text-xl leading-relaxed text-muted-foreground">{article.intro}</p>
          {article.slug === 'motion-graphics-cost-india-2026' && (
            <aside className="mt-6 rounded-2xl border border-primary/25 bg-card p-5 sm:p-6" aria-label="Motion graphics project enquiry">
              <p className="font-serif text-xl">Already have a video project in mind?</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Share the duration, intended platform, available assets and deadline to discuss a project-specific quote. No fixed package or commitment is assumed.</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
                <a href="/contact?service=motion-graphics" className="inline-flex rounded-full bg-primary px-5 py-3 text-primary-foreground">Discuss a motion graphics quote →</a>
                <a href="/resources" className="text-primary underline underline-offset-4">Get a free design brief template</a>
              </div>
            </aside>
          )}
          {article.sections.map(([heading, body]) => (
            <section className="mt-9" key={heading}>
              <h2 className="font-serif text-3xl">{heading}</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">{body}</p>
            </section>
          ))}
          {article.checklist && (
            <section className="mt-12 rounded-3xl border border-primary/25 bg-card p-6 md:p-8">
              <h2 className="font-serif text-3xl">Your project checklist</h2>
              <ul className="mt-5 space-y-3 text-muted-foreground">
                {article.checklist.map(item => <li className="flex gap-3" key={item}><span className="text-primary" aria-hidden="true">✓</span>{item}</li>)}
              </ul>
            </section>
          )}
          {(work.length > 0 || article.showreel) && (
            <section className="mt-12">
              <h2 className="font-serif text-3xl">Explore relevant studio work</h2>
              <p className="mt-3 text-muted-foreground">These pieces are examples from our published portfolio, not claims of a particular client outcome.</p>
              {work.length > 0 && (
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  {work.map(item => (
                    <figure key={item.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                      <img src={item.src} {...responsiveImage(item.src, "(max-width: 640px) 90vw, 320px")} alt={item.alt} loading="lazy" className="aspect-square w-full object-contain" />
                      <figcaption className="p-4 text-sm text-muted-foreground">{item.title}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              <a href={article.showreel ? "/#motion" : "/portfolio"} className="mt-5 inline-block text-primary hover:underline">{article.showreel ? "Watch the motion showcase" : "Explore our design portfolio"} →</a>
            </section>
          )}
          {article.faqs && (
            <section className="mt-12">
              <h2 className="font-serif text-3xl">Frequently asked questions</h2>
              <QuestionList faqs={article.faqs} />
            </section>
          )}
        </article>
        <section className="mt-12 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-serif text-2xl">Ready to start?</h2>
          <p className="mt-3 text-muted-foreground">Share your business context and design needs with Creative Skroll.</p>
          <div className="mt-5 flex flex-wrap gap-4">
            <a href={serviceSlug ? `/contact?service=${serviceSlug}` : "/contact"} className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Discuss your project →</a>
            <a href={article.service} className="rounded-full border border-border px-6 py-3">Related design services</a>
            <a href="/pricing" className="rounded-full border border-border px-6 py-3">Explore project scopes</a>
            <a href="/tools#design-brief" className="rounded-full border border-border px-6 py-3">Try the free brief generator</a>
            <a href="/resources" className="rounded-full border border-border px-6 py-3">Free design templates</a>
          </div>
        </section>
        <section className="mt-12">
          <h2 className="font-serif text-2xl">Keep exploring</h2>
          <ul className="mt-4 space-y-3 text-primary">
            {article.resources?.map(item => <li key={item.href}><a href={item.href} className="hover:underline">{item.label} →</a></li>)}
            {related.map(item => <li key={item.slug}><a href={`/blog/${item.slug}`} className="hover:underline">{item.title} →</a></li>)}
            <li><a href="/blog" className="hover:underline">Explore all design guides →</a></li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
