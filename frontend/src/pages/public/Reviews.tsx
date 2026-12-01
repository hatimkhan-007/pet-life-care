import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { Seo } from "@/components/common/Seo";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { api, errMsg } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { Review } from "@/lib/types";
import { PageHeader, Section, Stars } from "./_parts";

export default function Reviews() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["reviews"], queryFn: () => api<{ summary: { count: number; average: number | null }; reviews: Review[] }>("/public/reviews") });
  const { register, handleSubmit, reset } = useForm<{ authorName: string; authorEmail: string; rating: string; body: string; reference: string; website: string }>({ defaultValues: { rating: "5" } });
  const send = useMutation({ mutationFn: (v: Record<string, string>) => api<{ message: string }>("/public/reviews", { method: "POST", body: { ...v, rating: Number(v.rating) } }), onSuccess: () => reset() });
  return (
    <>
      <Seo title="Reviews — Pet Life Care" description="Reviews from Pet Life Care clients. Only approved reviews are shown." />
      <PageHeader title="Client reviews" sub="Reviews appear here after the clinic approves them. Reviews marked “Verified visit” match a completed appointment." />
      <Section>
        <div className="grid gap-10 md:grid-cols-[1fr_22rem]">
          <div>
            {isLoading ? <Loading /> : error ? <ErrorState message="We couldn't load reviews." onRetry={() => refetch()} /> : data!.reviews.length === 0 ? <Empty title="No reviews yet" hint="Be the first to share your experience." /> : (
              <>
                {data!.summary.average != null && <p className="mb-4 text-sm text-muted-foreground">Average {data!.summary.average} / 5 from {data!.summary.count} approved review(s)</p>}
                <ul className="space-y-4">{data!.reviews.map((r) => (
                  <li key={r.id} className="rounded-lg border border-border bg-white p-5">
                    <div className="flex items-center justify-between"><Stars n={r.rating} /><span className="text-xs text-muted-foreground">{fmtDate(r.createdAt)}</span></div>
                    <p className="mt-2">{r.body}</p>
                    <p className="mt-3 flex items-center gap-2 text-sm font-medium text-primary">{r.authorName}{r.verified && <span className="inline-flex items-center gap-1 text-xs text-accent"><BadgeCheck className="size-4" />Verified visit</span>}{r.isSample && <span className="text-xs text-muted-foreground">(sample)</span>}</p>
                  </li>))}</ul>
              </>)}
          </div>
          <form onSubmit={handleSubmit((v) => send.mutate(v))} className="h-fit space-y-4 rounded-lg border border-border bg-white p-5">
            <h2 className="text-lg font-semibold">Write a review</h2>
            {send.isSuccess ? <p role="status" className="text-sm text-primary">{send.data.message}</p> : (<>
              <Field label="Your name" htmlFor="authorName"><Input id="authorName" required minLength={2} {...register("authorName")} /></Field>
              <Field label="Rating" htmlFor="rating"><Select id="rating" {...register("rating")}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}</Select></Field>
              <Field label="Your review" htmlFor="body"><Textarea id="body" required minLength={10} {...register("body")} /></Field>
              <Field label="Booking reference (optional)" htmlFor="reference" hint="Adds a “Verified visit” label after your appointment is completed."><Input id="reference" placeholder="PLC-XXXXXX" {...register("reference")} /></Field>
              <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" {...register("website")} />
              {send.error && <p role="alert" className="text-sm text-destructive">{errMsg(send.error)}</p>}
              <Button type="submit" disabled={send.isPending}>Submit review</Button></>)}
          </form>
        </div>
      </Section>
    </>
  );
}
