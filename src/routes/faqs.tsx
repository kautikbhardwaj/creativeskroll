import { createFileRoute } from "@tanstack/react-router";
import { Breadcrumbs, PageFrame, ProjectCta, QuestionList } from "@/components/ServiceLanding";
import { commonFaqs, faqsSeo } from "@/data/services";

export const Route = createFileRoute("/faqs")({
  staticData: { seo: faqsSeo },
  component: FAQsPage,
});

function FAQsPage() {
  return (
    <PageFrame>
      <div className="mx-auto max-w-4xl px-6 md:px-10">
        <Breadcrumbs current="FAQs" />
        <p className="text-xs uppercase tracking-[0.3em] text-primary">Creative Skroll · Project guidance</p>
        <h1 className="mt-4 font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[1.05] tracking-tight">Frequently asked <span className="italic text-gold">questions.</span></h1>
        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">Understand how to request a quote, collaborate on a project and explore the design services available from Creative Skroll.</p>
        <section className="mt-12">
          <h2 className="font-serif text-3xl">Your project questions, answered.</h2>
          <QuestionList faqs={commonFaqs} />
        </section>
        <p className="mt-8 text-muted-foreground">Explore our <a href="/services" className="text-primary hover:underline">design services</a> for more specific answers and relevant portfolio examples.</p>
        <ProjectCta />
      </div>
    </PageFrame>
  );
}
