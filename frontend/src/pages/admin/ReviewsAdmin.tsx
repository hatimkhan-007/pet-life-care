import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { Badge, STATUS_TONE } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { fmtDate } from "@/lib/format";
import { Stars } from "../public/_parts";
import { AdminTitle } from "./_kit";

interface R { id: string; authorName: string; authorEmail: string | null; rating: number; body: string; status: string; isVerified: boolean; createdAt: string }
export default function ReviewsAdmin() {
  const qc = useQueryClient(); const toast = useToast(); const [status, setStatus] = useState("PENDING");
  const list = useQuery({ queryKey: ["a-reviews", status], queryFn: () => api<R[]>("/admin/reviews", { query: { status } }) });
  const mod = useMutation({ mutationFn: (v: { id: string; status: string }) => api(`/admin/reviews/${v.id}`, { method: "PATCH", body: { status: v.status } }), onSuccess: () => { toast.ok("Updated"); void qc.invalidateQueries({ queryKey: ["a-reviews"] }); }, onError: (e) => toast.err(errMsg(e)) });
  return (
    <>
      <AdminTitle title="Reviews"><Select className="w-40" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>{["PENDING", "APPROVED", "REJECTED"].map((s) => <option key={s}>{s}</option>)}</Select></AdminTitle>
      <p className="mb-4 text-sm text-muted-foreground">Only approved reviews are shown publicly. Approve genuine reviews only.</p>
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.length === 0 ? <Empty title="Nothing here" /> : (
        <ul className="space-y-3">{list.data!.map((r) => (
          <li key={r.id} className="rounded-lg border border-border bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-2"><Stars n={r.rating} /><span className="text-xs text-muted-foreground">{fmtDate(r.createdAt)}</span></div>
            <p className="mt-2">{r.body}</p><p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><strong>{r.authorName}</strong>{r.authorEmail && <span className="text-muted-foreground">{r.authorEmail}</span>}{r.isVerified && <span className="inline-flex items-center gap-1 text-xs text-accent"><BadgeCheck className="size-4" />Verified visit</span>}<Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge></p>
            <div className="mt-3 flex gap-2">{r.status !== "APPROVED" && <Button size="sm" onClick={() => mod.mutate({ id: r.id, status: "APPROVED" })}>Approve</Button>}{r.status !== "REJECTED" && <Button size="sm" variant="outline" onClick={() => mod.mutate({ id: r.id, status: "REJECTED" })}>Reject</Button>}</div></li>))}</ul>)}
    </>
  );
}
