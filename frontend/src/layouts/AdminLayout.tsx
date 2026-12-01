import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { BarChart3, BookOpen, CalendarDays, Cog, LogOut, Mail, Map, Menu, PawPrint, ScrollText, Star, Stethoscope, Users, UserCog, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/common/Seo";
import { cn } from "@/lib/utils";

const LINKS = [
  ["/admin", "Dashboard", BarChart3, "dashboard:read", true], ["/admin/appointments", "Appointments", CalendarDays, "appointments:read"], ["/admin/customers", "Customers", Users, "customers:read"],
  ["/admin/pets", "Pets", PawPrint, "pets:read"], ["/admin/services", "Services", Stethoscope, "services:manage"], ["/admin/blog", "Blog", BookOpen, "blog:manage"],
  ["/admin/reviews", "Reviews", Star, "reviews:moderate"], ["/admin/messages", "Messages", Mail, "messages:manage"], ["/admin/location", "Location", Map, "location:manage"],
  ["/admin/settings", "Settings", Cog, "settings:manage"], ["/admin/users", "Users", UserCog, "users:manage"], ["/admin/audit", "Audit log", ScrollText, "audit:read"],
] as const;

export function AdminLayout() {
  const { user, logout, can } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const menu = (
    <nav aria-label="Admin" className="flex flex-col gap-1 p-3">
      {LINKS.filter((l) => can(l[3])).map(([to, label, Icon, , end]) => (
        <NavLink key={to} to={to} end={!!end} onClick={() => setOpen(false)} className={({ isActive }) => cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-sage/50", isActive && "bg-sage")}><Icon className="size-4" />{label}</NavLink>
      ))}
    </nav>
  );
  return (
    <div className="min-h-screen bg-muted/40 md:grid md:grid-cols-[15rem_1fr]">
      <Seo title="Admin — Pet Life Care" noindex />
      <aside className="hidden border-r border-border bg-white md:block"><div className="flex h-14 items-center gap-2 border-b border-border px-4 font-bold text-primary"><PawPrint className="size-5" />Pet Life Care</div>{menu}</aside>
      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)}><aside className="h-full w-64 bg-white" onClick={(e) => e.stopPropagation()}>{menu}</aside></div>}
      <div className="flex min-w-0 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-white px-4">
          <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          <span className="hidden text-sm text-muted-foreground md:inline">Signed in as <strong className="text-primary">{user?.fullName}</strong> · {user?.roles.join(", ")}</span>
          <Button variant="ghost" size="sm" onClick={async () => { await logout(); nav("/admin/login"); }}><LogOut />Sign out</Button>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
