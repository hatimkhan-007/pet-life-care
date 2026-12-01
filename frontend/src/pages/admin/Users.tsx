import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { fmtDateTime } from "@/lib/format";
import { AdminTitle, applyApiErrors } from "./_kit";

interface U { id: string; email: string; fullName: string; isActive: boolean; roles: string[]; lastLoginAt: string | null }
const ROLES = ["SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "VETERINARIAN"];
export default function Users() {
  const { user } = useAuth(); const qc = useQueryClient(); const toast = useToast(); const [dlg, setDlg] = useState(false);
  const list = useQuery({ queryKey: ["a-users"], queryFn: () => api<U[]>("/admin/users") });
  const form = useForm<{ email: string; fullName: string; password: string; role: string }>({ defaultValues: { role: "RECEPTIONIST" } });
  const create = useMutation({ mutationFn: (v: { email: string; fullName: string; password: string; role: string }) => api("/admin/users", { method: "POST", body: { email: v.email, fullName: v.fullName, password: v.password, roles: [v.role] } }), onSuccess: () => { toast.ok("User created"); setDlg(false); form.reset(); void qc.invalidateQueries({ queryKey: ["a-users"] }); }, onError: (e) => { applyApiErrors(e, form.setError); toast.err(errMsg(e)); } });
  const upd = useMutation({ mutationFn: (v: { id: string; body: object }) => api(`/admin/users/${v.id}`, { method: "PUT", body: v.body }), onSuccess: () => { toast.ok("Updated"); void qc.invalidateQueries({ queryKey: ["a-users"] }); }, onError: (e) => toast.err(errMsg(e)) });
  const e = form.formState.errors;
  return (
    <>
      <AdminTitle title="Staff users"><Button onClick={() => setDlg(true)}>Add user</Button></AdminTitle>
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : (
        <TableWrap><Table><thead><tr><Th>Name</Th><Th>E-mail</Th><Th>Role</Th><Th>Last sign-in</Th><Th>Status</Th><Th>{""}</Th></tr></thead><tbody>
          {list.data!.map((u) => <tr key={u.id}><Td className="font-medium">{u.fullName}</Td><Td>{u.email}</Td><Td><Select aria-label={`Role for ${u.fullName}`} className="h-8 w-40" value={u.roles[0]} disabled={u.id === user?.id} onChange={(x) => upd.mutate({ id: u.id, body: { roles: [x.target.value] } })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></Td><Td>{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "Never"}</Td><Td><Badge tone={u.isActive ? "green" : "red"}>{u.isActive ? "Active" : "Disabled"}</Badge></Td><Td>{u.id !== user?.id && <Button size="sm" variant="outline" onClick={() => upd.mutate({ id: u.id, body: { isActive: !u.isActive } })}>{u.isActive ? "Disable" : "Enable"}</Button>}</Td></tr>)}
        </tbody></Table></TableWrap>)}
      <Dialog open={dlg} onOpenChange={setDlg}><DialogContent title="Add staff user" description="Password: 12+ characters with upper-case, lower-case and a number.">
        <form onSubmit={form.handleSubmit((v) => create.mutate(v))} className="grid gap-3">
          <Field label="Full name" htmlFor="u-n" error={e.fullName?.message}><Input id="u-n" required {...form.register("fullName")} /></Field>
          <Field label="E-mail" htmlFor="u-e" error={e.email?.message}><Input id="u-e" type="email" required {...form.register("email")} /></Field>
          <Field label="Temporary password" htmlFor="u-p" error={e.password?.message}><Input id="u-p" type="password" autoComplete="new-password" required {...form.register("password")} /></Field>
          <Field label="Role" htmlFor="u-r"><Select id="u-r" {...form.register("role")}>{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></Field>
          <Button type="submit" disabled={create.isPending}>Create user</Button>
        </form></DialogContent></Dialog>
    </>
  );
}
