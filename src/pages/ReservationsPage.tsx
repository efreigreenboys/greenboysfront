import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, localToday, money, prettyDate } from "../lib/api";
import type { Booking } from "../lib/api";
import { Modal } from "../components/Modal";

function ReservationMenu({
  booking,
  onDetails,
  onCancel,
}: {
  booking: Booking;
  onDetails: () => void;
  onCancel: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const close = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);
  const canCancel =
    booking.status === "confirmed" && booking.arrival > localToday();
  return (
    <div
      ref={ref}
      className="reservation-menu"
      onContextMenu={(event) => {
        event.preventDefault();
        setOpen(true);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          ref.current
            ?.querySelector<HTMLButtonElement>("[aria-haspopup]")
            ?.focus();
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const items = Array.from(
            ref.current?.querySelectorAll<HTMLButtonElement>(
              '[role="menuitem"]:not(:disabled)',
            ) || [],
          );
          const index = items.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          items[
            (index + (event.key === "ArrowDown" ? 1 : items.length - 1)) %
              items.length
          ]?.focus();
        }
      }}
    >
      <button
        className="icon-button"
        aria-label={`Actions pour ${booking.room_name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        ⋯
      </button>
      {open && (
        <div
          className="context-menu"
          role="menu"
          aria-label={`Actions pour ${booking.room_name}`}
        >
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDetails();
            }}
          >
            Voir les détails
          </button>
          <button
            role="menuitem"
            disabled={!canCancel}
            className="danger-text"
            onClick={() => {
              setOpen(false);
              onCancel();
            }}
          >
            Annuler la réservation
          </button>
        </div>
      )}
    </div>
  );
}
export function ReservationsPage() {
  const [period, setPeriod] = useState("all");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api<Booking[]>(`/reservations?period=${period}`, {
      signal: controller.signal,
    })
      .then(setBookings)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [period, attempt]);
  const reload = () => {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  };
  async function cancel() {
    if (!cancelling) return;
    setBusy(true);
    setModalError("");
    try {
      await api<Booking>(`/reservations/${cancelling.id}/cancel`, {
        method: "POST",
      });
      setCancelling(null);
      setNotice(
        "Votre réservation a été annulée. La chambre est à nouveau disponible.",
      );
      reload();
    } catch (err) {
      setModalError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">VOTRE CARNET DE SÉJOURS</span>
          <h1>Vos réservations, simplement.</h1>
          <p>Un prochain départ ou un beau souvenir : tout est ici.</p>
        </div>
        <Link className="secondary-button" to="/chambres">
          Trouver une chambre ↗
        </Link>
      </div>
      <div className="filter-tabs" aria-label="Filtrer les réservations">
        {[
          ["all", "Toutes"],
          ["upcoming", "À venir et en cours"],
          ["past", "Passées"],
          ["cancelled", "Annulées"],
        ].map(([value, label]) => (
          <button
            key={value}
            aria-pressed={period === value}
            onClick={() => {
              if (period !== value) {
                setLoading(true);
                setError("");
                setPeriod(value);
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button className="text-button" onClick={reload}>
            Réessayer
          </button>
        </div>
      )}
      {loading ? (
        <p className="loading-state" role="status">
          Chargement de vos réservations…
        </p>
      ) : (
        !error &&
        (bookings.length === 0 ? (
          <div className="empty-state">
            <span className="placeholder-icon" aria-hidden="true">
              ▦
            </span>
            <h2>Votre prochain séjour reste à écrire.</h2>
            <p>Aucune réservation dans cette catégorie pour le moment.</p>
            <Link className="primary-button" to="/chambres">
              Découvrir les chambres ↗
            </Link>
          </div>
        ) : (
          <div className="booking-list">
            {bookings.map((booking) => (
              <article className="booking-card" key={booking.id}>
                <div className="booking-room-icon" aria-hidden="true">
                  ⌂
                </div>
                <div className="booking-main">
                  <span className="eyebrow">
                    RÉSERVATION · {booking.id.slice(0, 8)}
                  </span>
                  <h2>{booking.room_name}</h2>
                  <p>
                    {prettyDate(booking.arrival)}{" "}
                    <span aria-hidden="true">→</span>{" "}
                    {prettyDate(booking.departure)}
                  </p>
                  <span className="field-help">{booking.nights} nuit(s)</span>
                </div>
                <div className="booking-price">
                  <strong>{money(booking.total_price)}</strong>
                  <span
                    className={`availability ${booking.status === "cancelled" ? "unavailable" : "available"}`}
                  >
                    {booking.status === "cancelled"
                      ? "Annulée"
                      : booking.departure <= localToday()
                        ? "Terminée"
                        : "Confirmée"}
                  </span>
                </div>
                <ReservationMenu
                  booking={booking}
                  onDetails={() => setSelected(booking)}
                  onCancel={() => {
                    setModalError("");
                    setCancelling(booking);
                  }}
                />
              </article>
            ))}
          </div>
        ))
      )}
      {selected && (
        <Modal
          title="Détails de votre réservation"
          onClose={() => setSelected(null)}
        >
          <div className="booking-summary">
            <h3>{selected.room_name}</h3>
            <dl>
              <div>
                <dt>Arrivée</dt>
                <dd>{prettyDate(selected.arrival)}</dd>
              </div>
              <div>
                <dt>Départ</dt>
                <dd>{prettyDate(selected.departure)}</dd>
              </div>
              <div>
                <dt>Durée</dt>
                <dd>{selected.nights} nuit(s)</dd>
              </div>
              <div>
                <dt>Statut</dt>
                <dd>
                  {selected.status === "cancelled" ? "Annulée" : "Confirmée"}
                </dd>
              </div>
              <div className="total">
                <dt>Total</dt>
                <dd>{money(selected.total_price)}</dd>
              </div>
            </dl>
            <p>Référence : {selected.id}</p>
          </div>
          <div className="modal-actions">
            <button
              className="secondary-button"
              onClick={() => setSelected(null)}
            >
              Fermer
            </button>
          </div>
        </Modal>
      )}
      {cancelling && (
        <Modal
          title="Annuler cette réservation ?"
          busy={busy}
          onClose={() => setCancelling(null)}
        >
          <div className="booking-summary">
            <h3>{cancelling.room_name}</h3>
            <p>
              Du {prettyDate(cancelling.arrival)} au{" "}
              {prettyDate(cancelling.departure)}.
            </p>
            <p>
              Cette action libérera la chambre pour ces dates. Vous pourrez
              effectuer une nouvelle réservation si vous le souhaitez.
            </p>
          </div>
          {modalError && (
            <p className="form-error" role="alert">
              {modalError}
            </p>
          )}
          <div className="modal-actions">
            <button
              className="secondary-button"
              disabled={busy}
              onClick={() => setCancelling(null)}
            >
              Garder mon séjour
            </button>
            <button className="danger-button" disabled={busy} onClick={cancel}>
              {busy ? "Annulation…" : "Confirmer l’annulation"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
