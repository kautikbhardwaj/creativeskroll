import { createFileRoute } from '@tanstack/react-router';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { socials } from '@/data/portfolio';
import { buildEnquiryLinks } from '@/lib/enquiry-links';
import { useState } from 'react';

const serviceOptions = {
  'logo-design': 'Logo design', 'brand-identity': 'Brand identity', 'social-media-design': 'Social media design',
  'print-packaging': 'Packaging / print', 'motion-graphics': 'Motion graphics / video', 'meta-ad-creatives': 'Meta ad creatives',
  'restaurant-menu-design': 'Restaurant menu design', 'youtube-thumbnail-design': 'YouTube thumbnail design',
  'monthly-design-support': 'Monthly design support', 'white-label': 'White-label agency support', 'other': 'Other',
} as const;
type ServiceKey = keyof typeof serviceOptions;
function isService(value: unknown): value is ServiceKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(serviceOptions, value);
}
export const Route = createFileRoute('/contact')({
  validateSearch: (search: Record<string, unknown>): { service?: ServiceKey; scope?: 'international' } => ({
    ...(isService(search.service) ? { service: search.service } : {}),
    ...(search.scope === 'international' ? { scope: 'international' as const } : {}),
  }),
  staticData: { seo: { title: 'Get a Design Quote | Creativeskroll Jaipur', description: 'Plan your logo, branding, packaging, social media or motion graphics project with Sanchita Bhatia at Creativeskroll. Review your brief and choose email or WhatsApp.' } },
  component: ContactPage,
});
const inputClass = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary';
function ContactPage() {
  const { service, scope } = Route.useSearch();
  const [international, setInternational] = useState(scope === 'international');
  const [message, setMessage] = useState<string | null>(null);
  const links = message ? buildEnquiryLinks(message, socials.whatsapp) : null;
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pb-24 pt-36 md:px-10">
    <p className="text-xs uppercase tracking-[.3em] text-primary">Start a project</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Tell us about your <span className="text-gold italic">brand.</span></h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Share a few details to prepare a clear project brief. Review it locally, then choose email or WhatsApp to send it. The website does not save entries from this form.</p>
    <form className="mt-10 grid gap-5 rounded-3xl border border-border bg-card p-6 md:grid-cols-2 md:p-10" onSubmit={(e)=>{
      e.preventDefault(); const d=new FormData(e.currentTarget);
      const fields = ['Name','Business','Service', ...(international ? ['Country','Time zone','Preferred currency','Budget'] : ['Budget']), 'Timeline','Brief'];
      const text=[international ? 'Hi Sanchita, I would like to discuss an international design project.' : 'Hi Sanchita, I would like to discuss a design project.', ...fields.map(k=>`${k}: ${String(d.get(k)||'Not specified').trim()}`)].join('\n');
      setMessage(text);
    }} onChange={()=>setMessage(null)}>
      <label className="grid gap-2">Your name <input name="Name" required maxLength={100} autoComplete="name" className={inputClass}/></label>
      <label className="grid gap-2">Business / organisation <input name="Business" maxLength={120} autoComplete="organization" className={inputClass}/></label>
      <label className="grid gap-2">Service <select key={service} name="Service" required className={inputClass} defaultValue={service ? serviceOptions[service] : ''}><option value="">Select a service</option>{Object.values(serviceOptions).map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="flex items-center gap-3 md:col-span-2"><input type="checkbox" className="h-5 w-5 accent-primary" checked={international} onChange={e=>{setInternational(e.target.checked);setMessage(null)}}/> International / cross-border project (optional)</label>
      {international ? <>
        <label className="grid gap-2">Country / market <input name="Country" maxLength={80} placeholder="e.g. United Kingdom" className={inputClass}/></label>
        <label className="grid gap-2">Local time zone / preferred review window <input name="Time zone" maxLength={100} placeholder="e.g. London, afternoons" className={inputClass}/></label>
        <label className="grid gap-2">Preferred quote currency <select name="Preferred currency" className={inputClass}><option>Not decided</option>{['USD','GBP','EUR','CAD','AED','AUD','NZD','INR','Other / discuss'].map(currency=><option key={currency}>{currency}</option>)}</select></label>
        <label className="grid gap-2">Approximate budget range <input key="international-budget" name="Budget" maxLength={100} placeholder="e.g. 500–800, or not decided" className={inputClass}/></label>
        <p className="text-sm text-muted-foreground md:col-span-2">Currency, invoicing and payment terms are subject to agreement. No payment is collected here.</p>
      </> : <label className="grid gap-2">Approximate budget <select key="domestic-budget" name="Budget" className={inputClass}><option>Not decided</option><option>Under ₹10,000</option><option>₹10,000–₹25,000</option><option>₹25,000–₹50,000</option><option>Above ₹50,000</option><option>International / other currency</option></select></label>}
      <label className="grid gap-2 md:col-span-2">Target timeline <input name="Timeline" maxLength={100} placeholder="e.g. within 3 weeks" className={inputClass}/></label>
      <label className="grid gap-2 md:col-span-2">Project brief <textarea name="Brief" rows={5} required maxLength={1500} placeholder="What do you need, who is your audience, and what are your goals?" className={inputClass}/></label>
      <button type="submit" className="w-fit rounded-full bg-primary px-7 py-4 text-sm uppercase tracking-widest text-primary-foreground">Preview project brief →</button>
      {message && links && <div className="md:col-span-2 rounded-xl border border-border bg-background p-5"><p role="status" className="text-sm text-muted-foreground">Your brief is ready. Review it before choosing where to send it.</p><pre className="mt-3 whitespace-pre-wrap break-words text-sm">{message}</pre><p className="mt-3 text-sm text-muted-foreground">Each option opens a prefilled draft in your email app or WhatsApp. Review it there and choose whether to send it to Creative Skroll.</p><div className="mt-4 flex flex-wrap gap-3"><a href={links.email} className="inline-block rounded-full border border-primary px-6 py-3 text-primary">Email project brief →</a><a href={links.whatsapp} target="_blank" rel="noreferrer" className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Open WhatsApp →</a></div></div>}
    </form>
    <p className="mt-6 text-sm text-muted-foreground">Prefer a conversation? <a href={socials.whatsapp} className="text-primary underline" target="_blank" rel="noreferrer">Contact us directly on WhatsApp.</a> We welcome local and <a href="/international-graphic-design" className="text-primary underline">international project enquiries</a> from Jaipur. <a href="/privacy" className="text-primary underline">Website privacy notice.</a></p>
  </main><SiteFooter/></>;
}
