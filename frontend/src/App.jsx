import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, Outlet } from "react-router-dom";

const API_URL = 'http://127.0.0.1:8001';

/**
 * MAIN LAYOUT COMPONENT: App
 * This acts strictly as the persistent shell (Sidebar + Health Ticker).
 * It DOES NOT import Dashboard; the routing is handled in main.jsx.
 */
function App() {
  const location = useLocation();
  const [latency, setLatency] = useState(0);

  // System Health Ticker Logic
  useEffect(() => {
    const interval = setInterval(() => {
      const start = Date.now();
      axios.get(`${API_URL}/cases/`).then(() => {
        setLatency(Date.now() - start);
      }).catch(() => setLatency(null));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0f172a', color: 'white' }}>
      
      {/* PERSISTENT SIDEBAR */}
      <nav style={sidebarStyle}>
        <div style={logoStyle}>⚖️ FORENSIC-OS</div>
        
        <Link to="/" style={navLinkStyle}>
          <div style={location.pathname === "/" ? navItemActive : navItem}>📂 Cases</div>
        </Link>

        <Link to="/search" style={navLinkStyle}>
          <div style={location.pathname === "/search" ? navItemActive : navItem}>🔍 Global Search</div>
        </Link>

        <Link to="/audit" style={navLinkStyle}>
          <div style={location.pathname === "/audit" ? navItemActive : navItem}>📜 Audit Logs</div>
        </Link>

        {/* HEALTH TICKER */}
        <div style={systemStatusStyle}>
            <div style={{ marginBottom: '10px', color: '#38bdf8', fontWeight: 'bold', fontSize: '10px' }}>SYSTEM HEALTH</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span>DB Status:</span>
                <span style={{color: '#22c55e'}}>Online</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Latency:</span>
                <span>{latency ? `${latency}ms` : '---'}</span>
            </div>
            <div style={tickerContainer}>
                <div style={tickerText}>SYSTEM STABLE // ENCRYPTION ACTIVE // VOLUMES MOUNTED...</div>
            </div>
        </div>
      </nav>

      {/* DYNAMIC CONTENT AREA */}
      <main style={{ flex: 1, padding: '40px', marginLeft: '240px', overflowY: 'auto' }}>
        {/* CRITICAL: The Outlet is where Dashboard.jsx, Search.jsx, 
            or AuditLogs.jsx will appear based on the URL. 
        */}
        <Outlet />
      </main>
    </div>
  );
}

// --- STYLING ---
const sidebarStyle = { width: '240px', background: '#020617', borderRight: '1px solid #1e293b', display: 'flex', flexDirection: 'column', padding: '20px 0', position: 'fixed', height: '100vh', zIndex: 100 };
const logoStyle = { padding: '0 25px 40px', fontSize: '18px', fontWeight: 'bold', color: '#38bdf8', letterSpacing: '1px' };
const navLinkStyle = { textDecoration: 'none', color: 'inherit' };
const navItem = { padding: '12px 25px', color: '#94a3b8', fontSize: '14px', cursor: 'pointer', transition: '0.2s' };
const navItemActive = { ...navItem, color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', borderLeft: '4px solid #38bdf8' };
const systemStatusStyle = { marginTop: 'auto', padding: '20px', fontSize: '11px', color: '#64748b', borderTop: '1px solid #1e293b', background: '#010409' };
const tickerContainer = { marginTop: '15px', background: '#0f172a', padding: '5px', overflow: 'hidden', whiteSpace: 'nowrap', border: '1px solid #1e293b' };
const tickerText = { display: 'inline-block', fontSize: '9px', color: '#38bdf8', animation: 'marquee 10s linear infinite' };

// Marquee Animation
if (typeof document !== 'undefined') {
    const styleTag = document.createElement('style');
    styleTag.innerHTML = `@keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }`;
    document.head.appendChild(styleTag);
}

export default App;