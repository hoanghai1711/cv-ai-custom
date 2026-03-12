// src/components/ProtectedRoute.tsx
import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: "candidate" | "recruiter" | "admin";
}

const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const token = localStorage.getItem("access_token");
  const userJson = localStorage.getItem("user");

  // no token → always go to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // optional role-based redirect using stored user
  if (requiredRole) {
    let userRole: "candidate" | "recruiter" | "admin" | null = null;

    if (userJson) {
      try {
        const user = JSON.parse(userJson) as { is_admin?: number };
        if (user.is_admin === 1) {
          userRole = "recruiter";
        } else if (user.is_admin === 2) {
          userRole = "admin";
        } else {
          userRole = "candidate";
        }
      } catch {
        // if user data is invalid, force re-login
        return <Navigate to="/login" replace />;
      }
    } else {
      return <Navigate to="/login" replace />;
    }

    if (userRole !== requiredRole) {
      let redirectPath = "/login";
      if (userRole === "recruiter") {
        redirectPath = "/recruitment/dashboard";
      } else if (userRole === "candidate") {
        redirectPath = "/candidate/dashboard";
      } else if (userRole === "admin") {
        redirectPath = "/admin/dashboard";
      }
      return <Navigate to={redirectPath} replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;