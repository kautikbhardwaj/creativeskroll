// The browser replaces the prerendered shell with createRoot after loading the
// route. Until then, native fields would otherwise accept input that React
// cannot preserve (including a selected File). Disable *only* form controls
// in generated HTML; keep real anchors, headings and crawlable content intact.
const openingControl = /<(button|input|select|textarea)(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
export function gatePrerenderedControls(markup) {
  let hasFields = false;
  const gated = markup.replace(openingControl, (tag, name) => {
    if (name.toLowerCase() !== 'button') hasFields = true;
    // Strip quoted attribute values before checking for a real disabled
    // attribute, not e.g. a user's placeholder or aria-label containing it.
    const structural = tag.replace(/"[^"]*"|'[^']*'/g, '""');
    if (/\sdisabled(?=[\s=/>])/i.test(structural)) return tag;
    return tag.replace(/^<[^\s/>]+/, '$& disabled=""');
  });
  // Only pages with form fields need this short prerendered status. It
  // disappears automatically when the interactive React tree replaces HTML.
  const notice = '<p data-prerender-controls data-nosnippet role="status" class="mt-3 text-sm text-muted-foreground">Interactive controls become available when JavaScript finishes loading. If they stay unavailable, check that JavaScript is enabled.</p>';
  return hasFields ? gated.replace(/<\/h1>/i, '</h1>' + notice) : gated;
}
