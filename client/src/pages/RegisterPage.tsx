import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types";

type AuthResponse = {
  token: string;
  user: User;
};

const zones = [
  "Asia/Kolkata",
  "America/New_York",
  "Europe/London",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
  );

  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { saveAuth } = useAuth();

  async function submit(e: FormEvent) {
    e.preventDefault();

    setError("");

    try {
      const result = await api<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          timezone,
        }),
      });

      saveAuth(result.token, result.user);

      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Registration failed"
      );
    }
  }

  return (
    <section className="auth-card">
      <h1>Create account</h1>

      <p>Your timezone determines what counts as a day.</p>

      <form onSubmit={submit}>
        <label>
          Email

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label>
          Password

          <input
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        <label>
          Timezone

          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            required
          >
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>

        {error && <p className="error">{error}</p>}

        <button type="submit">
          Create account
        </button>
      </form>

      <p>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </section>
  );
}