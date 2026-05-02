import { useEffect, useState } from "react";
import { loginWithPassword } from "./services/api";
import Dashboard from "./components/Dashboard";
import "./App.css";

export default function App() {
  const [userId, setUserId] = useState(null);
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    const id = localStorage.getItem("concur_user_id");
    if (id) setUserId(id);
  }, []);

  const handleLogin = async () => {
    setError("");
    try {
      const res = await loginWithPassword(form.username, form.password);
      localStorage.setItem("concur_user_id", res.user_id);
      setUserId(res.user_id);
    } catch (e) {
      setError("Login failed. Check username/password.");
    }
  };

  if (!userId) return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="brand">Concur<span>View</span></div>
      </header>
      <main className="app-body">
        <div className="login-card">
          <h1 className="login-title">Invoice Portal</h1>
          <p className="login-subtitle">Sign in to view expense receipts and report details.</p>
          <div className="field-group">
            <input
              placeholder="Username"
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
            />
            <input
              placeholder="Password"
              type="password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button className="cta-button" onClick={handleLogin}>Login</button>
          {error && <div className="login-error">{error}</div>}
        </div>
      </main>
    </div>
  );

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="brand">Concur<span>View</span></div>
      </header>
      <main className="app-body">
        <Dashboard userId={userId} />
      </main>
    </div>
  );
}