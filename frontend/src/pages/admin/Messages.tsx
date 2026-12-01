import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import { Badge, STATUS_TONE } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { fmtDateTime } from "@/lib/format";
import { AdminTitle } from "./_kit";

interface M { id: string; name: string; email: string; phone: string | null; subject: string | null; message: string; status: string; createdAt: string }
export default function Messages() {
  const qc = useQueryClient(); const toast = useToast();
  const list = useQuery({ queryKey: ["a-msgs"], queryFn: () => api<M[]>("/admin/messages") });
  const set = useMutation({ mutationFn: (v: { id: string; status: string }) => api(`/admin/messages/${v.id}`, { method: "PATCH", body: { status: v.status } }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["a-msgs"] }), onError: (e) => toast.err(errMsg(e)) });
  return (
    <>
      <AdminTitle title="Messages" />
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.length === 0 ? <Empty title="No messages" /> : (
        <ul className="space-y-3">{list.data!.map((m) => (
          <li key={m.id} className="rounded-lg border border-border bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{m.subject || "(no subject)"}</p><span className="flex items-center gap-2 text-xs text-muted-foreground">{fmtDateTime(m.createdAt)}<Badge tone={STATUS_TONE[m.status]}>{m.status}</Badge></span></div>
            <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p><p className="mt-2 text-xs text-muted-foreground">{m.name} · <a className="underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && ` · +${m.phone}`}</p>
            <div className="mt-3 flex gap-2">{m.status !== "READ" && <Button size="sm" variant="outline" onClick={() => set.mutate({ id: m.id, status: "READ" })}>Mark read</Button>}{m.status !== "ARCHIVED" && <Button size="sm" variant="outline" onClick={() => set.mutate({ id: m.id, status: "ARCHIVED" })}>Archive</Button>}</div></li>))}</ul>)}
    </>
  );
}
