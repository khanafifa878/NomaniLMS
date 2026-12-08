import { Navigate, Outlet, useLocation } from "react-router";
import { PageLoader } from "@/components/page-loader";
import { useAuth } from "@/features/auth/auth-context";

export function ProtectedRoute() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") return <PageLoader />;
  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  // An account with a temporary password may only use the Account page until it is changed.
  if (user?.mustChangePassword && location.pathname !== "/account") {
    return <Navigate to="/account" replace />;
  }
  return <Outlet />;
}
