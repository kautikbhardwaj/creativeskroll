import { useEffect, useState } from "react";
import { browserSignalOptOut, getAnalyticsPreference, setAnalyticsPreference, type AnalyticsPreference } from "@/lib/admin-analytics";

/** Non-blocking, opt-in IP/location/network preference. No ID, cookie or paid vendor. */
export function VisitAnalyticsChoice() {
  const [open,setOpen]=useState(false);
  const [signalOff,setSignalOff]=useState(false);
  const [current,setCurrent]=useState<AnalyticsPreference|null>(null);
  useEffect(()=>{
    const signal=browserSignalOptOut();
    const preference=getAnalyticsPreference();
    setSignalOff(signal);setCurrent(preference);
    if(!signal&&preference===null)setOpen(true);
    const manage=()=>{setSignalOff(browserSignalOptOut());setCurrent(getAnalyticsPreference());setOpen(true);};
    window.addEventListener('cs-analytics-preferences',manage);
    return ()=>window.removeEventListener('cs-analytics-preferences',manage);
  },[]);
  const choose=(value:AnalyticsPreference)=>{
    setAnalyticsPreference(value);setCurrent(value);setOpen(false);
  };
  if(!open)return null;
  return <aside aria-label="Website analytics preferences" className="fixed z-[100] bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md border border-border bg-background shadow-xl rounded-lg p-4 text-sm text-foreground">
    <h2 className="font-semibold">Website analytics</h2>
    {signalOff?<p className="text-muted-foreground mt-2">Your browser privacy signal is active. First-party analytics are disabled.</p>:<>
      <p className="text-muted-foreground mt-2">Choose how Creative Skroll records website activity. Detailed analytics includes your network IP, network organization/ASN, and approximate city/state in a private report for 7 days. Anonymous analytics records broad information such as country, without the network IP, network organization/ASN, or city/state. You can also disable first-party analytics. Your choice applies to events not yet recorded and future activity.</p>
      {current&&<p className="text-xs mt-2">Current preference: {current==='detailed'?'Detailed':current==='off'?'Off':'Anonymous only'}</p>}
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className="rounded border border-border px-3 py-2 font-medium hover:border-primary" onClick={()=>choose('anonymous')}>Anonymous only</button>
        <button type="button" className="rounded border border-border px-3 py-2 font-medium hover:border-primary" onClick={()=>choose('detailed')}>Allow detailed (IP, city &amp; network)</button>
        <button type="button" className="rounded border border-border px-3 py-2 font-medium hover:border-primary" onClick={()=>choose('off')}>Disable analytics</button>
      </div>
    </>}
    <div className="flex gap-4 items-center mt-3 text-xs"><a href="/privacy" className="underline">Privacy notice</a><button type="button" className="underline" onClick={()=>setOpen(false)}>Close</button></div>
  </aside>;
}
