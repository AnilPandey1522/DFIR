import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = "http://127.0.0.1:8001";

function CaseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");

  // --- CHAIN OF CUSTODY & TRIAGE STATES ---
  const [viewingHistory, setViewingHistory] = useState(null);
  const [cocLogs, setCocLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const fetchCaseDetails = () => {
    axios.get(`${API_URL}/cases/${id}`)
      .then((response) => {
        setCaseData(response.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Forensic API connection error:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCaseDetails();
  }, [id]);

  const handleUpload = () => {
    if (!file) return alert("Select a digital artifact first!");
    const formData = new FormData();
    formData.append("file", file);
    setUploading(true);

    // This route should trigger the SHA-256 hashing and triage logic in your backend
    axios.post(`${API_URL}/evidence/${id}/upload`, formData)
    .then(() => {
      setFile(null);
      setUploading(false);
      fetchCaseDetails(); 
    })
    .catch((err) => {
      console.error("Upload failed:", err);
      setUploading(false);
      alert("Integrity Check Failed: Could not ingest evidence.");
    });
  };

  const verifyIntegrity = (evidenceId) => {
    axios.post(`${API_URL}/evidence/${evidenceId}/verify`)
      .then((res) => {
        const { status, message } = res.data;
        alert(status === "match" ? `✅ INTEGRITY VERIFIED: ${message}` : `⚠️ TAMPER ALERT: ${message}`);
        fetchCaseDetails();
      })
      .catch(() => alert("❌ Integrity Service Offline"));
  };

  // Helper to detect suspicious files (Frontend Triage Logic)
  const getTriageStatus = (fileName) => {
    const suspicious = ['.exe', '.sh', '.bat', '.crypt', '.dll'];
    const isSuspicious = suspicious.some(ext => fileName.toLowerCase().endsWith(ext));
    return isSuspicious ? "SUSPICIOUS" : "CLEAR";
  };

  const fetchCoC = (evidence) => {
    setViewingHistory(evidence);
    setLoadingLogs(true);
    axios.get(`${API_URL}/evidence/${evidence.id}/coc`)
      .then((res) => {
        setCocLogs(res.data);
        setLoadingLogs(false);
      })
      .catch(() => {
        setCocLogs([]); 
        setLoadingLogs(false);
      });
  };

  if (loading) return <div style={loadingScreen}>Establishing Secure Forensic Tunnel...</div>;
  if (!caseData) return <div style={loadingScreen}>Error: Case Partition Not Found.</div>;

  return (
    <div style={{ padding: "30px", maxWidth: "1600px", margin: "0 auto", color: "white" }}>
      
      {/* HEADER SECTION */}
      <div style={headerContainer}>
        <div>
          <button onClick={() => navigate('/')} style={backBtnStyle}>← BACK TO REPOSITORY</button>
          <h1 style={{ margin: "10px 0", fontSize: "28px" }}>{caseData.title}</h1>
          <div style={{ display: "flex", gap: "10px" }}>
            <span style={caseIdBadge}>VOL_ID: {id}</span>
            <span style={statusBadge(caseData.status)}>{caseData.status?.toUpperCase()}</span>
          </div>
        </div>
        <button onClick={() => window.open(`${API_URL}/cases/${id}/report`)} style={reportBtn}>
          📋 Export Full Forensic Report
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: "30px" }}>
        
        {/* MAIN EVIDENCE PANEL */}
        <section>
          <div style={toolbarStyle}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Search Archive</label>
              <input 
                type="text" 
                placeholder="Name or SHA-256..." 
                style={inputStyle} 
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>New Acquisition</label>
              <div style={{ display: "flex", gap: "10px" }}>
                <input type="file" onChange={(e) => setFile(e.target.files[0])} style={{fontSize: '11px'}} />
                <button onClick={handleUpload} style={uploadBtn}>
                    {uploading ? "Hashing..." : "Secure Ingest"}
                </button>
              </div>
            </div>
          </div>

          <div style={tableWrapper}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={tableHeader}>
                <tr>
                  <th style={thStyle}>ARTIFACT NAME</th>
                  <th style={thStyle}>TRIAGE</th>
                  <th style={thStyle}>SHA-256 INTEGRITY</th>
                  <th style={thStyle}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {caseData.evidence?.map((ev) => (
                  <tr key={ev.id} style={trStyle}>
                    <td style={tdStyle}>
                       <span style={{marginRight: '10px'}}>📄</span>
                       {ev.file_name}
                    </td>
                    <td style={tdStyle}>
                        <span style={triageBadge(getTriageStatus(ev.file_name))}>
                            {getTriageStatus(ev.file_name)}
                        </span>
                    </td>
                    <td style={{ ...tdStyle, fontFamily: 'monospace', color: '#38bdf8', fontSize: '11px' }}>
                        {ev.sha256_hash || ev.md5_hash || "PENDING_HASH"}
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button onClick={() => verifyIntegrity(ev.id)} style={actionIconBtn("#059669")}>Verify</button>
                        <button onClick={() => fetchCoC(ev)} style={actionIconBtn("#475569")}>Chain</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* INVESTIGATION TIMELINE */}
        <aside>
          <div style={sidebarCard}>
            <h3 style={{ marginTop: 0 }}>Case Timeline (Irrevocable)</h3>
            <div style={timelineScroll}>
              {caseData.notes?.slice().reverse().map((note) => (
                <div key={note.id} style={noteBox}>
                  <small style={{ color: '#38bdf8' }}>{new Date(note.created_at).toLocaleString()}</small>
                  <p style={{ margin: '5px 0 0 0', fontSize: '13px' }}>{note.content}</p>
                </div>
              ))}
            </div>
            <textarea 
              style={noteInput} 
              placeholder="Enter forensic observation..."
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
            />
            <button onClick={() => {
                axios.post(`${API_URL}/cases/${id}/notes`, { content: noteContent })
                .then(() => { setNoteContent(""); fetchCaseDetails(); });
            }} style={noteBtn}>Commit Note</button>
          </div>
        </aside>
      </div>

      {/* --- MODAL: CHAIN OF CUSTODY --- */}
      {viewingHistory && (
        <div style={modalOverlay}>
            <div style={modalContent}>
                <h3>Chain of Custody: {viewingHistory.file_name}</h3>
                <div style={modalList}>
                    {cocLogs.map(log => (
                        <div key={log.id} style={logItem}>
                            <strong>{log.action}</strong>
                            <br/><small>{new Date(log.timestamp).toLocaleString()} - Custodian: {log.custodian}</small>
                        </div>
                    ))}
                </div>
                <button onClick={() => setViewingHistory(null)} style={closeBtn}>Close Audit Trail</button>
            </div>
        </div>
      )}
    </div>
  );
}

// --- NEW/UPDATED STYLES ---
const loadingScreen = { padding: "100px", textAlign: "center", color: "#38bdf8", fontSize: "20px", fontWeight: "bold" };
const headerContainer = { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "40px", borderBottom: "1px solid #1e293b", paddingBottom: "20px" };
const backBtnStyle = { background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: "12px", letterSpacing: '1px', fontWeight: 'bold' };
const caseIdBadge = { background: "#0f172a", border: "1px solid #334155", color: "#38bdf8", padding: "4px 10px", borderRadius: "4px", fontSize: "11px", fontWeight: "bold" };
const triageBadge = (status) => ({
    background: status === "SUSPICIOUS" ? "rgba(239, 68, 68, 0.1)" : "rgba(34, 197, 94, 0.1)",
    color: status === "SUSPICIOUS" ? "#ef4444" : "#22c55e",
    border: `1px solid ${status === "SUSPICIOUS" ? "#ef4444" : "#22c55e"}`,
    padding: "2px 8px", borderRadius: "10px", fontSize: "10px", fontWeight: "bold"
});
const statusBadge = (s) => ({ background: s === "active" ? "#065f46" : "#450a0a", color: "white", padding: "4px 10px", borderRadius: "4px", fontSize: "11px", fontWeight: "bold" });
const reportBtn = { background: "#38bdf8", color: "#0f172a", padding: "12px 20px", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" };
const toolbarStyle = { background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155", marginBottom: "20px", display: "flex", gap: "20px", alignItems: "flex-end" };
const labelStyle = { display: "block", fontSize: "11px", color: "#64748b", marginBottom: "5px", textTransform: "uppercase", fontWeight: "bold" };
const inputStyle = { width: "100%", background: "#0f172a", border: "1px solid #334155", padding: "10px", borderRadius: "8px", color: "white" };
const uploadBtn = { background: "#22c55e", color: "white", border: "none", padding: "10px 20px", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" };
const tableWrapper = { background: "#1e293b", borderRadius: "12px", border: "1px solid #334155", overflow: "hidden" };
const tableHeader = { background: "#0f172a", textAlign: "left", fontSize: "12px", color: "#64748b" };
const thStyle = { padding: "15px" };
const trStyle = { borderBottom: "1px solid #0f172a" };
const tdStyle = { padding: "15px", fontSize: "14px" };
const actionIconBtn = (bg) => ({ background: bg, border: 'none', color: 'white', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' });
const sidebarCard = { background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155" };
const timelineScroll = { height: "300px", overflowY: "auto", margin: "15px 0" };
const noteBox = { background: "#0f172a", padding: "15px", borderRadius: "8px", borderLeft: "4px solid #38bdf8", marginBottom: "10px" };
const noteInput = { width: "100%", height: "80px", background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", color: "white", padding: "10px", boxSizing: 'border-box' };
const noteBtn = { width: "100%", marginTop: "10px", padding: "12px", background: "#334155", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" };
const modalOverlay = { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center' };
const modalContent = { background: '#1e293b', padding: '30px', borderRadius: '12px', width: '500px', border: '1px solid #334155' };
const modalList = { maxHeight: '300px', overflowY: 'auto', margin: '20px 0' };
const logItem = { padding: '10px', borderBottom: '1px solid #334155' };
const closeBtn = { width: '100%', padding: '10px', background: '#38bdf8', color: '#0f172a', border: 'none', borderRadius: '8px', fontWeight: 'bold' };

export default CaseDetails;