import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errMsg } from "@/lib/api";
import { ClinicMap } from "@/components/common/ClinicMap";
import { ErrorState, Loading } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { AdminTitle } from "./_kit";

interface L { label: string; address: string; latitude: number; longitude: number; zoom: number; isVerified: boolean }
export default function Location() {
  const qc = useQueryClient(); const toast = useToast();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["a-loc"], queryFn: () => api<L>("/admin/location") });
  const [f, setF] = useState<L | null>(null); const [term, setTerm] = useState(""); const [results, setResults] = useState<{ label: string; latitude: number; longitude: number }[]>([]);
  useEffect(() => { if (data) setF(data); }, [data]);
  const save = useMutation({ mutationFn: (v: L) => api("/admin/location", { method: "PUT", body: v }), onSuccess: () => { toast.ok("Location saved"); void qc.invalidateQueries({ queryKey: ["a-loc"] }); void qc.invalidateQueries({ queryKey: ["site"] }); }, onError: (e) => toast.err(errMsg(e)) });
  const search = useMutation({ mutationFn: () => api<typeof results>("/admin/location/geocode", { query: { q: term } }), onSuccess: (r) => { setResults(r); if (!r.length) toast.err("No results. Try a more specific address or drag the pin."); }, onError: (e) => toast.err(errMsg(e)) });
  if (isLoading) return <Loading />; if (error || !f) return <ErrorState message="Could not load location." onRetry={() => refetch()} />;
  const set = <K extends keyof L>(k: K, v: L[K]) => setF({ ...f, [k]: v });
  return (
    <>
      <AdminTitle title="Clinic location" />
      <p className="mb-4 max-w-2xl rounded-md bg-[#f6e7c8] p-3 text-sm">The default pin is only an <strong>approximate</strong> point near Raiwind Road. Drag the pin onto the clinic's exact spot (or search the address), then tick <em>Verified</em>. Until then the public site tells visitors the pin is approximate.</p>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ClinicMap lat={f.latitude} lng={f.longitude} zoom={f.zoom} label={f.label} height={420} onChange={(la, ln) => setF({ ...f, latitude: Number(la.toFixed(6)), longitude: Number(ln.toFixed(6)) })} />
        <div className="space-y-4">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (term.length >= 3) search.mutate(); }}><Input aria-label="Search address" placeholder="Search an address…" value={term} onChange={(e) => setTerm(e.target.value)} /><Button type="submit" variant="outline" disabled={search.isPending}>Search</Button></form>
          {results.length > 0 && <ul className="max-h-40 overflow-auto rounded-md border border-border bg-white text-sm">{results.map((r, i) => <li key={i}><button type="button" className="w-full px-3 py-2 text-left hover:bg-sage/40" onClick={() => { setF({ ...f, latitude: Number(r.latitude.toFixed(6)), longitude: Number(r.longitude.toFixed(6)) }); setResults([]); }}>{r.label}</button></li>)}</ul>}
          <Field label="Label" htmlFor="l-l"><Input id="l-l" value={f.label} onChange={(e) => set("label", e.target.value)} /></Field>
          <Field label="Address shown to visitors" htmlFor="l-a"><Input id="l-a" value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Latitude" htmlFor="l-la"><Input id="l-la" type="number" step="0.000001" value={f.latitude} onChange={(e) => set("latitude", Number(e.target.value))} /></Field><Field label="Longitude" htmlFor="l-lo"><Input id="l-lo" type="number" step="0.000001" value={f.longitude} onChange={(e) => set("longitude", Number(e.target.value))} /></Field></div>
          <Field label="Zoom (3–19)" htmlFor="l-z"><Input id="l-z" type="number" min={3} max={19} value={f.zoom} onChange={(e) => set("zoom", Number(e.target.value))} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isVerified} onChange={(e) => set("isVerified", e.target.checked)} />I confirmed the pin is exactly on the clinic</label>
          <Button disabled={save.isPending} onClick={() => save.mutate(f)}>Save location</Button>
          <p className="text-xs text-muted-foreground">Map © OpenStreetMap contributors. Address search uses OpenStreetMap Nominatim through our server.</p>
        </div>
      </div>
    </>
  );
}
