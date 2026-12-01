import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Paged } from "@/lib/types";
import { Badge, STATUS_TONE } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { fmtDateTime } from "@/lib/format";
import { AdminTitle, Confirm, Pager } from "./_kit";

interface Appt { id: string; reference: string; status: string; startsAt: string; customerNotes: string | null; changeRequestType: string | null; changeRequestNote: string | null; customer: { fullName: string; phone?: string }; pet: { name: string; species: string }; service: { name: string }; notes: { id: string; body: string; createdAt: string; author: { fullName: string } | null }[] }
const NEXT: Record<string, string[]> = { PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"], CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"] };

export default function Appointments() {
  const [sp, setSp] = useSearchParams(); const { can } = useAuth(); const qc = useQueryClient(); const toast = useToast();
  const [page, setPage] = useState(1); const [q, setQ] = useState(""); const [open, setOpen] = useState<Appt | null>(null); const [note, setNote] = useState(""); const [when, setWhen] = useState("");
  const status = sp.get("status") ?? "";
  const list = useQuery({ queryKey: ["appts", status, q, page], queryFn: () => api<Paged<Appt>>("/admin/appointments", { query: { status, q, page } }) });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["appts"] }); void qc.invalidateQueries({ queryKey: ["dash"] }); };
  const setStatus = useMutation({ mutationFn: (v: { id: string; status: string }) => api(`/admin/appointments/${v.id}/status`, { method: "PATCH", body: { status: v.status } }), onSuccess: () => { toast.ok("Status updated"); refresh(); setOpen(null); }, onError: (e) => toast.err(errMsg(e)) });
  const resched = useMutation({ mutationFn: (v: { id: string; startsAt: string }) => api(`/admin/appointments/${v.id}/reschedule`, { method: "PATCH", body: { startsAt: v.startsAt } }), onSuccess: () => { toast.ok("Rescheduled"); refresh(); setOpen(null); }, onError: (e) => toast.err(errMsg(e)) });
  const addNote = useMutation({ mutationFn: (v: { id: string; body: string }) => api(`/admin/appointments/${v.id}/notes`, { method: "POST", body: { body: v.body } }), onSuccess: () => { toast.ok("Note added"); setNote(""); refresh(); setOpen(null); }, onError: (e) => toast.err(errMsg(e)) });
  const wa = async (a: Appt, template: string) => { try { const r = await api<{ link: string }>(`/admin/appointments/${a.id}/whatsapp-link`, { query: { template } }); window.open(r.link, "_blank", "noopener,noreferrer"); } catch (e) { toast.err(errMsg(e)); } };
  const w = can("appointments:write");
  return (
    <>
      <AdminTitle title="Appointments" />
      <div className="mb-4 flex flex-wrap gap-3">
        <Select className="w-48" value={status} aria-label="Filter by status" onChange={(e) => { setPage(1); setSp(e.target.value ? { status: e.target.value } : {}); }}><option value="">All statuses</option>{["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"].map((s) => <option key={s}>{s}</option>)}</Select>
        <Input className="w-64" placeholder="Search reference, owner, pet…" aria-label="Search" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.items.length === 0 ? <Empty title="No appointments found" /> : (
        <><TableWrap><Table><thead><tr><Th>When</Th><Th>Ref</Th><Th>Owner</Th><Th>Pet</Th><Th>Service</Th><Th>Status</Th><Th>{""}</Th></tr></thead><tbody>
          {list.data!.items.map((a) => (<tr key={a.id}><Td className="whitespace-nowrap">{fmtDateTime(a.startsAt)}</Td><Td className="font-mono text-xs">{a.reference}</Td><Td>{a.customer.fullName}{a.customer.phone && <div className="text-xs text-muted-foreground">+{a.customer.phone}</div>}</Td><Td>{a.pet.name} <span className="text-xs text-muted-foreground">({a.pet.species.toLowerCase()})</span></Td><Td>{a.service.name}</Td>
            <Td><Badge tone={STATUS_TONE[a.status]}>{a.status}</Badge>{a.changeRequestType && <Badge tone="amber" className="ml-1">{a.changeRequestType} requested</Badge>}</Td><Td><Button size="sm" variant="outline" onClick={() => { setOpen(a); setWhen(""); }}>Manage</Button></Td></tr>))}
        </tbody></Table></TableWrap><Pager page={page} pageSize={20} total={list.data!.total} onPage={setPage} /></>)}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && <DialogContent title={`${open.pet.name} — ${open.service.name}`} description={`${open.reference} · ${fmtDateTime(open.startsAt)}`}>
          <div className="space-y-4 text-sm">
            {open.customerNotes && <p><strong>Customer notes:</strong> {open.customerNotes}</p>}
            {open.changeRequestType && <p className="rounded-md bg-[#f6e7c8] p-2">Customer requested <strong>{open.changeRequestType.toLowerCase()}</strong>. {open.changeRequestNote}</p>}
            {w && NEXT[open.status] && <div className="flex flex-wrap gap-2">{NEXT[open.status].map((s) => s === "CANCELLED" || s === "REJECTED" || s === "NO_SHOW" ? <Confirm key={s} label={s.replace("_", " ")} title={`Mark as ${s.toLowerCase()}?`} text="The customer may be notified." onConfirm={() => setStatus.mutateAsync({ id: open.id, status: s })} /> : <Button key={s} size="sm" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: open.id, status: s })}>{s === "CONFIRMED" ? "Confirm" : "Mark completed"}</Button>)}</div>}
            {w && ["PENDING", "CONFIRMED"].includes(open.status) && <div className="flex gap-2"><Input type="datetime-local" aria-label="New date and time" value={when} onChange={(e) => setWhen(e.target.value)} /><Button size="sm" variant="outline" disabled={!when || resched.isPending} onClick={() => resched.mutate({ id: open.id, startsAt: new Date(when).toISOString() })}>Reschedule</Button></div>}
            {can("whatsapp:manage") && <div className="flex flex-wrap gap-2"><Button size="sm" variant="whatsapp" onClick={() => wa(open, "booking_confirmed")}><MessageCircle />WhatsApp: confirmation</Button><Button size="sm" variant="outline" onClick={() => wa(open, "reminder")}>Reminder</Button></div>}
            <div><p className="mb-1 font-medium text-primary">Internal notes</p><ul className="mb-2 space-y-1">{open.notes.map((n) => <li key={n.id} className="rounded bg-muted p-2 text-xs">{n.body}<div className="text-muted-foreground">{n.author?.fullName} · {fmtDateTime(n.createdAt)}</div></li>)}</ul>
              {w && <div className="flex gap-2"><Textarea className="min-h-16" value={note} onChange={(e) => setNote(e.target.value)} aria-label="New note" /><Button size="sm" disabled={!note.trim() || addNote.isPending} onClick={() => addNote.mutate({ id: open.id, body: note })}>Add</Button></div>}</div>
          </div></DialogContent>}
      </Dialog>
    </>
  );
}
