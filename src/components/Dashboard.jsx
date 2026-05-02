import { useState, useEffect, useRef } from "react";
import { getTRFsGrouped, getAccountProjectList, getInvoices, getEntryReceiptUrl } from "../services/api";

export default function Dashboard({ userId }) {
  const ACCOUNT_PROJECT_LIST_ID = "a013a2ba-55e8-fb40-be3d-05192704c2d7";
  const [grouped, setGrouped] = useState([]);
  const [groupedLoading, setGroupedLoading] = useState(false);
  const [groupedError, setGroupedError] = useState("");
  const [accountProjectList, setAccountProjectList] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [listPage, setListPage] = useState(1);
  const [listHasMore, setListHasMore] = useState(true);
  const [selectedTrf, setSelectedTrf] = useState(null);
  const [invoices, setInvoices] = useState(null);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [invoicesError, setInvoicesError] = useState("");
  const invoiceRef = useRef(null);
  const safeInvoices = invoices || { air_ticket: [], hotel: [], taxi: [], other: [] };

  const formatApiError = (err) => {
    const status = err?.response?.status;
    const data = err?.response?.data;
    const message = data?.error || data?.Message || err?.message || "Request failed";
    return status ? `${status}: ${message}` : message;
  };

  useEffect(() => {
    setGroupedLoading(true);
    setGroupedError("");
    getTRFsGrouped(userId)
      .then(setGrouped)
      .catch((err) => setGroupedError(formatApiError(err)))
      .finally(() => setGroupedLoading(false));
  }, [userId]);

  useEffect(() => {
    setListLoading(true);
    setListError("");
    getAccountProjectList(userId, ACCOUNT_PROJECT_LIST_ID, { page: 1, max_pages: 1 })
      .then((data) => {
        setAccountProjectList(data);
        setListPage(1);
        setListHasMore(true);
      })
      .catch((err) => setListError(formatApiError(err)))
      .finally(() => setListLoading(false));
  }, [userId]);

  const handleLoadMoreList = async () => {
    if (listLoading || !listHasMore) return;
    const nextPage = listPage + 1;
    setListLoading(true);
    setListError("");
    try {
      const data = await getAccountProjectList(userId, ACCOUNT_PROJECT_LIST_ID, { page: nextPage, max_pages: 1 });
      if (!data || data.length === 0) {
        setListHasMore(false);
        return;
      }

      const merged = [...accountProjectList];
      const indexByAccount = new Map(merged.map((a, i) => [a.account_number, i]));

      data.forEach((account) => {
        const existingIndex = indexByAccount.get(account.account_number);
        if (existingIndex === undefined) {
          merged.push(account);
          indexByAccount.set(account.account_number, merged.length - 1);
        } else {
          const existing = merged[existingIndex];
          const codes = new Set(existing.projects.map((p) => p.code));
          account.projects.forEach((p) => {
            if (!codes.has(p.code)) {
              existing.projects.push(p);
              codes.add(p.code);
            }
          });
        }
      });

      setAccountProjectList(merged);
      setListPage(nextPage);
    } catch (err) {
      setListError(formatApiError(err));
    } finally {
      setListLoading(false);
    }
  };

  const handleDownload = async (entryId) => {
    // Open the tab immediately to avoid popup blocking after async work.
    const popup = window.open("", "_blank");
    try {
      const url = await getEntryReceiptUrl(userId, entryId);
      if (popup) {
        popup.location = url;
      } else {
        window.open(url, "_blank");
      }
    } catch (err) {
      if (popup) {
        popup.close();
      }
      console.error("Receipt download failed", err);
      alert("Failed to open receipt. Please try again.");
    }
  };

  const InvoiceSection = ({ title, entries }) => {
    if (!entries || entries.length === 0) return null;
    return (
      <div style={{ marginBottom: 24 }}>
        <h4>{title}</h4>
        <table className="invoice-table">
          <thead>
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
                    ? <button className="download-link" onClick={() => handleDownload(e.id)}>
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

  const handleSelectTrf = async (trf) => {
    setSelectedTrf(trf);
    setInvoices(null);
    setInvoicesError("");
    setInvoicesLoading(true);
    try {
      const data = await getInvoices(userId, trf.id, trf.employee_login);
      setInvoices(data);
    } catch (err) {
      setInvoicesError(formatApiError(err));
    } finally {
      setInvoicesLoading(false);
      if (invoiceRef.current) {
        invoiceRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <div className="dashboard-shell">
      <section className="hero">
        <h2 className="hero-title">Concur Invoice Portal</h2>
        <p className="hero-subtitle">Track report activity, open receipts, and monitor spend entries in one place.</p>
      </section>

      <div className="grid-layout">
        <section className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Browse by Cluster and Account</h3>
            <span className="pill">TRF feed</span>
          </div>
          {groupedLoading && <div style={{ color: "#666" }}>Loading TRFs…</div>}
          {groupedError && <div style={{ color: "#b00020" }}>TRF load failed: {groupedError}</div>}
          {grouped.map(cluster => (
            <div key={cluster.cluster_code} className="cluster-card">
              <div className="cluster-title">
                {cluster.cluster_name} ({cluster.cluster_code})
              </div>
              {cluster.accounts.map(account => (
                <div key={account.account_code} className="account-block">
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>
                    {account.account_name} ({account.account_code})
                  </div>
                  {account.trfs.length === 0 && (
                    <div className="trf-meta">No TRFs</div>
                  )}
                  {account.trfs.map(t => (
                    <div key={t.id}>
                      <button
                        type="button"
                        className="trf-button"
                        onClick={() => handleSelectTrf(t)}
                      >
                        {t.name} | {t.total} {t.currency} | {t.status} | {t.id}
                      </button>
                      <div className="trf-meta">
                        {t.project_name ? `Project: ${t.project_name}` : ""}
                        {t.employee_name ? ` | Employee: ${t.employee_name}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Account and Project List</h3>
            <span className="pill">Reference</span>
          </div>
          {listLoading && <div style={{ color: "#666" }}>Loading list items…</div>}
          {listError && <div style={{ color: "#b00020" }}>List load failed: {listError}</div>}
          {!listLoading && accountProjectList.length === 0 && (
            <div style={{ color: "#666" }}>No list items found.</div>
          )}
          {accountProjectList.map(account => (
            <div key={account.account_number} className="list-row">
              <div className="list-row-title">
                {account.account_number}{account.account_name ? ` - ${account.account_name}` : ""}
              </div>
              {account.projects.map(project => (
                <div key={project.code} style={{ color: "#5f666c" }}>
                  {project.code} | {project.text}
                </div>
              ))}
            </div>
          ))}
          {accountProjectList.length > 0 && listHasMore && (
            <button
              onClick={handleLoadMoreList}
              disabled={listLoading}
              className="load-more"
            >
              {listLoading ? "Loading…" : "Load more"}
            </button>
          )}
        </section>
      </div>

      {(invoicesLoading || invoicesError || (invoices && selectedTrf)) && (
        <section ref={invoiceRef} className="invoice-panel">
          <h3 className="invoice-title">Invoices for TRF (Report ID): {selectedTrf.id}</h3>
          {invoicesLoading && <div style={{ color: "#666" }}>Loading invoices…</div>}
          {invoicesError && <div style={{ color: "#b00020" }}>Invoice load failed: {invoicesError}</div>}
          <InvoiceSection title="Air Ticket (CTA / BTA)" entries={safeInvoices.air_ticket} />
          <InvoiceSection title="Hotel (Commercial Card / Citi Virtual)" entries={safeInvoices.hotel} />
          <InvoiceSection title="Taxi / Cab" entries={safeInvoices.taxi} />
          <InvoiceSection title="Other" entries={safeInvoices.other} />
          {!invoicesLoading && !invoicesError && Object.values(safeInvoices).every(v => v.length === 0) &&
            <p>No invoice entries found for this TRF.</p>}
        </section>
      )}
    </div>
  );
}