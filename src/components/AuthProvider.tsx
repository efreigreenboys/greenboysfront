import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, ApiError } from "../lib/api";
import type { User } from "../lib/api";
import { AuthContext } from "../lib/auth-context";
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api<User>("/auth/me", { signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted) {
          setUser(value);
          setError("");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setUser(null);
          setError(
            err instanceof ApiError && err.status === 401 ? "" : err.message,
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const expired = () => {
      setUser(null);
      setError("Votre session a expiré. Reconnectez-vous.");
    };
    window.addEventListener("session-expired", expired);
    return () => {
      controller.abort();
      window.removeEventListener("session-expired", expired);
    };
  }, [attempt]);
  const refresh = useCallback(() => {
    setLoading(true);
    setAttempt((value) => value + 1);
  }, []);
  const accept = (value: User) => {
    setUser(value);
    setError("");
    setLoading(false);
  };
  const logout = async () => {
    await api<void>("/auth/logout", { method: "POST" });
    setUser(null);
    setError("");
  };
  return (
    <AuthContext.Provider
      value={{ user, loading, error, refresh, accept, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
