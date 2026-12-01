import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Seo } from "@/components/common/Seo";
import { ClinicMap } from "@/components/common/ClinicMap";
import { Loading } from "@/components/common/States";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useSite } from "@/hooks/useSite";
import { api, errMsg } from "@/lib/api";
import { hoursSummary } from "@/lib/format";
import { PageHeader, Section } from "./_parts";

export default function Contact() {
  const { data: site } = useSite();
  const { register, handleSubmit, reset } = useForm<{ name: string; email: string; phone: string; subject: string; message: string; website: string }>();
  const send = useMutation({ mutationFn: (v: Record<string, string>) => api<{ message: string }>("/public/contact", { method: "POST", body: v }), onSuccess: () => reset() });
  if (!site) return <Loading />;
  const tel = site.phone ? `tel:${site.phone.replace(/[^\d+]/g, "")}` : null;
  return (
    <>
      <Seo title="Contact — Pet Life Care, Raiwind Road, Lahore" description="Contact Pet Life Care: address, opening hours, WhatsApp and a message form." />
      <PageHeader title="Contact us" sub="For emergencies please call the clinic rather than sending a message." />
      <Section>
        <div className="grid gap-10 md:grid-cols-2">
          <div className="space-y-5">
            <p className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-primary" />{site.location.address}</p>
            {site.phone && tel ? <a href={tel} className="flex gap-3"><Phone className="size-5 text-primary" />{site.phone}</a> : <p className="flex gap-3 text-muted-foreground"><Phone className="size-5" />Phone number coming soon</p>}
            {site.email && <a href={`mailto:${site.email}`} className="flex gap-3"><Mail className="size-5 text-primary" />{site.email}</a>}
            <div className="flex gap-3"><Clock className="mt-1 size-5 shrink-0 text-primary" /><ul>{hoursSummary(site.hours).map((l) => <li key={l}>{l}</li>)}</ul></div>
            {site.holidays.length > 0 && <p className="text-sm text-muted-foreground">Upcoming closures: {site.holidays.slice(0, 5).map((h) => h.date + (h.reason ? ` (${h.reason})` : "")).join(", ")}</p>}
            {site.whatsapp && <a href={site.whatsapp.link} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "whatsapp" })}><MessageCircle />Chat on WhatsApp</a>}
            <ClinicMap lat={site.location.latitude} lng={site.location.longitude} zoom={site.location.zoom} label={site.clinicName} />
            {!site.location.isVerified && <p className="text-xs text-muted-foreground">Map pin is approximate. Use the address above or call us for directions.</p>}
          </div>
          <form onSubmit={handleSubmit((v) => send.mutate(v))} className="h-fit space-y-4 rounded-lg border border-border bg-white p-5">
            <h2 className="text-lg font-semibold">Send a message</h2>
            {send.isSuccess ? <p role="status" className="text-sm text-primary">{send.data.message}</p> : (<>
              <Field label="Name" htmlFor="name"><Input id="name" required minLength={2} {...register("name")} /></Field>
              <Field label="E-mail" htmlFor="email"><Input id="email" type="email" required {...register("email")} /></Field>
              <Field label="Phone (optional)" htmlFor="phone"><Input id="phone" type="tel" {...register("phone")} /></Field>
              <Field label="Subject (optional)" htmlFor="subject"><Input id="subject" {...register("subject")} /></Field>
              <Field label="Message" htmlFor="message"><Textarea id="message" required minLength={10} {...register("message")} /></Field>
              <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" {...register("website")} />
              {send.error && <p role="alert" className="text-sm text-destructive">{errMsg(send.error)}</p>}
              <Button type="submit" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send message"}</Button></>)}
          </form>
        </div>
      </Section>
    </>
  );
}
