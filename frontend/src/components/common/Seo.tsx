import { useEffect } from "react";
/** Sets document title / description / canonical per route (SPA-friendly, no extra dependency). */
export function Seo({ title, description, noindex }: { title: string; description?: string; noindex?: boolean }) {
  useEffect(() => {
    document.title = title;
    const set = (sel: string, make: () => HTMLElement, attr: string, val: string) => { let el = document.head.querySelector<HTMLElement>(sel); if (!el) { el = make(); document.head.appendChild(el); } el.setAttribute(attr, val); };
    if (description) set('meta[name="description"]', () => Object.assign(document.createElement("meta"), { name: "description" }), "content", description);
    set('meta[name="robots"]', () => Object.assign(document.createElement("meta"), { name: "robots" }), "content", noindex ? "noindex,nofollow" : "index,follow");
    set('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", location.origin + location.pathname);
  }, [title, description, noindex]);
  return null;
}
