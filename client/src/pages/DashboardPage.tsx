import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { Habit } from "../types";

export function DashboardPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setHabits(await api<Habit[]>("/api/habits"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load habits");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createHabit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/habits", {
        method: "POST",
        body: JSON.stringify({ name, description: description || undefined })
      });
      setName(""); setDescription("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create habit");
    }
  }

  async function checkIn(id: string) {
    setError(""); setLoadingId(id);
    try {
      await api(`/api/habits/${id}/checkins`, { method: "POST", body: JSON.stringify({}) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div>
      <section className="hero">
        <div><h1>Your habits</h1><p>Streaks are calculated by local calendar day on the server.</p></div>
      </section>

      <section className="create-card">
        <h2>Create habit</h2>
        <form className="inline-form" onSubmit={createHabit}>
          <input placeholder="Habit name" value={name} onChange={e => setName(e.target.value)} required />
          <input placeholder="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
          <button>Add habit</button>
        </form>
      </section>

      {error && <p className="error">{error}</p>}

      <section className="habit-grid">
        {habits.map(habit => (
          <article className="habit-card" key={habit.id}>
            <Link to={`/habits/${habit.id}`}><h2>{habit.name}</h2></Link>
            {habit.description && <p>{habit.description}</p>}
            <div className="stats">
              <div><strong>🔥 {habit.currentStreak}</strong><span>Current</span></div>
              <div><strong>🏆 {habit.longestStreak}</strong><span>Longest</span></div>
            </div>
            <button
              disabled={habit.completedToday || loadingId === habit.id}
              onClick={() => checkIn(habit.id)}
            >
              {habit.completedToday ? "✓ Completed today" : loadingId === habit.id ? "Checking in..." : "Check in today"}
            </button>
            <Link className="history-link" to={`/habits/${habit.id}`}>View history →</Link>
          </article>
        ))}
      </section>

      {!habits.length && <p className="empty">No habits yet. Create your first one above.</p>}
    </div>
  );
}
