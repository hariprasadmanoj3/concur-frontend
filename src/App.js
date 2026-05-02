import { useEffect, useState } from "react";
import Dashboard from "./components/Dashboard";

export default function App() {
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const id = localStorage.getItem("concur_user_id");
    setUserId(id);
  }, []);

  if (!userId) return <div>Please login first.</div>;

  return (
    <div style={{ backgroundColor: "#f4f4f4", minHeight: "100vh" }}>
      <Dashboard userId={userId} />
    </div>
  );
}