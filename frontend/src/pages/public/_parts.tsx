import { Link } from "react-router-dom";
import { ArrowRight, Star } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Service } from "@/lib/types";
import { fmtMoney } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const useServices = () => useQuery({ queryKey: ["services"], queryFn: () => api<Service[]>("/public/services") });

export const Section = ({ title, kicker, children, className }: { title?: string; kicker?: string; children: React.ReactNode; className?: string }) => (
  <section className={cn("mx-auto max-w-6xl px-4 py-12", className)}>
    {(kicker || title) && <header className="mb-8 max-w-2xl">{kicker && <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-accent">{kicker}</p>}{title && <h2 className="text-3xl font-bold md:text-4xl">{title}</h2>}</header>}
    {children}
  </section>
);
export const PageHeader = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="border-b border-border bg-cream"><div className="mx-auto max-w-6xl px-4 py-12"><h1 className="text-4xl font-bold md:text-5xl">{title}</h1>{sub && <p className="mt-3 max-w-2xl text-muted-foreground">{sub}</p>}</div></div>
);
export const Stars = ({ n }: { n: number }) => <span className="inline-flex" aria-label={`${n} out of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-4", i <= n ? "fill-accent text-accent" : "text-border")} />)}</span>;

export function ServiceCard({ s }: { s: Service }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      {s.imageUrl && <img src={s.imageUrl} alt="" loading="lazy" className="h-40 w-full object-cover" />}
      <CardContent className="flex flex-1 flex-col gap-2 pt-5">
        <h3 className="text-lg font-semibold">{s.name}</h3>
        <p className="flex-1 text-sm text-muted-foreground">{s.description}</p>
        <p className="text-xs text-muted-foreground">About {s.durationMinutes} min{fmtMoney(s.price, s.currency) ? ` · ${fmtMoney(s.price, s.currency)}` : ""}</p>
        {s.bookable ? <Link to={`/booking?service=${s.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-2 self-start")}>Book this <ArrowRight /></Link> : <p className="mt-2 text-xs text-muted-foreground">Please contact the clinic for this service.</p>}
      </CardContent>
    </Card>
  );
}
