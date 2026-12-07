import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  api,
  addDays,
  equipmentLabels,
  localToday,
  money,
  prettyDate,
} from "../lib/api";
import type { Booking, Room } from "../lib/api";
import { Modal } from "../components/Modal";

type Filters = {
  arrival: string;
  departure: string;
  capacity: string;
  equipment: string[];
};
const initialFilters = (): Filters => ({
  arrival: addDays(localToday(), 1),
  departure: addDays(localToday(), 2),
  capacity: "1",
  equipment: [],
});
export function RoomsPage() {
  const [draft, setDraft] = useState<Filters>(initialFilters);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<Room | null>(null);
  const [busy, setBusy] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const location = useLocation();
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      arrival: filters.arrival,
      departure: filters.departure,
      capacity: filters.capacity,
    });
    filters.equipment.forEach((value) => query.append("equipment", value));
    api<Room[]>(`/rooms?${query}`, { signal: controller.signal })
      .then(setRooms)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, attempt]);
  const reload = () => {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  };
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nights = Math.round(
      (Date.parse(draft.departure) - Date.parse(draft.arrival)) / 86400000,
    );
    if (draft.arrival < localToday() || nights < 1 || nights > 30) {
      setError("Choisissez un séjour futur de 1 à 30 nuits.");
      return;
    }
    setLoading(true);
    setError("");
    setFilters({ ...draft });
  }
  const nights = Math.round(
    (Date.parse(filters.departure) - Date.parse(filters.arrival)) / 86400000,
  );
  async function reserve() {
    if (!selected) return;
    setBusy(true);
    setBookingError("");
    try {
      const booking = await api<Booking>("/reservations", {
        method: "POST",
        body: JSON.stringify({
          room_id: selected.id,
          arrival: filters.arrival,
          departure: filters.departure,
        }),
      });
      setConfirmed(booking);
      setSelected(null);
      reload();
    } catch (err) {
      setBookingError((err as Error).message);
      reload();
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">À CHAQUE SÉJOUR, SA CHAMBRE</span>
          <h1>Trouvez votre prochaine pause.</h1>
          <p>Choisissez vos dates, nous nous occupons du confort.</p>
        </div>
        <span className="pill">Réservation à la nuit</span>
      </div>
      {location.state?.notice && (
        <p className="notice" role="status">
          {location.state.notice}
        </p>
      )}
      <form className="search-panel" onSubmit={search}>
        <div className="search-main">
          <label>
            Arrivée
            <input
              type="date"
              name="arrival"
              required
              min={localToday()}
              value={draft.arrival}
              onChange={(event) => {
                const arrival = event.target.value;
                setDraft({
                  ...draft,
                  arrival,
                  departure:
                    arrival >= draft.departure
                      ? addDays(arrival, 1)
                      : draft.departure,
                });
              }}
            />
          </label>
          <label>
            Départ
            <input
              type="date"
              name="departure"
              required
              min={addDays(draft.arrival || localToday(), 1)}
              max={addDays(draft.arrival || localToday(), 30)}
              value={draft.departure}
              onChange={(event) =>
                setDraft({ ...draft, departure: event.target.value })
              }
            />
          </label>
          <label>
            Voyageurs
            <select
              name="capacity"
              value={draft.capacity}
              onChange={(event) =>
                setDraft({ ...draft, capacity: event.target.value })
              }
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value} {value === 1 ? "personne" : "personnes"}
                </option>
              ))}
            </select>
          </label>
          <button className="primary-button" disabled={loading} type="submit">
            {loading ? "Recherche…" : "Rechercher"}{" "}
            <span aria-hidden="true">↗</span>
          </button>
        </div>
        <fieldset className="equipment-filters">
          <legend>Vos essentiels</legend>
          {Object.entries(equipmentLabels).map(([value, label]) => (
            <label key={value}>
              <input
                type="checkbox"
                checked={draft.equipment.includes(value)}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    equipment: event.target.checked
                      ? [...draft.equipment, value]
                      : draft.equipment.filter((item) => item !== value),
                  })
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
      </form>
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
          Nous préparons votre sélection…
        </p>
      ) : (
        !error && (
          <>
            <div className="section-title">
              <h2>
                {rooms.filter((room) => room.available).length} chambre(s)
                disponible(s)
              </h2>
              <span>
                Du {prettyDate(filters.arrival)} au{" "}
                {prettyDate(filters.departure)} · {nights} nuit(s)
              </span>
            </div>
            {rooms.length === 0 ? (
              <div className="empty-state">
                <h2>Aucune chambre ne correspond à ces critères.</h2>
                <p>Essayez une autre capacité ou moins d’équipements.</p>
              </div>
            ) : (
              <div className="rooms-grid">
                {rooms.map((room) => (
                  <article className="room-card" key={room.id}>
                    <div
                      className={`room-thumbnail style-${room.style}`}
                      aria-hidden="true"
                    >
                      <div className="mini-window" />
                      <div className="mini-picture" />
                      <div className="mini-bed">
                        <i />
                        <i />
                      </div>
                      <span>
                        {room.capacity} personne{room.capacity > 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="room-card-content">
                      <div className="room-card-heading">
                        <h2>{room.name}</h2>
                        <span
                          className={`availability ${room.available ? "available" : "unavailable"}`}
                        >
                          {room.available ? "Disponible" : "Indisponible"}
                        </span>
                      </div>
                      <p>{room.description}</p>
                      <div className="equipment-tags">
                        {room.equipment.map((value) => (
                          <span key={value}>{equipmentLabels[value]}</span>
                        ))}
                      </div>
                      <div className="room-card-bottom">
                        <div>
                          <strong>{money(room.price_per_night)}</strong>
                          <span> / nuit</span>
                          <small>
                            {money(room.price_per_night * nights)} pour {nights}{" "}
                            nuit(s)
                          </small>
                        </div>
                        <button
                          className="secondary-button"
                          disabled={!room.available}
                          onClick={() => {
                            setBookingError("");
                            setSelected(room);
                          }}
                        >
                          Réserver <span aria-hidden="true">↗</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )
      )}
      {selected && (
        <Modal
          title="Confirmer votre séjour"
          busy={busy}
          onClose={() => setSelected(null)}
        >
          <div className="booking-summary">
            <span className="pill">Votre prochaine pause</span>
            <h3>{selected.name}</h3>
            <dl>
              <div>
                <dt>Arrivée</dt>
                <dd>{prettyDate(filters.arrival)}</dd>
              </div>
              <div>
                <dt>Départ</dt>
                <dd>{prettyDate(filters.departure)}</dd>
              </div>
              <div>
                <dt>Durée</dt>
                <dd>{nights} nuit(s)</dd>
              </div>
              <div className="total">
                <dt>Total du séjour</dt>
                <dd>{money(selected.price_per_night * nights)}</dd>
              </div>
            </dl>
            <p>
              Aucun paiement en ligne. L’annulation est possible jusqu’à la
              veille de votre arrivée.
            </p>
          </div>
          {bookingError && (
            <p className="form-error" role="alert">
              {bookingError}
            </p>
          )}
          <div className="modal-actions">
            <button
              className="secondary-button"
              disabled={busy}
              onClick={() => setSelected(null)}
            >
              Retour
            </button>
            <button
              className="primary-button"
              disabled={busy}
              onClick={reserve}
            >
              {busy ? "Confirmation…" : "Confirmer la réservation"}
            </button>
          </div>
        </Modal>
      )}
      {confirmed && (
        <Modal
          title="Votre séjour est réservé !"
          onClose={() => setConfirmed(null)}
        >
          <div className="booking-summary">
            <span className="success-check" aria-hidden="true">
              ✓
            </span>
            <h3>{confirmed.room_name}</h3>
            <p>
              Du {prettyDate(confirmed.arrival)} au{" "}
              {prettyDate(confirmed.departure)}.
            </p>
            <p>
              Retrouvez les détails et les options d’annulation dans vos
              réservations.
            </p>
          </div>
          <div className="modal-actions">
            <button
              className="secondary-button"
              onClick={() => setConfirmed(null)}
            >
              Continuer
            </button>
            <Link className="primary-button" to="/reservations">
              Mes réservations ↗
            </Link>
          </div>
        </Modal>
      )}
    </>
  );
}
