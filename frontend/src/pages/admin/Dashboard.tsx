import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarDays, Clock, Mail, Users, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { ErrorState, Loading } from "@/components/common/States";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, STATUS_TONE } from "@/components/ui/badge";
import { fmtDateTime } from "@/lib/format";
import { AdminTitle } from "./_kit";

interface D { today: number; pending: number; changeRequests: number; customers: number; newMessages: number; appointmentsPerDay: { date: string; count: number }[]; byService: { name: string; count: number }[]; byStatus: { status: string; count: number }[]; upcoming: { id: string; startsAt: string; status: string; pet: string; service: string; customer: string }[] }

export default function Dashboard() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["dash"], queryFn: () => api<D>("/admin/dashboard") });
  if (isLoading) return <Loading />; if (error || !data) return <ErrorState message="Could not load the dashboard." onRetry={() => refetch()} />;
  const stats = [["Today's appointments", data.today, CalendarDays, "/admin/appointments"], ["Awaiting confirmation", data.pending, Clock, "/admin/appointments?status=PENDING"], ["Change requests", data.changeRequests, RefreshCw, "/admin/appointments"], ["Customers", data.customers, Users, "/admin/customers"], ["New messages", data.newMessages, Mail, "/admin/messages"]] as const;
  return (
    <>
      <AdminTitle title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([l, v, Icon, to]) => <Link key={l} to={to}><Card><CardContent className="flex items-center gap-3 pt-5"><Icon className="size-6 text-primary" /><div><p className="text-2xl font-bold text-primary">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div></CardContent></Card></Link>)}</div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Appointments — last 30 days</CardTitle></CardHeader><CardContent><div className="h-60" role="img" aria-label="Line chart of appointments per day"><ResponsiveContainer><LineChart data={data.appointmentsPerDay}><CartesianGrid strokeDasharray="3 3" stroke="#e8e4d9" /><XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Line type="monotone" dataKey="count" stroke="#274a3a" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></CardContent></Card>
        <Card><CardHeader><CardTitle>Popular services — last 30 days</CardTitle></CardHeader><CardContent><div className="h-60" role="img" aria-label="Bar chart of bookings per service">{data.byService.length ? <ResponsiveContainer><BarChart data={data.byService} layout="vertical" margin={{ left: 30 }}><CartesianGrid strokeDasharray="3 3" stroke="#e8e4d9" /><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type="category" dataKey="name" fontSize={11} width={90} /><Tooltip /><Bar dataKey="count" fill="#6c9277" radius={4} /></BarChart></ResponsiveContainer> : <p className="py-16 text-center text-sm text-muted-foreground">No bookings in this period.</p>}</div></CardContent></Card>
      </div>
      <Card className="mt-6"><CardHeader><CardTitle>Upcoming appointments</CardTitle></CardHeader><CardContent>{data.upcoming.length === 0 ? <p className="text-sm text-muted-foreground">Nothing scheduled.</p> : <ul className="divide-y divide-border">{data.upcoming.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><span><strong>{a.pet}</strong> · {a.service} · {a.customer}</span><span className="flex items-center gap-3 text-muted-foreground">{fmtDateTime(a.startsAt)}<Badge tone={STATUS_TONE[a.status]}>{a.status}</Badge></span></li>)}</ul>}</CardContent></Card>
    </>
  );
}
