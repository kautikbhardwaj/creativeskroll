import "@fontsource/inter/300.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/500-italic.css";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { makeRouter } from "./router";

import { installConversionEvents } from "./lib/conversion-events";
import { createPageviewTracker } from "./lib/admin-analytics";

installConversionEvents();
const router = makeRouter();
const trackPageview = createPageviewTracker();
router.subscribe("onResolved", event => trackPageview(event.toLocation.pathname));
const rootEl = document.getElementById("root")!;
// Load the matched route before replacing the static markup, to avoid a blank
// screen during module loading. The prerendered HTML is also fully crawlable.
router.load().then(() => {
  trackPageview(router.state.location.pathname);
  createRoot(rootEl).render(
    <StrictMode><RouterProvider router={router} /></StrictMode>,
  );
});
