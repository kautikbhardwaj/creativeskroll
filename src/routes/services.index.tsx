import { createFileRoute } from "@tanstack/react-router";
import { Breadcrumbs, PageFrame, ProjectCta, ServiceCards } from "@/components/ServiceLanding";
import { servicesIndexSeo } from "@/data/services";

export const Route = createFileRoute("/services/")({
  staticData: { seo: servicesIndexSeo },
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <PageFrame>
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <Breadcrumbs current="Services" />
        <p className="text-xs uppercase tracking-[0.3em] text-primary">Creative Skroll · Jaipur, India · Worldwide</p>
        <h1 className="mt-4 max-w-4xl font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[1.05] tracking-tight">Graphic design &amp; <span className="italic text-gold">branding services.</span></h1>
        <p className="mt-6 max-w-3xl text-xl leading-relaxed text-muted-foreground">Founder-led design by Sanchita Bhatia, from original logo and identity systems to social media graphics, print creative and motion projects. Based in Jaipur and collaborating with clients across India and worldwide.</p>
        <ServiceCards />
        <ProjectCta />
        <section className="mt-12">
          <h2 className="font-serif text-3xl">Not sure where to start?</h2>
          <p className="mt-3 text-muted-foreground">Browse our <a href="/faqs" className="text-primary hover:underline">frequently asked questions</a>, explore the <a href="/#work" className="text-primary hover:underline">portfolio</a>, or learn more <a href="/about" className="text-primary hover:underline">about our founder.</a></p>
        </section>
      </div>
    </PageFrame>
  );
}
