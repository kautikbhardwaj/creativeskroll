import { createFileRoute } from '@tanstack/react-router';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { socials } from '@/data/portfolio';
import { useState } from 'react';

export const Route = createFileRoute('/contact')({
  staticData: { seo: { title: 'Get a Design Quote | Creativeskroll Jaipur', description: 'Plan your logo, branding, packaging, social media or motion graphics project with Sanchita Bhatia at Creativeskroll. Send a structured project brief on WhatsApp.' } },
  component: ContactPage,
});
const inputClass = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary';
function ContactPage() {
  const [message, setMessage] = useState<string | null>(null);
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pb-24 pt-36 md:px-10">
    <p className="text-xs uppercase tracking-[.3em] text-primary">Start a project</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Tell us about your <span className="text-gold italic">brand.</span></h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Share a few details to prepare a clear project brief. Review your project brief locally before choosing to open WhatsApp. The website does not save entries from this form.</p>
    <form className="mt-10 grid gap-5 rounded-3xl border border-border bg-card p-6 md:grid-cols-2 md:p-10" onSubmit={(e)=>{
      e.preventDefault(); const d=new FormData(e.currentTarget);
      const text=['Hi Sanchita, I would like to discuss a design project.', ...['Name','Business','Service','Budget','Timeline','Brief'].map(k=>`${k}: ${String(d.get(k)||'Not specified').trim()}`)].join('\n');
      setMessage(text);
    }} onChange={()=>setMessage(null)}>
      <label className="grid gap-2">Your name <input name="Name" required maxLength={100} autoComplete="name" className={inputClass}/></label>
      <label className="grid gap-2">Business / organisation <input name="Business" maxLength={120} autoComplete="organization" className={inputClass}/></label>
      <label className="grid gap-2">Service <select name="Service" required className={inputClass}><option value="">Select a service</option>{['Logo design','Brand identity','Social media design','Packaging / print','Motion graphics / video','Monthly design support','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="grid gap-2">Approximate budget <select name="Budget" className={inputClass}><option>Not decided</option><option>Under ₹10,000</option><option>₹10,000–₹25,000</option><option>₹25,000–₹50,000</option><option>Above ₹50,000</option><option>International / other currency</option></select></label>
      <label className="grid gap-2 md:col-span-2">Target timeline <input name="Timeline" maxLength={100} placeholder="e.g. within 3 weeks" className={inputClass}/></label>
      <label className="grid gap-2 md:col-span-2">Project brief <textarea name="Brief" rows={5} required maxLength={1500} placeholder="What do you need, who is your audience, and what are your goals?" className={inputClass}/></label>
      <button type="submit" className="w-fit rounded-full bg-primary px-7 py-4 text-sm uppercase tracking-widest text-primary-foreground">Preview project brief →</button>
      {message && <div className="md:col-span-2 rounded-xl border border-border bg-background p-5"><p role="status" className="text-sm text-muted-foreground">Your brief is ready. Review it before continuing.</p><pre className="mt-3 whitespace-pre-wrap break-words text-sm">{message}</pre><p className="mt-3 text-sm text-muted-foreground">Opening WhatsApp shares this prefilled message with WhatsApp; you choose whether to send it to Creative Skroll.</p><a href={`${socials.whatsapp.split('?')[0]}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Open WhatsApp →</a></div>}
    </form>
    <p className="mt-6 text-sm text-muted-foreground">Prefer a conversation? <a href={socials.whatsapp} className="text-primary underline" target="_blank" rel="noreferrer">Contact us directly on WhatsApp.</a> We work from Jaipur with clients across India and worldwide. <a href="/privacy" className="text-primary underline">Website privacy notice.</a></p>
  </main><SiteFooter/></>;
}
