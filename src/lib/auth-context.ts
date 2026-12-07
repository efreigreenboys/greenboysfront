import { createContext, useContext } from "react";
import type { User } from "./api";
export type AuthState = {
  user: User | null;
  loading: boolean;
  error: string;
  refresh: () => void;
  accept: (user: User) => void;
  logout: () => Promise<void>;
};
export const AuthContext = createContext<AuthState | null>(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider missing");
  return value;
}
