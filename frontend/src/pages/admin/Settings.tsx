import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { DAYS } from "@/lib/format";
import { VetIllustration } from "@/components/common/VetIllustration";
import { AdminTitle, Confirm } from "./_kit";

interface Settings { clinicName: string; tagline: string; email: string | null; phone: string | null; whatsappNumber: string | null; vetName: string; vetTitle: string | null; vetBio: string | null; vetPhotoAssetId: string | null; vetPhotoIsIllustration: boolean; heroHeading: string; heroSubtext: string; aboutText: string | null; timezone: string; currency: string; slotIntervalMinutes: number; autoConfirm: boolean; dailyBookingLimit: number | null; minNoticeMinutes: number; maxAdvanceDays: number; social: Record<string, string> }
interface Hour { dayOfWeek: number; opensAt: string; closesAt: string; isClosed: boolean; breakStart: string | null; breakEnd: string | null }
interface Payload { settings: Settings; hours: Hour[]; holidays: { id: string; date: string; reason: string | null }[]; templates: { key: string; title: string; body: string; isActive: boolean }[]; integrations: { whatsappApi: boolean; email: boolean } }

const nz = (v: string) => (v.trim() === "" ? null : v.trim());

export default function SettingsPage() {
  const qc = useQueryClient(); const toast = useToast();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["a-settings"], queryFn: () => api<Payload>("/admin/settings") });
  const [s, setS] = useState<Settings | null>(null); const [hours, setHours] = useState<Hour[]>([]); const [tpl, setTpl] = useState<Payload["templates"]>([]);
  const [hol, setHol] = useState({ date: "", reason: "" }); const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => { if (data) { setS(data.settings); setHours(data.hours.length ? data.hours : Array.from({ length: 7 }, (_, d) => ({ dayOfWeek: d, opensAt: "14:00", closesAt: "22:00", isClosed: false, breakStart: null, breakEnd: null }))); setTpl(data.templates); } }, [data]);
  const done = (m: string) => { toast.ok(m); void qc.invalidateQueries({ queryKey: ["a-settings"] }); void qc.invalidateQueries({ queryKey: ["site"] }); };
  const fail = (e: unknown) => toast.err(e instanceof ApiError && e.details?.length ? `${e.details[0].field}: ${e.details[0].message}` : errMsg(e));

  const saveSettings = useMutation({ mutationFn: (v: Settings) => api("/admin/settings", { method: "PUT", body: { clinicName: v.clinicName, tagline: v.tagline, email: v.email || null, phone: v.phone || null, whatsappNumber: v.whatsappNumber || null, vetName: v.vetName, vetTitle: nz(v.vetTitle ?? ""), vetBio: nz(v.vetBio ?? ""), vetPhotoAssetId: v.vetPhotoAssetId, vetPhotoIsIllustration: v.vetPhotoIsIllustration, heroHeading: v.heroHeading, heroSubtext: v.heroSubtext, aboutText: nz(v.aboutText ?? ""), timezone: v.timezone, currency: v.currency, slotIntervalMinutes: Number(v.slotIntervalMinutes), autoConfirm: v.autoConfirm, dailyBookingLimit: v.dailyBookingLimit ? Number(v.dailyBookingLimit) : null, minNoticeMinutes: Number(v.minNoticeMinutes), maxAdvanceDays: Number(v.maxAdvanceDays), social: v.social } }), onSuccess: () => done("Settings saved"), onError: fail });
  const saveHours = useMutation({ mutationFn: () => api("/admin/settings/hours", { method: "PUT", body: hours.map((h) => ({ ...h, breakStart: h.breakStart || null, breakEnd: h.breakEnd || null })) }), onSuccess: () => done("Opening hours saved"), onError: fail });
  const addHol = useMutation({ mutationFn: () => api("/admin/settings/holidays", { method: "POST", body: { date: hol.date, reason: hol.reason || null } }), onSuccess: () => { setHol({ date: "", reason: "" }); done("Holiday added"); }, onError: fail });
  const saveTpl = useMutation({ mutationFn: (t: Payload["templates"][number]) => api(`/admin/settings/whatsapp-templates/${t.key}`, { method: "PUT", body: { title: t.title, body: t.body, isActive: t.isActive } }), onSuccess: () => done("Template saved"), onError: fail });
  const upload = useMutation({ mutationFn: (f: File) => { const fd = new FormData(); fd.append("file", f); fd.append("altText", "Veterinarian photo"); return api<{ id: string; url: string }>("/admin/media", { method: "POST", form: fd }); }, onSuccess: (m) => { setS((x) => x && { ...x, vetPhotoAssetId: m.id, vetPhotoIsIllustration: false }); setPhoto(m.url); toast.ok("Uploaded. Press “Save settings” to publish it."); }, onError: fail });

  if (isLoading) return <Loading />; if (error || !s) return <ErrorState message="Could not load settings." onRetry={() => refetch()} />;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });
  const setH = (d: number, patch: Partial<Hour>) => setHours(hours.map((h) => (h.dayOfWeek === d ? { ...h, ...patch } : h)));
  return (
    <>
      <AdminTitle title="Settings"><Button disabled={saveSettings.isPending} onClick={() => saveSettings.mutate(s)}>Save settings</Button></AdminTitle>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>Clinic details</CardTitle></CardHeader><CardContent className="grid gap-3">
          <Field label="Clinic name" htmlFor="s1"><Input id="s1" value={s.clinicName} onChange={(e) => set("clinicName", e.target.value)} /></Field>
          <Field label="Tagline" htmlFor="s2"><Input id="s2" value={s.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
          <Field label="Public e-mail" htmlFor="s3"><Input id="s3" type="email" value={s.email ?? ""} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Phone (shown on the site)" htmlFor="s4" hint="Leave empty until the real number is confirmed. The site shows nothing rather than a placeholder."><Input id="s4" value={s.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="WhatsApp number" htmlFor="s5" hint="Any format; saved as international digits. Enables the WhatsApp buttons (Click-to-Chat, no API needed)."><Input id="s5" value={s.whatsappNumber ?? ""} onChange={(e) => set("whatsappNumber", e.target.value)} /></Field>
          <p className="text-xs text-muted-foreground">WhatsApp Business API (automatic sending): <strong>{data!.integrations.whatsappApi ? "configured" : "not configured"}</strong> · E-mail sending: <strong>{data!.integrations.email ? "configured" : "not configured"}</strong> (set in server environment variables)</p>
          <div className="grid grid-cols-2 gap-3">{(["facebook", "instagram"] as const).map((k) => <Field key={k} label={k[0].toUpperCase() + k.slice(1) + " URL"} htmlFor={`so-${k}`}><Input id={`so-${k}`} type="url" value={s.social?.[k] ?? ""} onChange={(e) => set("social", { ...s.social, [k]: e.target.value })} /></Field>)}</div>
        </CardContent></Card>

        <Card><CardHeader><CardTitle>Veterinarian profile</CardTitle></CardHeader><CardContent className="grid gap-3">
          <Field label="Name" htmlFor="v1"><Input id="v1" value={s.vetName} onChange={(e) => set("vetName", e.target.value)} /></Field>
          <Field label="Qualifications / title" htmlFor="v2" hint="Only add what Dr. Umair Khan can document. Left empty, nothing is shown."><Input id="v2" value={s.vetTitle ?? ""} onChange={(e) => set("vetTitle", e.target.value)} /></Field>
          <Field label="Biography" htmlFor="v3"><Textarea id="v3" value={s.vetBio ?? ""} onChange={(e) => set("vetBio", e.target.value)} /></Field>
          <div className="flex items-center gap-4"><div className="w-24 overflow-hidden rounded-lg">{photo && !s.vetPhotoIsIllustration ? <img src={photo} alt="New photo preview" className="w-full" /> : <VetIllustration />}</div>
            <div className="text-sm"><label className="block font-medium text-primary" htmlFor="vphoto">Upload real photo (JPG, PNG, WebP)</label><input id="vphoto" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])} />
              {!s.vetPhotoIsIllustration && <button type="button" className="mt-1 block text-xs underline" onClick={() => setS({ ...s, vetPhotoIsIllustration: true })}>Use the illustration again</button>}
              <p className="mt-1 text-xs text-muted-foreground">Until a photo is uploaded, a clearly-labelled illustration is shown.</p></div></div>
        </CardContent></Card>

        <Card><CardHeader><CardTitle>Homepage text</CardTitle></CardHeader><CardContent className="grid gap-3">
          <Field label="Hero heading" htmlFor="h1"><Input id="h1" value={s.heroHeading} onChange={(e) => set("heroHeading", e.target.value)} /></Field>
          <Field label="Hero sub-text" htmlFor="h2"><Textarea id="h2" value={s.heroSubtext} onChange={(e) => set("heroSubtext", e.target.value)} /></Field>
          <Field label="About page text" htmlFor="h3"><Textarea id="h3" className="min-h-32" value={s.aboutText ?? ""} onChange={(e) => set("aboutText", e.target.value)} /></Field>
        </CardContent></Card>

        <Card><CardHeader><CardTitle>Booking rules</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">
          <Field label="Time zone" htmlFor="b1"><Input id="b1" value={s.timezone} onChange={(e) => set("timezone", e.target.value)} /></Field>
          <Field label="Currency" htmlFor="b2"><Input id="b2" maxLength={3} value={s.currency} onChange={(e) => set("currency", e.target.value.toUpperCase())} /></Field>
          <Field label="Slot interval" htmlFor="b3"><Select id="b3" value={s.slotIntervalMinutes} onChange={(e) => set("slotIntervalMinutes", Number(e.target.value))}>{[10, 15, 20, 30, 45, 60].map((n) => <option key={n} value={n}>{n} min</option>)}</Select></Field>
          <Field label="Daily booking limit" htmlFor="b4" hint="Empty = unlimited"><Input id="b4" type="number" min={1} value={s.dailyBookingLimit ?? ""} onChange={(e) => set("dailyBookingLimit", e.target.value ? Number(e.target.value) : null)} /></Field>
          <Field label="Minimum notice (minutes)" htmlFor="b5"><Input id="b5" type="number" min={0} value={s.minNoticeMinutes} onChange={(e) => set("minNoticeMinutes", Number(e.target.value))} /></Field>
          <Field label="Book up to (days ahead)" htmlFor="b6"><Input id="b6" type="number" min={1} max={365} value={s.maxAdvanceDays} onChange={(e) => set("maxAdvanceDays", Number(e.target.value))} /></Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={s.autoConfirm} onChange={(e) => set("autoConfirm", e.target.checked)} />Confirm bookings automatically (otherwise staff approve each one)</label>
        </CardContent></Card>

        <Card className="xl:col-span-2"><CardHeader><CardTitle>Opening hours</CardTitle></CardHeader><CardContent>
          <div className="space-y-2">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const h = hours.find((x) => x.dayOfWeek === d); if (!h) return null; return (
            <div key={d} className="grid items-center gap-2 sm:grid-cols-[7rem_auto_1fr_1fr_1fr_1fr]"><span className="font-medium">{DAYS[d]}</span>
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={h.isClosed} onChange={(e) => setH(d, { isClosed: e.target.checked })} />Closed</label>
              <Input type="time" aria-label={`${DAYS[d]} opens`} disabled={h.isClosed} value={h.opensAt} onChange={(e) => setH(d, { opensAt: e.target.value })} /><Input type="time" aria-label={`${DAYS[d]} closes`} disabled={h.isClosed} value={h.closesAt} onChange={(e) => setH(d, { closesAt: e.target.value })} />
              <Input type="time" aria-label={`${DAYS[d]} break starts`} disabled={h.isClosed} value={h.breakStart ?? ""} onChange={(e) => setH(d, { breakStart: e.target.value || null })} /><Input type="time" aria-label={`${DAYS[d]} break ends`} disabled={h.isClosed} value={h.breakEnd ?? ""} onChange={(e) => setH(d, { breakEnd: e.target.value || null })} /></div>); })}</div>
          <p className="mt-2 text-xs text-muted-foreground">Columns: opens · closes · optional break start · break end</p>
          <Button className="mt-3" disabled={saveHours.isPending} onClick={() => saveHours.mutate()}>Save opening hours</Button>
          <h3 className="mb-2 mt-6 text-sm font-semibold">Holidays / closed dates</h3>
          <div className="mb-3 flex flex-wrap gap-2"><Input type="date" aria-label="Holiday date" className="w-44" value={hol.date} onChange={(e) => setHol({ ...hol, date: e.target.value })} /><Input aria-label="Reason" placeholder="Reason (optional)" className="w-60" value={hol.reason} onChange={(e) => setHol({ ...hol, reason: e.target.value })} /><Button variant="outline" disabled={!hol.date || addHol.isPending} onClick={() => addHol.mutate()}>Add</Button></div>
          <ul className="flex flex-wrap gap-2">{data!.holidays.map((h) => <li key={h.id} className="flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-sm">{h.date}{h.reason && ` · ${h.reason}`}<Confirm label="×" title="Remove this holiday?" text={h.date} variant="outline" onConfirm={() => api(`/admin/settings/holidays/${h.id}`, { method: "DELETE" }).then(() => done("Removed"))} /></li>)}</ul>
        </CardContent></Card>

        <Card className="xl:col-span-2"><CardHeader><CardTitle>WhatsApp message templates</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2">
          <p className="text-xs text-muted-foreground md:col-span-2">Placeholders: {"{{customerName}} {{petName}} {{service}} {{date}} {{time}} {{reference}} {{clinicName}}"}. Staff send these through Click-to-Chat from the Appointments page.</p>
          {tpl.map((t, i) => <div key={t.key} className="space-y-2 rounded-md border border-border p-3"><p className="font-medium">{t.title} <span className="font-mono text-xs text-muted-foreground">({t.key})</span></p><Textarea aria-label={`${t.title} text`} value={t.body} onChange={(e) => setTpl(tpl.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} /><Button size="sm" variant="outline" onClick={() => saveTpl.mutate(t)}>Save template</Button></div>)}
        </CardContent></Card>
      </div>
    </>
  );
}
