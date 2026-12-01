import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Clock, Mail, MapPin, Menu, PawPrint, Phone, X } from "lucide-react";
import { useSite } from "@/hooks/useSite";
import { WhatsAppButton } from "@/components/common/WhatsAppButton";
import { buttonVariants } from "@/components/ui/button";
import { hoursSummary } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAV = [["/", "Home"], ["/about", "About"], ["/services", "Services"], ["/blog", "Blog"], ["/reviews", "Reviews"], ["/contact", "Contact"]] as const;

export function PublicLayout() {
  const { data: site } = useSite();
  const [open, setOpen] = useState(false);
  const name = site?.clinicName ?? "Pet Life Care";
  const tel = site?.phone ? `tel:${site.phone.replace(/[^\d+]/g, "")}` : null;
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 text-xs">
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {site?.phone && tel && <a href={tel} className="inline-flex items-center gap-1.5"><Phone className="size-3.5" />{site.phone}</a>}
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" />Raiwind Road, Lahore</span>
          </div>
          {site?.hours && <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" />{hoursSummary(site.hours)[0]}</span>}
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-bold tracking-wide text-primary" aria-label={`${name} home`}>
            {site?.logoUrl ? <img src={site.logoUrl} alt="" className="size-9 rounded-full object-cover" /> : <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"><PawPrint className="size-5" /></span>}
            <span>{name.toUpperCase()}</span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => cn("rounded-full px-3.5 py-2 text-sm font-medium text-primary hover:bg-sage/50", isActive && "bg-sage")}>{label}</NavLink>)}
            <Link to="/booking" className={cn(buttonVariants({ variant: "default" }), "ml-2")}>Book Appointment</Link>
          </nav>
          <button className="rounded-full p-2 text-primary md:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-border bg-background px-4 pb-4 md:hidden">
            {[...NAV, ["/booking", "Book Appointment"] as const].map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)} className="block rounded-md px-3 py-3 text-primary hover:bg-sage/50">{label}</NavLink>)}
          </nav>
        )}
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <footer className="mt-16 bg-primary-deep text-primary-foreground">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
          <div><p className="text-lg font-bold">{name}</p><p className="mt-2 text-sm opacity-80">{site?.tagline}</p></div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold">Visit &amp; contact</p>
            <p className="flex gap-2 opacity-90"><MapPin className="mt-0.5 size-4 shrink-0" />{site?.location.address ?? "Raiwind Road, Lahore"}</p>
            {site?.phone && tel && <a href={tel} className="flex gap-2 opacity-90"><Phone className="size-4" />{site.phone}</a>}
            {site?.email && <a href={`mailto:${site.email}`} className="flex gap-2 opacity-90"><Mail className="size-4" />{site.email}</a>}
          </div>
          <div className="text-sm"><p className="font-semibold">Opening hours</p><ul className="mt-2 space-y-1 opacity-90">{(site ? hoursSummary(site.hours) : []).map((l) => <li key={l}>{l}</li>)}</ul></div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs opacity-70">© {new Date().getFullYear()} {name}. Content on this site is general information and not a substitute for a veterinary examination.</div>
      </footer>
      <WhatsAppButton />
    </div>
  );
}
