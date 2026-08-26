import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <header>
        <Link to="/dashboard" className="brand">Habit Streaks</Link>
        {user && (
          <div className="header-user">
            <span>{user.email}</span>
            <small>{user.timezone}</small>
            <button className="secondary" onClick={() => { logout(); navigate("/login"); }}>Logout</button>
          </div>
        )}
      </header>
      <main>{children}</main>
    </div>
  );
}
