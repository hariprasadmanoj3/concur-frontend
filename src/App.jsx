import { useEffect, useState } from "react";
import { loginWithPassword } from "./services/api";
import Dashboard from "./components/Dashboard";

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
    <div style={{ backgroundColor: "#f4f4f4", minHeight: "100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
      <h1>SAP Concur Invoice Portal</h1>

      <input
        placeholder="Username"
        value={form.username}
        onChange={e => setForm({ ...form, username: e.target.value })}
        style={{ padding: 10, width: 300, marginBottom: 10 }}
      />
      <input
        placeholder="Password"
        type="password"
        value={form.password}
        onChange={e => setForm({ ...form, password: e.target.value })}
        style={{ padding: 10, width: 300, marginBottom: 10 }}
      />

      <button onClick={handleLogin}
        style={{ padding:"12px 32px", fontSize:16, cursor:"pointer", background:"#0070f3", color:"#fff", border:"none", borderRadius:8 }}>
        Login
      </button>

      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );

  return (
    <div style={{ backgroundColor: "#f4f4f4", minHeight: "100vh" }}>
      <Dashboard userId={userId} />
    </div>
  );
}