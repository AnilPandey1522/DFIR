import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from "react-router-dom";

const API_URL = 'http://127.0.0.1:8001';

export default function Dashboard() {
  const [cases, setCases] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => { fetchCases(); }, []);

  const fetchCases = () => {
    axios.get(`${API_URL}/cases/`)
      .then(res => setCases(res.data))
      .catch(err => console.error("Database connection failed:", err));
  };

  const handleCreateCase = (e) => {
    e.preventDefault();
    axios.post(`${API_URL}/cases/`, { title, description, status: "active" })
      .then(() => {
        setTitle(""); 
        setDescription("");
        fetchCases(); // Refresh list after adding
      })
      .catch(err => alert("Error initializing case volume."));
  };

  const toggleStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === "active" ? "closed" : "active";
    // Find the current case data to avoid overwriting with "updated"
    const originalCase = cases.find(c => c.id === id);
    try {
      await axios.put(`${API_URL}/cases/${id}`, { 
        ...originalCase, 
        status: nextStatus 
      });
      fetchCases();
    } catch (err) { 
        alert("Check if PUT route is active in backend!"); 
    }
  };

  const filteredCases = cases.filter(c => 
    c.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.id.toString().includes(searchTerm)
  );

  return (
    <div style={{ padding: "20px", maxWidth: "1400px", margin: "0 auto" }}>
      
      {/* 1. TOP METRICS BAR */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px", marginBottom: "40px" }}>
        <MetricCard label="Active Inquiries" value={cases.filter(c => c.status !== 'closed').length} icon="📡" />
        <MetricCard label="Total Evidence" value={cases.reduce((a,b) => a + (b.evidence?.length || 0), 0)} icon="💾" />
        <MetricCard label="Integrity Status" value="100%" icon="🔒" />
        <MetricCard label="System Load" value="Normal" icon="📊" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: "40px" }}>
        
        {/* 2. CASE REPOSITORY */}
        <section>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px", alignItems: 'center' }}>
            <h2 style={{ margin: 0, color: 'white' }}>Case Repository</h2>
            <input 
              type="text" 
              placeholder="🔍 Search Case ID or Title..." 
              onChange={(e) => setSearchTerm(e.target.value)}
              style={searchStyle}
            />
          </div>

          <div style={{ display: "grid", gap: "15px" }}>
            {filteredCases.map(c => (
              <div key={c.id} style={caseCardStyle}>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: "12px", color: "#38bdf8", fontWeight: 'bold' }}>
                    #{c.id.toString().padStart(4, '0')}
                  </span>
                  <h3 style={{ margin: "5px 0", color: 'white' }}>{c.title}</h3>
                  <p style={{ color: "#94a3b8", fontSize: "14px", margin: 0 }}>{c.description}</p>
                </div>
                
                <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: "10px", alignItems: 'flex-end' }}>
                  <button onClick={() => toggleStatus(c.id, c.status)} style={statusBtn(c.status)}>
                    {c.status.toUpperCase()}
                  </button>
                  <Link to={`/cases/${c.id}`} style={actionBtn}>Manage Evidence →</Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. INTAKE FORM */}
        <aside style={sidebarStyle}>
          <h3 style={{ marginTop: 0, color: 'white' }}>Case Ingestion</h3>
          <p style={{ fontSize: "12px", color: "#94a3b8" }}>Create a new secure container for digital assets.</p>
          <hr style={{ borderColor: "#334155", margin: "20px 0" }} />
          <form onSubmit={handleCreateCase}>
            <label style={labelStyle}>Incident Title</label>
            <input 
                type="text" 
                style={inputStyle} 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                placeholder="e.g. Operation Nightfall"
                required
            />
            <label style={labelStyle}>Preliminary Notes</label>
            <textarea 
                style={{ ...inputStyle, height: "100px", resize: 'none' }} 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                placeholder="Initial notes..."
                required
            />
            <button type="submit" style={submitBtn}>Initialize Secure Case</button>
          </form>
        </aside>
      </div>
    </div>
  );
}

// STYLES & SUB-COMPONENTS
const MetricCard = ({ label, value, icon }) => (
  <div style={{ background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155" }}>
    <div style={{ fontSize: "24px", marginBottom: "10px" }}>{icon}</div>
    <div style={{ fontSize: "11px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: '1px' }}>{label}</div>
    <div style={{ fontSize: "24px", fontWeight: "bold", color: 'white' }}>{value}</div>
  </div>
);

const caseCardStyle = {
  background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155",
  display: "flex", justifyContent: "space-between", alignItems: "center"
};

const searchStyle = {
  background: "#0f172a", border: "1px solid #334155", color: "white", padding: "10px 20px", borderRadius: "30px", width: "300px", outline: 'none'
};

const sidebarStyle = {
  background: "#1e293b", padding: "30px", borderRadius: "12px", border: "1px solid #334155", height: "fit-content", position: 'sticky', top: '20px'
};

const statusBtn = (status) => ({
  backgroundColor: status === "active" ? "rgba(6, 95, 70, 0.2)" : "rgba(127, 29, 29, 0.2)",
  color: status === "active" ? "#34d399" : "#f87171",
  border: `1px solid ${status === "active" ? "#34d399" : "#f87171"}`, 
  padding: "5px 15px", borderRadius: "20px", fontSize: "10px", cursor: "pointer", fontWeight: "bold"
});

const actionBtn = { color: "#38bdf8", textDecoration: "none", fontSize: "14px", fontWeight: "bold" };
const inputStyle = { width: "100%", background: "#0f172a", border: "1px solid #334155", padding: "12px", borderRadius: "8px", color: "white", marginBottom: "15px", boxSizing: 'border-box' };
const labelStyle = { display: "block", fontSize: "11px", color: "#64748b", marginBottom: "5px", textTransform: "uppercase", fontWeight: 'bold' };
const submitBtn = { width: "100%", padding: "12px", background: "#38bdf8", color: "#0f172a", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" };