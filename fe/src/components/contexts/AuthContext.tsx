/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";

interface User {
  id: string;
  email: string;
  name: string;
  is_admin: number;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<boolean>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {

    const storedToken = localStorage.getItem("access_token");
    const storedUser = localStorage.getItem("user");

    if (storedToken && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Parse user error:", error);
        localStorage.clear();
      }
    }

    setIsLoading(false);

  }, []);

  const login = async (
    email: string,
    password: string,
    rememberMe = false
  ): Promise<boolean> => {

    try {

      const { authApi } = await import("../../api/auth");

      const res = await authApi.login(email, password);

      if (res.success && res.access_token && res.user) {
        const parsedUser =
          typeof res.user === "string" ? JSON.parse(res.user) : res.user;

        setUser(parsedUser);

        localStorage.setItem("access_token", res.access_token);
        localStorage.setItem("user", JSON.stringify(parsedUser));

        if (rememberMe) {
          localStorage.setItem("rememberMe", "true");
          localStorage.setItem("rememberedEmail", email);
        } else {
          localStorage.removeItem("rememberMe");
          localStorage.removeItem("rememberedEmail");
        }

        return true;
      }

      return false;

    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {

    setUser(null);

    localStorage.removeItem("access_token");
    localStorage.removeItem("user");

    window.location.href = "/login";
  };

  const updateUser = (userData: Partial<User>) => {

    if (user) {
      const updatedUser = { ...user, ...userData };

      setUser(updatedUser);

      localStorage.setItem("user", JSON.stringify(updatedUser));
    }

  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {

  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}