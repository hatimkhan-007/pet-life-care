import { Link } from "react-router-dom";
import { CalendarCheck, Clock, Home as HomeIcon, MessageCircle, MapPin } from "lucide-react";
import { Seo } from "@/components/common/Seo";
import { BackgroundAnimation } from "@/components/common/BackgroundAnimation";
import { VetIllustration } from "@/components/common/VetIllustration";
import { ClinicMap } from "@/components/common/ClinicMap";
import { Loading } from "@/components/common/States";
import { buttonVariants } from "@/components/ui/button";
import { useSite } from "@/hooks/useSite";
import { hoursSummary } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Section, ServiceCard, useServices } from "./_parts";

export default function Home() {
  const { data: site } = useSite();
  const { data: services } = useServices();
  if (!site) return <Loading />;
  const hours = hoursSummary(site.hours);
  return (
    <>
      <Seo title={`${site.clinicName} — Veterinary Clinic on Raiwind Road, Lahore`} description={`${site.clinicName} offers veterinary care in Lahore with ${site.vet.name}. Book your pet's appointment online.`} />
      <section className="relative overflow-hidden bg-gradient-to-b from-cream to-background">
        <BackgroundAnimation />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-accent">Veterinary clinic · Lahore</p>
            <h1 className="text-4xl font-bold md:text-6xl">{site.heroHeading}</h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">{site.heroSubtext}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/booking" className={buttonVariants({ size: "lg" })}>Book an appointment</Link>
              {site.whatsapp && <a href={site.whatsapp.link} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "whatsapp", size: "lg" })}><MessageCircle />Chat on WhatsApp</a>}
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-primary">
              <li className="flex items-center gap-2"><CalendarCheck className="size-4" />Online booking</li>
              <li className="flex items-center gap-2"><Clock className="size-4" />{hours[0]}</li>
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <img src="/images/hero-dog-cat.jpg" alt="A dog and a cat together" className="aspect-[4/5] w-full rounded-[2rem] object-cover shadow-xl" fetchPriority="high" />
          </div>
        </div>
      </section>

      <Section kicker="Our services" title="Care for every stage of your pet's life">
        {!services ? <Loading /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.slice(0, 6).map((s) => <ServiceCard key={s.id} s={s} />)}</div>}
        <div className="mt-8"><Link to="/services" className={buttonVariants({ variant: "outline" })}>See all services</Link></div>
      </Section>

      <Section kicker="How it works" title="Booking takes a minute" className="bg-sage/30 max-w-none">
        <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
          {[["1. Choose a service", "Pick what your pet needs and a day that suits you."], ["2. Pick a time", "Only genuinely free time slots are shown, so there are no double bookings."], ["3. We confirm", "The clinic reviews your request and confirms it. Keep your booking reference to manage it later."]].map(([t, d]) => (
            <div key={t} className="rounded-lg bg-white p-6 shadow-sm"><h3 className="text-lg font-semibold">{t}</h3><p className="mt-2 text-sm text-muted-foreground">{d}</p></div>
          ))}
        </div>
      </Section>

      <Section kicker="Meet your vet" title={site.vet.name}>
        <div className="grid items-center gap-8 md:grid-cols-[18rem_1fr]">
          <div>
            {site.vet.photoUrl && !site.vet.isIllustration ? <img src={site.vet.photoUrl} alt={site.vet.name} className="w-full rounded-[2rem] object-cover" /> : (<><VetIllustration className="w-full rounded-[2rem]" /><p className="mt-2 text-center text-xs text-muted-foreground">Illustration</p></>)}
          </div>
          <div className="space-y-3">
            {site.vet.title && <p className="font-medium text-accent">{site.vet.title}</p>}
            <p className="text-muted-foreground">{site.vet.bio ?? `${site.vet.name} leads the clinical care at ${site.clinicName}.`}</p>
            <Link to="/about" className={buttonVariants({ variant: "outline" })}>About the clinic</Link>
          </div>
        </div>
      </Section>

      <Section kicker="Find us" title="Visit the clinic">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <p className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-primary" />{site.location.address}</p>
            <div className="flex gap-3"><Clock className="mt-1 size-5 shrink-0 text-primary" /><ul>{hours.map((l) => <li key={l}>{l}</li>)}</ul></div>
            <p className="flex gap-3 text-sm text-muted-foreground"><HomeIcon className="mt-0.5 size-4 shrink-0" />Ask about home visits when you book.</p>
            <a className={cn(buttonVariants({ variant: "outline" }))} target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${site.location.latitude}&mlon=${site.location.longitude}#map=16/${site.location.latitude}/${site.location.longitude}`}>Open in OpenStreetMap</a>
          </div>
          <div>
            <ClinicMap lat={site.location.latitude} lng={site.location.longitude} zoom={site.location.zoom} label={site.clinicName} />
            {!site.location.isVerified && <p className="mt-2 text-xs text-muted-foreground">Map pin is approximate. Please use the written address, or call us to confirm directions.</p>}
          </div>
        </div>
      </Section>
    </>
  );
}
