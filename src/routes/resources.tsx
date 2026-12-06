import { createFileRoute } from '@tanstack/react-router';
import { Download } from 'lucide-react';
import { Breadcrumbs, PageFrame, QuestionList } from '@/components/ServiceLanding';

export const Route = createFileRoute('/resources')({
  staticData: { seo: {
    title: 'Free Brand Brief & Design Templates | Creative Skroll',
    description: 'Download free editable brand brief worksheets, a brand launch checklist and a four-week social media content planner. Original design resources for small businesses and teams.',
  } },
  component: Resources,
});

const resources = [
  {
    id: 'brand-brief',
    title: 'Brand brief worksheet',
    description: 'Turn an idea into a useful design brief. Define your audience, positioning, goals, project scope, references and practical constraints before approaching a designer.',
    example: 'For a new café, describe the customers, the experience you want to create, and the signage, menu and packaging you need.',
    files: [{name:'brand-brief.pdf',label:'Printable PDF'}, {name:'brand-brief.md',label:'Editable text (Markdown)'}],
    guide: {href:'/blog/prepare-a-design-brief',label:'How to prepare a design brief'},
    service: {href:'/services/brand-identity',label:'Explore brand identity design'},
  },
  {
    id: 'brand-launch-checklist',
    title: 'Brand launch checklist',
    description: 'Plan a launch by checking visual identity, file handover, print and digital assets, permissions and sign-off before your brand goes public.',
    example: 'Before publishing a new product line, check that your logo files, packaging artwork and digital assets match the approved identity.',
    files: [{name:'brand-launch-checklist.pdf',label:'Printable PDF'}, {name:'brand-launch-checklist.md',label:'Editable text (Markdown)'}],
    guide: {href:'/blog/design-file-handover-checklist',label:'Review your design file handover'},
    service: {href:'/services/print-packaging',label:'Explore packaging and print design'},
  },
  {
    id: 'social-content-planner',
    title: 'Four-week social media content planner',
    description: 'Plan twelve content slots around discovery, trust and enquiries. Track channels, creative assets, calls to action, publication dates and actual results.',
    example: 'An independent shop could plan a customer question, an original product-design feature and a clear enquiry invitation each week.',
    files: [{name:'social-content-planner.csv',label:'Editable spreadsheet (CSV)'}],
    guide: {href:'/blog/social-media-design-consistency',label:'Build a consistent social design system'},
    service: {href:'/services/social-media-design',label:'Explore social media design'},
  },
];

function Resources() {
  return <PageFrame><div className="mx-auto max-w-6xl px-6 md:px-10">
    <Breadcrumbs current="Free design resources"/>
    <p className="mt-6 text-xs uppercase tracking-[.3em] text-primary">SkrollKit resources · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free <span className="italic text-gold">design resources.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Free design templates for founders, small businesses, marketers and creative teams. Download a brand brief, brand launch checklist or social content planner, then adapt it to your own project. No account or email required.</p>
    <p className="mt-4 text-sm text-muted-foreground">Original Creative Skroll resources, version 1.0. Keep your completed documents private.</p>
    <div className="mt-10 grid gap-6 lg:grid-cols-3">
      {resources.map(resource => <section key={resource.id} id={resource.id} className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 md:p-8">
        <h2 className="font-serif text-3xl">{resource.title}</h2>
        <p className="text-muted-foreground">{resource.description}</p>
        <p className="rounded-xl bg-background p-4 text-sm"><strong>Example:</strong> {resource.example}</p>
        <div className="mt-auto flex flex-col gap-3 pt-3">
          {resource.files.map(file => <a key={file.name} download href={'/resources/downloads/'+file.name} aria-label={resource.title+' – download '+file.label} className="flex items-center gap-3 rounded-xl border border-primary px-4 py-3 text-primary hover:bg-primary hover:text-primary-foreground"><Download aria-hidden="true" className="h-5 w-5 shrink-0"/>{file.label}</a>)}
          <a href={resource.guide.href} className="text-sm text-primary underline">{resource.guide.label}</a>
          <a href={resource.service.href} className="text-sm text-primary underline">{resource.service.label} →</a>
        </div>
      </section>)}
    </div>
    <section className="mt-14 max-w-3xl">
      <h2 className="font-serif text-3xl">How to use your free resources</h2>
      <QuestionList faqs={[
        {question:'Are the templates free to use?',answer:'Yes. Use and adapt the resources for personal or internal business planning. Please do not resell or redistribute the unchanged original as your own. The source files include usage guidance.'},
        {question:'How do I edit the files?',answer:'Open the Markdown files in a text editor and the CSV planner in a spreadsheet application. Print the PDF worksheets or keep them as reference copies. The templates do not need an account.'},
        {question:'Do I need to share my completed brief online?',answer:'No. The files download to your device. Keep confidential information private and only share information that you choose to include in a project enquiry.'},
      ]}/>
    </section>
    <section className="mt-14 rounded-3xl border border-border bg-card p-8">
      <h2 className="font-serif text-3xl">Ready for the next step?</h2>
      <p className="mt-4 max-w-3xl text-muted-foreground">Use your brief to discuss a project with Creative Skroll, based in Jaipur and available for remote collaboration worldwide. We agree on deliverables, budget range, timelines and file requirements before a project starts.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a className="rounded-full bg-primary px-6 py-3 text-primary-foreground" href="/contact">Discuss your project →</a>
        <a className="rounded-full border border-border px-6 py-3" href="/international-graphic-design">International design services</a>
        <a className="rounded-full border border-border px-6 py-3" href="/tools">Explore free browser tools</a>
      </div>
    </section>
  </div></PageFrame>;
}
