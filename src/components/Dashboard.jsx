import { useState, useEffect } from "react";
import { getClusters, getAccounts, getProjects, getEmployees, getTRFs, getInvoices, getReceiptUrl } from "../services/api";

const Select = ({ label, options, value, onChange, labelKey = "name", valueKey = "code" }) => (
  <div style={{ marginBottom: 16 }}>
    <label style={{ display:"block", fontWeight:"bold", marginBottom:4 }}>{label}</label>
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ padding:"8px 12px", fontSize:14, width:280, borderRadius:6 }}>
      <option value="">-- Select {label} --</option>
      {options.map(o => (
        <option key={o[valueKey]} value={o[valueKey]}>{o[labelKey]}</option>
      ))}
    </select>
  </div>
);

export default function Dashboard({ userId }) {
  const [clusters,   setClusters]   = useState([]);
  const [accounts,   setAccounts]   = useState([]);
  const [projects,   setProjects]   = useState([]);
  const [employees,  setEmployees]  = useState([]);
  const [trfs,       setTRFs]       = useState([]);
  const [invoices,   setInvoices]   = useState(null);

  const [cluster,  setCluster]  = useState("");
  const [account,  setAccount]  = useState("");
  const [project,  setProject]  = useState("");
  const [employee, setEmployee] = useState("");
  const [trf,      setTRF]      = useState("");

  // Load clusters on mount
  useEffect(() => {
    getClusters(userId).then(setClusters);
  }, [userId]);

  // Cascade: cluster → accounts
  useEffect(() => {
    if (!cluster) return;
    setAccount(""); setProject(""); setEmployee(""); setTRF(""); setInvoices(null);
    getAccounts(userId, cluster).then(setAccounts);
  }, [cluster]);

  // Cascade: account → projects
  useEffect(() => {
    if (!account) return;
    setProject(""); setEmployee(""); setTRF(""); setInvoices(null);
    getProjects(userId, cluster, account).then(setProjects);
  }, [account]);

  // Cascade: project → employees
  useEffect(() => {
    if (!project) return;
    setEmployee(""); setTRF(""); setInvoices(null);
    getEmployees(userId, cluster, account, project).then(setEmployees);
  }, [project]);

  // Cascade: employee → TRFs
  useEffect(() => {
    if (!employee) return;
    setTRF(""); setInvoices(null);
    getTRFs(userId, cluster, account, project, employee).then(setTRFs);
  }, [employee]);

  // Cascade: TRF → invoices
  useEffect(() => {
    if (!trf) return;
    getInvoices(userId, trf).then(setInvoices);
  }, [trf]);

  const handleDownload = async (reportId) => {
    const url = await getReceiptUrl(userId, reportId);
    window.open(url, "_blank");
  };

  const InvoiceSection = ({ title, entries }) => {
    if (!entries || entries.length === 0) return null;
    return (
      <div style={{ marginBottom: 24 }}>
        <h4 style={{ borderBottom:"2px solid #0070f3", paddingBottom:4 }}>{title}</h4>
        <table border="1" cellPadding="8"
          style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
          <thead style={{ background:"#f5f5f5" }}>
            <tr>
              <th>Type</th><th>Payment</th><th>Vendor</th>
              <th>Amount</th><th>Date</th><th>Receipt</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.id}>
                <td>{e.type}</td>
                <td>{e.payment}</td>
                <td>{e.vendor || "—"}</td>
                <td>{e.amount} {e.currency}</td>
                <td>{e.date?.split("T")[0]}</td>
                <td>
                  {e.has_image
                    ? <button onClick={() => handleDownload(trf)}
                        style={{ cursor:"pointer", color:"#0070f3", background:"none", border:"none", textDecoration:"underline" }}>
                        Download
                      </button>
                    : "No receipt"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div style={{ padding: 32, maxWidth: 1000, margin:"0 auto" }}>
      <h2>📄 Concur Invoice Portal</h2>

      {/* Cascading Dropdowns */}
      <div style={{ background:"#f9f9f9", padding:24, borderRadius:8, marginBottom:32 }}>
        <Select label="Cluster"   options={clusters}  value={cluster}  onChange={setCluster} />
        {cluster  && <Select label="Account"  options={accounts}  value={account}  onChange={setAccount} />}
        {account  && <Select label="Project"  options={projects}  value={project}  onChange={setProject} />}
        {project  && <Select label="Employee" options={employees} value={employee} onChange={setEmployee}
                       labelKey="name" valueKey="login_id" />}
        {employee && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ display:"block", fontWeight:"bold", marginBottom:4 }}>TRF</label>
            <select value={trf} onChange={e => setTRF(e.target.value)}
              style={{ padding:"8px 12px", fontSize:14, width:280, borderRadius:6 }}>
              <option value="">-- Select TRF --</option>
              {trfs.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} | {t.total} {t.currency} | {t.status}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Invoice Sections */}
      {invoices && (
        <div>
          <h3>Invoices for TRF: {trf}</h3>
          <InvoiceSection title="✈️ Air Ticket (CTA / BTA)"        entries={invoices.air_ticket} />
          <InvoiceSection title="🏨 Hotel (Commercial Card / Citi Virtual)" entries={invoices.hotel} />
          <InvoiceSection title="🚕 Taxi / Cab"                    entries={invoices.taxi} />
          <InvoiceSection title="📋 Other"                         entries={invoices.other} />
          {Object.values(invoices).every(v => v.length === 0) &&
            <p>No invoice entries found for this TRF.</p>}
        </div>
      )}
    </div>
  );
}