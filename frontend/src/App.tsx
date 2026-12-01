import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { PublicLayout } from "./layouts/PublicLayout";
import { AdminLayout } from "./layouts/AdminLayout";
import { ProtectedRoute } from "./components/common/ProtectedRoute";
import { Loading } from "./components/common/States";
import Home from "./pages/public/Home";
import NotFound from "./pages/public/NotFound";

const L = {
  About: lazy(() => import("./pages/public/About")), Services: lazy(() => import("./pages/public/Services")), Booking: lazy(() => import("./pages/public/Booking")),
  Manage: lazy(() => import("./pages/public/ManageBooking")), Blog: lazy(() => import("./pages/public/Blog")), BlogPost: lazy(() => import("./pages/public/BlogPost")),
  Reviews: lazy(() => import("./pages/public/Reviews")), Contact: lazy(() => import("./pages/public/Contact")),
  Login: lazy(() => import("./pages/admin/Login")), Dashboard: lazy(() => import("./pages/admin/Dashboard")), Appointments: lazy(() => import("./pages/admin/Appointments")),
  Customers: lazy(() => import("./pages/admin/Customers")), Pets: lazy(() => import("./pages/admin/Pets")), AServices: lazy(() => import("./pages/admin/Services")),
  ABlog: lazy(() => import("./pages/admin/BlogAdmin")), AReviews: lazy(() => import("./pages/admin/ReviewsAdmin")), Messages: lazy(() => import("./pages/admin/Messages")),
  Location: lazy(() => import("./pages/admin/Location")), Settings: lazy(() => import("./pages/admin/Settings")), Users: lazy(() => import("./pages/admin/Users")), Audit: lazy(() => import("./pages/admin/Audit")),
};

export function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<L.About />} />
          <Route path="services" element={<L.Services />} />
          <Route path="booking" element={<L.Booking />} />
          <Route path="booking/manage" element={<L.Manage />} />
          <Route path="blog" element={<L.Blog />} />
          <Route path="blog/:slug" element={<L.BlogPost />} />
          <Route path="reviews" element={<L.Reviews />} />
          <Route path="contact" element={<L.Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/admin/login" element={<L.Login />} />
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route element={<ProtectedRoute permission="dashboard:read" />}><Route index element={<L.Dashboard />} /></Route>
            <Route element={<ProtectedRoute permission="appointments:read" />}><Route path="appointments" element={<L.Appointments />} /></Route>
            <Route element={<ProtectedRoute permission="customers:read" />}><Route path="customers" element={<L.Customers />} /></Route>
            <Route element={<ProtectedRoute permission="pets:read" />}><Route path="pets" element={<L.Pets />} /></Route>
            <Route element={<ProtectedRoute permission="services:manage" />}><Route path="services" element={<L.AServices />} /></Route>
            <Route element={<ProtectedRoute permission="blog:manage" />}><Route path="blog" element={<L.ABlog />} /></Route>
            <Route element={<ProtectedRoute permission="reviews:moderate" />}><Route path="reviews" element={<L.AReviews />} /></Route>
            <Route element={<ProtectedRoute permission="messages:manage" />}><Route path="messages" element={<L.Messages />} /></Route>
            <Route element={<ProtectedRoute permission="location:manage" />}><Route path="location" element={<L.Location />} /></Route>
            <Route element={<ProtectedRoute permission="settings:manage" />}><Route path="settings" element={<L.Settings />} /></Route>
            <Route element={<ProtectedRoute permission="users:manage" />}><Route path="users" element={<L.Users />} /></Route>
            <Route element={<ProtectedRoute permission="audit:read" />}><Route path="audit" element={<L.Audit />} /></Route>
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
