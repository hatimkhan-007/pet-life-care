import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { Seo } from "@/components/common/Seo";
import { Badge, STATUS_TONE } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { api, errMsg } from "@/lib/api";
import type { BookingSummary } from "@/lib/types";
import { PageHeader, Section } from "./_parts";

export default function ManageBooking() {
  const lookup = useForm<{ reference: string; phone: string }>();
  const change = useForm<{ note: string }>();
  const [creds, setCreds] = useState<{ reference: string; phone: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const find = useMutation({ mutationFn: (v: { reference: string; phone: string }) => api<BookingSummary>("/public/bookings/lookup", { method: "POST", body: v }), onSuccess: (_d, v) => { setCreds(v); setMsg(null); } });
  const req = useMutation({
    mutationFn: (v: { type: "CANCEL"; note: string }) => api<BookingSummary & { message: string }>("/public/bookings/change-request", { method: "POST", body: { ...creds, ...v } }),
    onSuccess: (d) => { setMsg(d.message); find.mutate(creds!); },
  });
  const b = find.data;
  return (
    <>
      <Seo title="Manage your booking — Pet Life Care" noindex />
      <PageHeader title="Manage your booking" sub="Enter your booking reference and the phone number you used when booking." />
      <Section>
        <div className="mx-auto max-w-lg space-y-6">
          <form onSubmit={lookup.handleSubmit((v) => find.mutate({ reference: v.reference.trim().toUpperCase(), phone: v.phone }))} className="grid gap-4 rounded-lg border border-border bg-white p-5">
            <Field label="Booking reference" htmlFor="reference"><Input id="reference" placeholder="PLC-XXXXXX" required {...lookup.register("reference")} /></Field>
            <Field label="Phone number" htmlFor="phone"><Input id="phone" type="tel" required {...lookup.register("phone")} /></Field>
            {find.error && <p role="alert" className="text-sm text-destructive">{errMsg(find.error)}</p>}
            <Button type="submit" disabled={find.isPending}>{find.isPending ? "Looking up…" : "Find my booking"}</Button>
          </form>
          {b && (
            <div className="space-y-3 rounded-lg border border-border bg-white p-5" aria-live="polite">
              <div className="flex items-center justify-between"><p className="font-mono font-bold">{b.reference}</p><Badge tone={STATUS_TONE[b.status]}>{b.status.replace("_", " ")}</Badge></div>
              <p>{b.service} for <strong>{b.petName}</strong></p><p>{b.display.date} at {b.display.time}</p>
              {b.changeRequested && <p className="text-sm text-muted-foreground">A {b.changeRequested.toLowerCase()} request is waiting for the clinic.</p>}
              {msg && <p role="status" className="text-sm text-primary">{msg}</p>}
              {["PENDING", "CONFIRMED"].includes(b.status) && !b.changeRequested && (
                <form onSubmit={change.handleSubmit((v) => req.mutate({ type: "CANCEL", note: v.note }))} className="grid gap-3 border-t border-border pt-4">
                  <Field label="Reason (optional)" htmlFor="note"><Textarea id="note" {...change.register("note")} /></Field>
                  {req.error && <p role="alert" className="text-sm text-destructive">{errMsg(req.error)}</p>}
                  <Button variant="outline" type="submit" disabled={req.isPending}>Request cancellation</Button>
                  <p className="text-xs text-muted-foreground">To change the time, please cancel and book a new slot, or contact the clinic.</p>
                </form>
              )}
            </div>
          )}
        </div>
      </Section>
    </>
  );
}
