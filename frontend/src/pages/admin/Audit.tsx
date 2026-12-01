import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import type { Paged } from "@/lib/types";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { fmtDateTime } from "@/lib/format";
import { AdminTitle, Pager } from "./_kit";

interface A { id: string; actorEmail: string | null; action: string; entityType: string; entityId: string | null; ip: string | null; createdAt: string; metadata: unknown }
export default function Audit() {
  const [page, setPage] = useState(1);
  const list = useQuery({ queryKey: ["audit", page], queryFn: () => api<Paged<A>>("/admin/audit", { query: { page, pageSize: 50 } }) });
  return (
    <>
      <AdminTitle title="Audit log" />
      <p className="mb-4 text-sm text-muted-foreground">Read-only. Entries cannot be edited or deleted (enforced by the database).</p>
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.items.length === 0 ? <Empty title="No entries" /> : (
        <><TableWrap><Table><thead><tr><Th>Time</Th><Th>Actor</Th><Th>Action</Th><Th>Entity</Th><Th>IP</Th></tr></thead><tbody>
          {list.data!.items.map((a) => <tr key={a.id}><Td className="whitespace-nowrap">{fmtDateTime(a.createdAt)}</Td><Td>{a.actorEmail ?? "system"}</Td><Td className="font-mono text-xs">{a.action}</Td><Td>{a.entityType}{a.entityId && <span className="block font-mono text-[10px] text-muted-foreground">{a.entityId}</span>}</Td><Td className="text-xs">{a.ip ?? "—"}</Td></tr>)}
        </tbody></Table></TableWrap><Pager page={page} pageSize={50} total={list.data!.total} onPage={setPage} /></>)}
    </>
  );
}
