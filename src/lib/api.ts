export type HealthResponse = {
  status: "ok" | "unavailable";
  database: "connected" | "unavailable";
};
export type User = { id: string; username: string; email: string };
export type Room = {
  id: string;
  name: string;
  description: string;
  capacity: number;
  equipment: string[];
  price_per_night: number;
  available: boolean | null;
  style: string;
};
export type Booking = {
  id: string;
  room_id: string;
  room_name: string;
  arrival: string;
  departure: string;
  nights: number;
  total_price: number;
  status: "confirmed" | "cancelled";
  created_at: string;
};
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...options.headers },
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(10000)])
        : AbortSignal.timeout(10000),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(
      "Le serveur est inaccessible. Vérifiez votre connexion puis réessayez.",
      0,
    );
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/"))
      window.dispatchEvent(new Event("session-expired"));
    const fields = data?.errors
      ?.map(
        (e: { field: string; message: string }) => `${e.field} : ${e.message}`,
      )
      .join(" ");
    throw new ApiError(
      fields || data?.detail || "Une erreur est survenue. Réessayez.",
      response.status,
    );
  }
  return data as T;
}
export async function getHealth(signal: AbortSignal): Promise<HealthResponse> {
  const response = await fetch("/api/health", {
    signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    cache: "no-store",
  });
  const data: unknown = await response.json();
  if (
    data !== null &&
    typeof data === "object" &&
    "status" in data &&
    "database" in data
  ) {
    if (
      response.status === 200 &&
      data.status === "ok" &&
      data.database === "connected"
    )
      return { status: "ok", database: "connected" };
    if (
      response.status === 503 &&
      data.status === "unavailable" &&
      data.database === "unavailable"
    )
      return { status: "unavailable", database: "unavailable" };
  }
  throw new Error("Réponse du service invalide");
}
export const equipmentLabels: Record<string, string> = {
  wifi: "Wi-Fi",
  bureau: "Bureau",
  climatisation: "Climatisation",
  balcon: "Balcon",
  vue_mer: "Vue mer",
  accessibilite: "Accessible PMR",
};
export const money = (value: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
export const prettyDate = (value: string) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
export const localToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function addDays(value: string, days: number) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
