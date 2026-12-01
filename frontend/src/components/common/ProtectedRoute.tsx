import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Loading } from "./States";

/** UI guard only — the API enforces permissions independently. */
export function ProtectedRoute({ permission }: { permission?: string }) {
  const { user, loading, can } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  if (permission && !can(permission)) return <div role="alert" className="p-10 text-center"><h1 className="text-xl font-bold">Access denied</h1><p className="mt-2 text-muted-foreground">Your role does not include access to this page.</p></div>;
  return <Outlet />;
}
