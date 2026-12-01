import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Paged } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { AdminTitle, applyApiErrors, Confirm, Pager } from "./_kit";

interface C { id: string; fullName: string; phone: string; email: string | null; address: string | null; notes: string | null; status: string; _count: { pets: number; appointments: number } }
type F = { fullName: string; phone: string; email: string; address: string; notes: string };

export default function Customers() {
  const { can } = useAuth(); const qc = useQueryClient(); const toast = useToast();
  const [page, setPage] = useState(1); const [q, setQ] = useState(""); const [edit, setEdit] = useState<C | "new" | null>(null);
  const list = useQuery({ queryKey: ["customers", q, page], queryFn: () => api<Paged<C>>("/admin/customers", { query: { q, page } }) });
  const form = useForm<F>();
  const openEdit = (c: C | "new") => { setEdit(c); form.reset(c === "new" ? { fullName: "", phone: "", email: "", address: "", notes: "" } : { fullName: c.fullName, phone: "+" + c.phone, email: c.email ?? "", address: c.address ?? "", notes: c.notes ?? "" }); };
  const save = useMutation({
    mutationFn: (v: F) => edit === "new" ? api("/admin/customers", { method: "POST", body: v }) : api(`/admin/customers/${(edit as C).id}`, { method: "PUT", body: { ...v, status: "ACTIVE" } }),
    onSuccess: () => { toast.ok("Saved"); setEdit(null); void qc.invalidateQueries({ queryKey: ["customers"] }); },
    onError: (e) => { applyApiErrors(e, form.setError); toast.err(errMsg(e)); },
  });
  const del = (id: string) => api(`/admin/customers/${id}`, { method: "DELETE" }).then(() => { toast.ok("Customer archived"); void qc.invalidateQueries({ queryKey: ["customers"] }); }).catch((e) => toast.err(errMsg(e)));
  const w = can("customers:write"); const e = form.formState.errors;
  return (
    <>
      <AdminTitle title="Customers">{w && <Button onClick={() => openEdit("new")}>Add customer</Button>}</AdminTitle>
      <Input className="mb-4 w-72" placeholder="Search name, phone, e-mail…" aria-label="Search customers" value={q} onChange={(x) => { setPage(1); setQ(x.target.value); }} />
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.items.length === 0 ? <Empty title="No customers yet" hint="Customers are created automatically when someone books online." /> : (
        <><TableWrap><Table><thead><tr><Th>Name</Th><Th>Phone</Th><Th>E-mail</Th><Th>Pets</Th><Th>Visits</Th><Th>{""}</Th></tr></thead><tbody>
          {list.data!.items.map((c) => <tr key={c.id}><Td className="font-medium">{c.fullName}</Td><Td>+{c.phone}</Td><Td>{c.email ?? "—"}</Td><Td>{c._count.pets}</Td><Td>{c._count.appointments}</Td><Td className="space-x-2 whitespace-nowrap">{w && <><Button size="sm" variant="outline" onClick={() => openEdit(c)}>Edit</Button><Confirm label="Archive" title="Archive this customer?" text="Their history is kept but they will be hidden from lists." onConfirm={() => del(c.id)} /></>}</Td></tr>)}
        </tbody></Table></TableWrap><Pager page={page} pageSize={20} total={list.data!.total} onPage={setPage} /></>)}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}><DialogContent title={edit === "new" ? "Add customer" : "Edit customer"}>
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-3">
          <Field label="Full name" htmlFor="c-name" error={e.fullName?.message}><Input id="c-name" required {...form.register("fullName")} /></Field>
          <Field label="Phone / WhatsApp" htmlFor="c-phone" error={e.phone?.message} hint="International format preferred, e.g. +92 300 1234567"><Input id="c-phone" required {...form.register("phone")} /></Field>
          <Field label="E-mail" htmlFor="c-email" error={e.email?.message}><Input id="c-email" type="email" {...form.register("email")} /></Field>
          <Field label="Address" htmlFor="c-addr" error={e.address?.message}><Input id="c-addr" {...form.register("address")} /></Field>
          <Field label="Internal notes" htmlFor="c-notes" error={e.notes?.message}><Textarea id="c-notes" {...form.register("notes")} /></Field>
          <Button type="submit" disabled={save.isPending}>Save</Button>
        </form></DialogContent></Dialog>
    </>
  );
}
