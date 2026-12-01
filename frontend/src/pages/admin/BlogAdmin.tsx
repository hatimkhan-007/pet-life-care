import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import { Badge, STATUS_TONE } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { useToast } from "@/components/ui/toast";
import { fmtDate } from "@/lib/format";
import { AdminTitle, applyApiErrors, Confirm } from "./_kit";

interface B { id: string; title: string; excerpt: string; content: string; status: string; categoryId: string | null; updatedAt: string; seoTitle: string | null; seoDescription: string | null; category: { name: string } | null }
type F = { title: string; excerpt: string; content: string; status: string; categoryId: string; seoTitle: string; seoDescription: string };

export default function BlogAdmin() {
  const qc = useQueryClient(); const toast = useToast(); const [edit, setEdit] = useState<B | "new" | null>(null);
  const list = useQuery({ queryKey: ["a-blog"], queryFn: () => api<B[]>("/admin/blog") });
  const cats = useQuery({ queryKey: ["a-cats"], queryFn: () => api<{ id: string; name: string }[]>("/admin/blog/categories") });
  const form = useForm<F>();
  const open = (b: B | "new") => { setEdit(b); form.reset(b === "new" ? { title: "", excerpt: "", content: "", status: "DRAFT", categoryId: "", seoTitle: "", seoDescription: "" } : { title: b.title, excerpt: b.excerpt, content: b.content, status: b.status, categoryId: b.categoryId ?? "", seoTitle: b.seoTitle ?? "", seoDescription: b.seoDescription ?? "" }); };
  const save = useMutation({
    mutationFn: (v: F) => { const body = { ...v, categoryId: v.categoryId || null, seoTitle: v.seoTitle || null, seoDescription: v.seoDescription || null }; return edit === "new" ? api("/admin/blog", { method: "POST", body }) : api(`/admin/blog/${(edit as B).id}`, { method: "PUT", body }); },
    onSuccess: () => { toast.ok("Saved"); setEdit(null); void qc.invalidateQueries({ queryKey: ["a-blog"] }); }, onError: (e) => { applyApiErrors(e, form.setError); toast.err(errMsg(e)); },
  });
  const e = form.formState.errors;
  return (
    <>
      <AdminTitle title="Blog"><Button onClick={() => open("new")}>New article</Button></AdminTitle>
      <p className="mb-4 max-w-2xl text-sm text-muted-foreground">Publish only information you can verify. Articles are general information and must not be presented as medical advice for an individual pet.</p>
      {list.isLoading ? <Loading /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : list.data!.length === 0 ? <Empty title="No articles yet" /> : (
        <TableWrap><Table><thead><tr><Th>Title</Th><Th>Category</Th><Th>Status</Th><Th>Updated</Th><Th>{""}</Th></tr></thead><tbody>
          {list.data!.map((b) => <tr key={b.id}><Td className="font-medium">{b.title}</Td><Td>{b.category?.name ?? "—"}</Td><Td><Badge tone={STATUS_TONE[b.status]}>{b.status}</Badge></Td><Td>{fmtDate(b.updatedAt)}</Td><Td className="space-x-2 whitespace-nowrap"><Button size="sm" variant="outline" onClick={() => open(b)}>Edit</Button><Confirm label="Delete" title="Delete this article?" text="It will be removed from the website." onConfirm={() => api(`/admin/blog/${b.id}`, { method: "DELETE" }).then(() => { toast.ok("Deleted"); void qc.invalidateQueries({ queryKey: ["a-blog"] }); })} /></Td></tr>)}
        </tbody></Table></TableWrap>)}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}><DialogContent title={edit === "new" ? "New article" : "Edit article"} className="max-w-2xl">
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-3">
          <Field label="Title" htmlFor="b-t" error={e.title?.message}><Input id="b-t" required {...form.register("title")} /></Field>
          <Field label="Excerpt" htmlFor="b-e" error={e.excerpt?.message}><Textarea id="b-e" className="min-h-16" required {...form.register("excerpt")} /></Field>
          <Field label="Content (use ## for headings, - for bullet lists)" htmlFor="b-c" error={e.content?.message}><Textarea id="b-c" className="min-h-48" required {...form.register("content")} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Category" htmlFor="b-cat"><Select id="b-cat" {...form.register("categoryId")}><option value="">None</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field><Field label="Status" htmlFor="b-s"><Select id="b-s" {...form.register("status")}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></Select></Field></div>
          <Field label="SEO title (optional)" htmlFor="b-st" error={e.seoTitle?.message}><Input id="b-st" {...form.register("seoTitle")} /></Field>
          <Field label="SEO description (optional)" htmlFor="b-sd" error={e.seoDescription?.message}><Input id="b-sd" {...form.register("seoDescription")} /></Field>
          <Button type="submit" disabled={save.isPending}>Save</Button>
        </form></DialogContent></Dialog>
    </>
  );
}
