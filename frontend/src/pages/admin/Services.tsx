import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { AdminTitle, applyApiErrors, Confirm } from "./_kit";

interface S { id: string; name: string; description: string; price: string | null; durationMinutes: number; isActive: boolean; isPublished: boolean; sortOrder: number }
type F = { name: string; description: string; price: string; durationMinutes: number; sortOrder: number; isActive: boolean; isPublished: boolean };

export default function Services() {
  const qc = useQueryClient(); const toast = useToast(); const [edit, setEdit] = useState<S | "new" | null>(null);
  const list = useQuery({ queryKey: ["a-services"], queryFn: () => api<S[]>("/admin/services") });
  const form = useForm<F>();
  const open = (s: S | "new") => { setEdit(s); form.reset(s === "new" ? { name: "", description: "", price: "", durationMinutes: 30, sortOrder: 0, isActive: true, isPublished: true } : { name: s.name, description: s.description, price: s.price ?? "", durationMinutes: s.durationMinutes, sortOrder: s.sortOrder, isActive: s.isActive, isPublished: s.isPublished }); };
  const save = useMutation({
    mutationFn: (v: F) => { const body = { ...v, price: v.price === "" ? null : Number(v.price), durationMinutes: Number(v.durationMinutes), sortOrder: Number(v.sortOrder) }; return edit === "new" ? api("/admin/services", { method: "POST", body }) : api(`/admin/services/${(edit as S).id}`, { method: "PUT", body }); },
    onSuccess: () => { toast.ok("Saved"); setEdit(null); void qc.invalidateQueries({ queryKey: ["a-services"] }); }, onError: (e) => { applyApiErrors(e, form.setError); toast.err(errMsg(e)); },
  });
  const e = form.formState.errors;
  return (
    <>
      <AdminTitle title="Services"><Button onClick={() => open("new")}>Add service</Button></AdminTitle>
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.length === 0 ? <Empty title="No services" /> : (
        <TableWrap><Table><thead><tr><Th>Name</Th><Th>Duration</Th><Th>Price (PKR)</Th><Th>Status</Th><Th>{""}</Th></tr></thead><tbody>
          {list.data!.map((s) => <tr key={s.id}><Td className="font-medium">{s.name}</Td><Td>{s.durationMinutes} min</Td><Td>{s.price ?? "—"}</Td><Td><Badge tone={s.isPublished ? "green" : "neutral"}>{s.isPublished ? "Published" : "Hidden"}</Badge> <Badge tone={s.isActive ? "green" : "red"}>{s.isActive ? "Bookable" : "Not bookable"}</Badge></Td><Td className="space-x-2 whitespace-nowrap"><Button size="sm" variant="outline" onClick={() => open(s)}>Edit</Button><Confirm label="Delete" title="Delete this service?" text="It will disappear from the site. Services with upcoming appointments cannot be deleted." onConfirm={() => api(`/admin/services/${s.id}`, { method: "DELETE" }).then(() => { toast.ok("Deleted"); void qc.invalidateQueries({ queryKey: ["a-services"] }); }).catch((x) => toast.err(errMsg(x)))} /></Td></tr>)}
        </tbody></Table></TableWrap>)}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}><DialogContent title={edit === "new" ? "Add service" : "Edit service"}>
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-3">
          <Field label="Name" htmlFor="s-n" error={e.name?.message}><Input id="s-n" required {...form.register("name")} /></Field>
          <Field label="Description (only claims you can stand behind)" htmlFor="s-d" error={e.description?.message}><Textarea id="s-d" required {...form.register("description")} /></Field>
          <div className="grid grid-cols-3 gap-3"><Field label="Minutes" htmlFor="s-m" error={e.durationMinutes?.message}><Input id="s-m" type="number" min={5} max={480} {...form.register("durationMinutes")} /></Field><Field label="Price (optional)" htmlFor="s-p" error={e.price?.message}><Input id="s-p" type="number" min={0} {...form.register("price")} /></Field><Field label="Order" htmlFor="s-o"><Input id="s-o" type="number" min={0} {...form.register("sortOrder")} /></Field></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...form.register("isPublished")} />Show on website</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...form.register("isActive")} />Available for booking</label>
          <Button type="submit" disabled={save.isPending}>Save</Button>
        </form></DialogContent></Dialog>
    </>
  );
}
