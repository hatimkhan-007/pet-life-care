import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api";

export const AdminTitle = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">{title}</h1><div className="flex gap-2">{children}</div></div>
);
export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (<div className="mt-3 flex items-center justify-between text-sm text-muted-foreground"><span>{total} result{total === 1 ? "" : "s"}</span><div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button><span>Page {page} / {pages}</span><Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button></div></div>);
}
/** Destructive action behind an explicit confirmation dialog. */
export function Confirm({ label, title, text, onConfirm, variant = "destructive", disabled }: { label: string; title: string; text: string; onConfirm: () => Promise<unknown> | void; variant?: "destructive" | "outline"; disabled?: boolean }) {
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false);
  return (<><Button size="sm" variant={variant} disabled={disabled} onClick={() => setOpen(true)}>{label}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent title={title} description={text}><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); setOpen(false); } finally { setBusy(false); } }}>{busy ? "Working…" : "Confirm"}</Button></div></DialogContent></Dialog></>);
}
/** Maps API validation details onto react-hook-form fields. */
export function applyApiErrors(e: unknown, setError: (name: any, err: { message: string }) => void) {
  if (e instanceof ApiError && e.details) e.details.forEach((d) => setError(d.field, { message: d.message }));
}
