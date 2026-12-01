import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Seo } from "@/components/common/Seo";
import { ErrorState, Loading } from "@/components/common/States";
import { api, ApiError } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { BlogPost as Post } from "@/lib/types";
import NotFound from "./NotFound";

/** Minimal safe renderer: headings, lists and paragraphs become React elements — never raw HTML. */
function Markdown({ src }: { src: string }) {
  const blocks = src.replace(/\r/g, "").split(/\n{2,}/);
  return <>{blocks.map((b, i) => {
    if (/^###\s/.test(b)) return <h3 key={i} className="mt-6 text-xl font-semibold">{b.slice(4)}</h3>;
    if (/^##\s/.test(b)) return <h2 key={i} className="mt-8 text-2xl font-bold">{b.slice(3)}</h2>;
    if (/^#\s/.test(b)) return <h2 key={i} className="mt-8 text-2xl font-bold">{b.slice(2)}</h2>;
    if (/^[-*]\s/.test(b)) return <ul key={i} className="my-3 list-disc pl-6">{b.split("\n").map((l, j) => <li key={j}>{l.replace(/^[-*]\s/, "")}</li>)}</ul>;
    return <p key={i} className="my-3 whitespace-pre-line">{b}</p>;
  })}</>;
}

export default function BlogPost() {
  const { slug } = useParams();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["blog", slug], queryFn: () => api<Post>(`/public/blog/${slug}`), retry: false });
  if (isLoading) return <Loading />;
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  if (error || !data) return <ErrorState message="We couldn't load this article." onRetry={() => refetch()} />;
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <Seo title={data.seoTitle ?? `${data.title} — Pet Life Care`} description={data.seoDescription ?? data.excerpt} />
      <Link to="/blog" className="text-sm text-primary underline">← All articles</Link>
      <p className="mt-4 text-xs text-muted-foreground">{data.category ?? "Article"} · {fmtDate(data.publishedAt)}</p>
      <h1 className="mt-1 text-4xl font-bold">{data.title}</h1>
      {data.coverUrl && <img src={data.coverUrl} alt="" className="mt-6 w-full rounded-lg object-cover" />}
      <div className="mt-6 text-foreground/90"><Markdown src={data.content} /></div>
      <p className="mt-10 rounded-md bg-muted p-4 text-xs text-muted-foreground">General information only. For your pet's health concerns, please book an examination.</p>
    </article>
  );
}
