import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Paged } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { AdminTitle, applyApiErrors, Confirm, Pager } from "./_kit";

interface P { id: string; name: string; species: string; breed: string | null; gender: string; dateOfBirth: string | null; careNotes?: string | null; customerId: string; customer: { id: string; fullName: string } }
type F = { customerId: string; name: string; species: string; breed: string; gender: string; dateOfBirth: string; careNotes: string };

export default function Pets() {
  const { can } = useAuth(); const qc = useQueryClient(); const toast = useToast();
  const [page, setPage] = useState(1); const [q, setQ] = useState(""); const [edit, setEdit] = useState<P | "new" | null>(null);
  const list = useQuery({ queryKey: ["pets", q, page], queryFn: () => api<Paged<P>>("/admin/pets", { query: { q, page } }) });
  const customers = useQuery({ queryKey: ["customers-all"], enabled: !!edit && can("customers:read"), queryFn: () => api<Paged<{ id: string; fullName: string }>>("/admin/customers", { query: { pageSize: 100 } }) });
  const form = useForm<F>();
  const open = (p: P | "new") => { setEdit(p); form.reset(p === "new" ? { customerId: "", name: "", species: "DOG", breed: "", gender: "UNKNOWN", dateOfBirth: "", careNotes: "" } : { customerId: p.customerId, name: p.name, species: p.species, breed: p.breed ?? "", gender: p.gender, dateOfBirth: p.dateOfBirth?.slice(0, 10) ?? "", careNotes: p.careNotes ?? "" }); };
  const save = useMutation({
    mutationFn: (v: F) => { const body = { ...v, breed: v.breed || null, dateOfBirth: v.dateOfBirth || null, careNotes: v.careNotes || null }; return edit === "new" ? api("/admin/pets", { method: "POST", body }) : api(`/admin/pets/${(edit as P).id}`, { method: "PUT", body }); },
    onSuccess: () => { toast.ok("Saved"); setEdit(null); void qc.invalidateQueries({ queryKey: ["pets"] }); }, onError: (e) => { applyApiErrors(e, form.setError); toast.err(errMsg(e)); },
  });
  const w = can("pets:write"); const e = form.formState.errors;
  return (
    <>
      <AdminTitle title="Pets">{w && can("customers:read") && <Button onClick={() => open("new")}>Add pet</Button>}</AdminTitle>
      <Input className="mb-4 w-72" placeholder="Search by pet name…" aria-label="Search pets" value={q} onChange={(x) => { setPage(1); setQ(x.target.value); }} />
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.items.length === 0 ? <Empty title="No pets yet" /> : (
        <><TableWrap><Table><thead><tr><Th>Name</Th><Th>Species</Th><Th>Breed</Th><Th>Owner</Th><Th>{""}</Th></tr></thead><tbody>
          {list.data!.items.map((p) => <tr key={p.id}><Td className="font-medium">{p.name}</Td><Td>{p.species.toLowerCase()}</Td><Td>{p.breed ?? "—"}</Td><Td>{p.customer.fullName}</Td><Td className="space-x-2 whitespace-nowrap">{w && <><Button size="sm" variant="outline" onClick={() => open(p)}>Edit</Button><Confirm label="Archive" title="Archive this pet?" text="History is kept." onConfirm={() => api(`/admin/pets/${p.id}`, { method: "DELETE" }).then(() => { toast.ok("Archived"); void qc.invalidateQueries({ queryKey: ["pets"] }); }).catch((x) => toast.err(errMsg(x)))} /></>}</Td></tr>)}
        </tbody></Table></TableWrap><Pager page={page} pageSize={20} total={list.data!.total} onPage={setPage} /></>)}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}><DialogContent title={edit === "new" ? "Add pet" : "Edit pet"}>
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-3">
          <Field label="Owner" htmlFor="p-owner" error={e.customerId?.message}><Select id="p-owner" required {...form.register("customerId")}><option value="">Select owner…</option>{customers.data?.items.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}</Select></Field>
          <Field label="Name" htmlFor="p-name" error={e.name?.message}><Input id="p-name" required {...form.register("name")} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Species" htmlFor="p-sp"><Select id="p-sp" {...form.register("species")}>{["DOG", "CAT", "BIRD", "RABBIT", "OTHER"].map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}</Select></Field><Field label="Sex" htmlFor="p-g"><Select id="p-g" {...form.register("gender")}>{["MALE", "FEMALE", "UNKNOWN"].map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}</Select></Field></div>
          <Field label="Breed" htmlFor="p-b"><Input id="p-b" {...form.register("breed")} /></Field>
          <Field label="Date of birth" htmlFor="p-d" error={e.dateOfBirth?.message}><Input id="p-d" type="date" {...form.register("dateOfBirth")} /></Field>
          {can("pets:notes") && <Field label="Care notes (clinical, private)" htmlFor="p-n"><Textarea id="p-n" {...form.register("careNotes")} /></Field>}
          <Button type="submit" disabled={save.isPending}>Save</Button>
        </form></DialogContent></Dialog>
    </>
  );
}
