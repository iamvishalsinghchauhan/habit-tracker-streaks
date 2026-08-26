import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { HabitDetail } from "../types";

export function HabitDetailPage() {
  const { id } = useParams();
  const [habit, setHabit] = useState<HabitDetail | null>(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setHabit(await api<HabitDetail>(`/api/habits/${id}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load habit");
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function backfill(e: FormEvent) {
    e.preventDefault();
    if (!id || !date) return;
    setError("");
    try {
      await api(`/api/habits/${id}/checkins`, {
        method: "POST",
        body: JSON.stringify({ localDate: date })
      });
      setDate("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add check-in");
    }
  }

  if (!habit) return <p>{error || "Loading..."}</p>;

  return (
    <div className="detail">
      <Link to="/dashboard">← Back to dashboard</Link>
      <h1>{habit.name}</h1>
      <p>{habit.description}</p>

      <div className="stats detail-stats">
        <div><strong>🔥 {habit.currentStreak}</strong><span>Current streak</span></div>
        <div><strong>🏆 {habit.longestStreak}</strong><span>Longest streak</span></div>
      </div>

      <section className="create-card">
        <h2>Backfill a missed day</h2>
        <form className="inline-form" onSubmit={backfill}>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
          <button>Add check-in</button>
        </form>
        <small>The server rejects future dates, dates before habit creation, and duplicates.</small>
      </section>

      {error && <p className="error">{error}</p>}

      <section>
        <h2>Check-in history</h2>
        <div className="history">
          {habit.checkIns.map(checkIn => (
            <div className="history-row" key={checkIn.id}>
              <span>✓ {checkIn.localDate}</span>
              <small>Stored instant: {new Date(checkIn.completedAt).toISOString()}</small>
            </div>
          ))}
          {!habit.checkIns.length && <p>No check-ins yet.</p>}
        </div>
      </section>
    </div>
  );
}
