import { Link } from "react-router-dom";
import { Seo } from "@/components/common/Seo";
import { VetIllustration } from "@/components/common/VetIllustration";
import { Loading } from "@/components/common/States";
import { buttonVariants } from "@/components/ui/button";
import { useSite } from "@/hooks/useSite";
import { PageHeader, Section } from "./_parts";

export default function About() {
  const { data: site } = useSite();
  if (!site) return <Loading />;
  return (
    <>
      <Seo title={`About ${site.clinicName}`} description={`About ${site.clinicName} and ${site.vet.name}, Raiwind Road, Lahore.`} />
      <PageHeader title={`About ${site.clinicName}`} sub={site.tagline} />
      <Section>
        <div className="grid gap-10 md:grid-cols-[18rem_1fr]">
          <div>
            {site.vet.photoUrl && !site.vet.isIllustration ? <img src={site.vet.photoUrl} alt={site.vet.name} className="w-full rounded-[2rem] object-cover" /> : (<><VetIllustration className="w-full rounded-[2rem]" /><p className="mt-2 text-center text-xs text-muted-foreground">Illustration — not a photograph of {site.vet.name}.</p></>)}
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-bold">{site.vet.name}</h2>
            {site.vet.title && <p className="font-medium text-accent">{site.vet.title}</p>}
            <p className="whitespace-pre-line text-muted-foreground">{site.vet.bio ?? "The clinic will add a full profile here soon."}</p>
            {site.aboutText && <p className="whitespace-pre-line text-muted-foreground">{site.aboutText}</p>}
            <p className="text-muted-foreground">We are located at {site.location.address}.</p>
            <div className="flex gap-3 pt-2"><Link to="/booking" className={buttonVariants()}>Book an appointment</Link><Link to="/contact" className={buttonVariants({ variant: "outline" })}>Contact us</Link></div>
          </div>
        </div>
      </Section>
    </>
  );
}
