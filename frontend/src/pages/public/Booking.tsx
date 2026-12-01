import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { Seo } from "@/components/common/Seo";
import { ErrorState, Loading } from "@/components/common/States";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { api, ApiError, errMsg } from "@/lib/api";
import { fmtTimeOnly, todayLocal } from "@/lib/format";
import type { BookingSummary, Slot } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PageHeader, Section, useServices } from "./_parts";
import { useSite } from "@/hooks/useSite";

const schema = z.object({
  serviceId: z.string().uuid("Choose a service"),
  date: z.string().min(1, "Choose a date"),
  startsAt: z.string().min(1, "Choose a time"),
  fullName: z.string().trim().min(2, "Enter your name").max(100),
  phone: z.string().trim().min(8, "Enter a valid phone number").regex(/^[+\d][\d\s\-().]*$/, "Digits only, e.g. 0300 1234567"),
  email: z.string().trim().email("Enter a valid e-mail").or(z.literal("")),
  petName: z.string().trim().min(1, "Enter your pet's name").max(60),
  species: z.enum(["DOG", "CAT", "BIRD", "RABBIT", "OTHER"]),
  breed: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1000).optional(),
  website: z.string().max(0).optional(), // honeypot
});
type FormData = z.infer<typeof schema>;

export default function Booking() {
  const [params] = useSearchParams();
  const { data: site } = useSite();
  const tz = site?.timezone ?? "Asia/Karachi";
  const services = useServices();
  const [done, setDone] = useState<BookingSummary | null>(null);
  const { register, handleSubmit, watch, setValue, setError, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema), defaultValues: { serviceId: params.get("service") ?? "", date: "", startsAt: "", species: "DOG", email: "" },
  });
  const serviceId = watch("serviceId"), date = watch("date"), startsAt = watch("startsAt");

  const slots = useQuery({
    queryKey: ["slots", serviceId, date], enabled: !!serviceId && !!date,
    queryFn: () => api<{ slots: Slot[] }>("/public/slots", { query: { serviceId, date } }),
  });
  useEffect(() => { setValue("startsAt", ""); }, [serviceId, date, setValue]);

  const submit = useMutation({
    mutationFn: (d: FormData) => api<BookingSummary>("/public/bookings", { method: "POST", body: {
      customer: { fullName: d.fullName, phone: d.phone, email: d.email || undefined }, pet: { name: d.petName, species: d.species, breed: d.breed || undefined },
      serviceId: d.serviceId, startsAt: d.startsAt, notes: d.notes || undefined, website: d.website } }),
    onSuccess: setDone,
    onError: (e) => {
      if (e instanceof ApiError && e.code === "SLOT_TAKEN") { setError("startsAt", { message: e.message }); void slots.refetch(); setValue("startsAt", ""); }
      else if (e instanceof ApiError && e.details) e.details.forEach((x) => setError(x.field.replace(/^customer\.|^pet\./, "") as keyof FormData, { message: x.message }));
    },
  });
  const selected = useMemo(() => services.data?.find((s) => s.id === serviceId), [services.data, serviceId]);

  if (done) {
    return (
      <Section><div className="mx-auto max-w-lg rounded-lg border border-border bg-white p-8 text-center shadow-sm">
        <Seo title="Booking received — Pet Life Care" noindex />
        <CheckCircle2 className="mx-auto size-12 text-primary" />
        <h1 className="mt-4 text-2xl font-bold">{done.status === "CONFIRMED" ? "Your booking is confirmed" : "Request received"}</h1>
        <p className="mt-2 text-muted-foreground">{done.service} for {done.petName} on <strong>{done.display.date}</strong> at <strong>{done.display.time}</strong>.</p>
        <p className="mt-4 text-sm">Your reference number</p>
        <p className="mt-1 select-all rounded-md bg-sage px-4 py-3 font-mono text-2xl font-bold tracking-widest text-primary-deep">{done.reference}</p>
        <p className="mt-3 text-sm text-muted-foreground">Save this number. {done.status === "PENDING" ? "The clinic will confirm your appointment shortly. " : ""}You can change or cancel using this reference and your phone number.</p>
        <div className="mt-6 flex justify-center gap-3"><Link to="/booking/manage" className={buttonVariants({ variant: "outline" })}>Manage booking</Link><Link to="/" className={buttonVariants()}>Home</Link></div>
      </div></Section>
    );
  }

  return (
    <>
      <Seo title="Book an appointment — Pet Life Care" description="Book a veterinary appointment online at Pet Life Care, Raiwind Road, Lahore." />
      <PageHeader title="Book an appointment" sub="Choose a service and a free time slot. Emergencies: please call the clinic directly." />
      <Section>
        {services.isLoading ? <Loading /> : services.error ? <ErrorState message="We couldn't load services." onRetry={() => services.refetch()} /> : (
          <form onSubmit={handleSubmit((d) => submit.mutate(d))} noValidate className="mx-auto grid max-w-3xl gap-6">
            <fieldset className="grid gap-4 rounded-lg border border-border bg-white p-5 sm:grid-cols-2">
              <legend className="px-2 text-sm font-semibold text-primary">1 · Service &amp; time</legend>
              <Field label="Service" htmlFor="serviceId" error={errors.serviceId?.message} className="sm:col-span-2">
                <Select id="serviceId" {...register("serviceId")}><option value="">Select a service…</option>{services.data!.filter((s) => s.bookable).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.durationMinutes} min)</option>)}</Select>
              </Field>
              <Field label="Date" htmlFor="date" error={errors.date?.message}><Input id="date" type="date" min={todayLocal(tz)} {...register("date")} /></Field>
              <div className="sm:col-span-2" aria-live="polite">
                <p className="mb-1.5 text-sm font-medium text-primary">Available times</p>
                {!serviceId || !date ? <p className="text-sm text-muted-foreground">Choose a service and date to see free times.</p>
                  : slots.isLoading ? <p className="text-sm text-muted-foreground">Checking availability…</p>
                  : slots.error ? <p role="alert" className="text-sm text-destructive">{errMsg(slots.error)}</p>
                  : slots.data!.slots.length === 0 ? <p className="text-sm text-muted-foreground">No free times on this date. Please try another day.</p>
                  : <div role="radiogroup" aria-label="Available times" className="flex flex-wrap gap-2">{slots.data!.slots.map((s) => (
                      <button key={s.startsAt} type="button" role="radio" aria-checked={startsAt === s.startsAt} onClick={() => setValue("startsAt", s.startsAt, { shouldValidate: true })}
                        className={cn("rounded-full border px-4 py-1.5 text-sm", startsAt === s.startsAt ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white hover:bg-sage/50")}>{fmtTimeOnly(s.startsAt, tz)}</button>))}</div>}
                {errors.startsAt && <p role="alert" className="mt-1 text-xs text-destructive">{errors.startsAt.message}</p>}
              </div>
              {selected?.price != null && <p className="text-sm text-muted-foreground sm:col-span-2">Listed price: {new Intl.NumberFormat("en-PK", { style: "currency", currency: selected.currency, maximumFractionDigits: 0 }).format(selected.price)}</p>}
            </fieldset>

            <fieldset className="grid gap-4 rounded-lg border border-border bg-white p-5 sm:grid-cols-2">
              <legend className="px-2 text-sm font-semibold text-primary">2 · Your details</legend>
              <Field label="Your full name" htmlFor="fullName" error={errors.fullName?.message}><Input id="fullName" autoComplete="name" {...register("fullName")} /></Field>
              <Field label="Phone / WhatsApp" htmlFor="phone" error={errors.phone?.message} hint="e.g. 0300 1234567"><Input id="phone" type="tel" autoComplete="tel" {...register("phone")} /></Field>
              <Field label="E-mail (optional)" htmlFor="email" error={errors.email?.message} className="sm:col-span-2"><Input id="email" type="email" autoComplete="email" {...register("email")} /></Field>
            </fieldset>

            <fieldset className="grid gap-4 rounded-lg border border-border bg-white p-5 sm:grid-cols-2">
              <legend className="px-2 text-sm font-semibold text-primary">3 · Your pet</legend>
              <Field label="Pet name" htmlFor="petName" error={errors.petName?.message}><Input id="petName" {...register("petName")} /></Field>
              <Field label="Species" htmlFor="species" error={errors.species?.message}><Select id="species" {...register("species")}><option value="DOG">Dog</option><option value="CAT">Cat</option><option value="BIRD">Bird</option><option value="RABBIT">Rabbit</option><option value="OTHER">Other</option></Select></Field>
              <Field label="Breed (optional)" htmlFor="breed" error={errors.breed?.message}><Input id="breed" {...register("breed")} /></Field>
              <Field label="Anything we should know? (optional)" htmlFor="notes" error={errors.notes?.message} className="sm:col-span-2"><Textarea id="notes" {...register("notes")} /></Field>
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register("website")} />
            </fieldset>

            {submit.error && !(submit.error instanceof ApiError && (submit.error.code === "SLOT_TAKEN" || submit.error.details)) && <p role="alert" className="rounded-md bg-[#f4d9d4] p-3 text-sm text-destructive">{errMsg(submit.error)}</p>}
            <Button type="submit" size="lg" disabled={submit.isPending} className="justify-self-start">{submit.isPending ? "Sending…" : "Request appointment"}</Button>
            <p className="text-xs text-muted-foreground">Your details are used only to manage your appointment and are never shown publicly.</p>
          </form>
        )}
      </Section>
    </>
  );
}
