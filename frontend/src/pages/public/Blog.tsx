import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Seo } from "@/components/common/Seo";
import { Empty, ErrorState, Loading } from "@/components/common/States";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { BlogSummary } from "@/lib/types";
import { PageHeader, Section } from "./_parts";

export default function Blog() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["blog"], queryFn: () => api<BlogSummary[]>("/public/blog") });
  return (
    <>
      <Seo title="Blog — Pet Life Care" description="News and general pet-care articles from Pet Life Care, Lahore." />
      <PageHeader title="Blog" sub="General information only. It is not a substitute for a veterinary examination." />
      <Section>
        {isLoading ? <Loading /> : error ? <ErrorState message="We couldn't load articles." onRetry={() => refetch()} /> : data!.length === 0 ? <Empty title="No articles yet" hint="Please check back soon." /> :
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data!.map((p) => (
            <Link key={p.slug} to={`/blog/${p.slug}`}><Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
              {p.coverUrl && <img src={p.coverUrl} alt="" loading="lazy" className="h-44 w-full object-cover" />}
              <CardContent className="pt-5"><p className="text-xs text-muted-foreground">{p.category ?? "Article"} · {fmtDate(p.publishedAt)}</p><h2 className="mt-1 text-lg font-semibold">{p.title}</h2><p className="mt-2 text-sm text-muted-foreground">{p.excerpt}</p></CardContent>
            </Card></Link>))}</div>}
      </Section>
    </>
  );
}
