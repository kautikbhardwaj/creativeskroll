import { createFileRoute, notFound } from "@tanstack/react-router";
import { ServiceLanding } from "@/components/ServiceLanding";
import { servicePages, serviceSeo, servicesIndexSeo } from "@/data/services";

export const Route = createFileRoute("/services/$slug")({
  staticData: { seo: { ...servicesIndexSeo, paths: servicePages.map(serviceSeo) } },
  loader: ({ params }) => {
    const service = servicePages.find(item => item.slug === params.slug);
    if (!service) throw notFound();
    return service;
  },
  component: ServicePageComponent,
});

function ServicePageComponent() {
  return <ServiceLanding service={Route.useLoaderData()} />;
}
