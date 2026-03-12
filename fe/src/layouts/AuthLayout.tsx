import type { ReactNode } from "react";
import "../../css/auth.css";

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="auth-container">
      <div className="auth-wrapper">
        {children}
      </div>
    </div>
  );
}