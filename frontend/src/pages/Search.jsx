import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from "react-router-dom";

const API_URL = 'http://127.0.0.1:8001';

function Search() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [allCases, setAllCases] = useState([]);

  // Fetch all cases once to search through them locally
  useEffect(() => {
    axios.get(`${API_URL}/cases/`)
      .then(res => setAllCases(res.data))
      .catch(err => console.error("Search fetch failed", err));
  }, []);

  const handleSearch = (e) => {
    const val = e.target.value.toLowerCase();
    setQuery(val);
    
    if (val.length > 1) {
      const filtered = allCases.filter(c => 
        c.title.toLowerCase().includes(val) || 
        c.description.toLowerCase().includes(val) ||
        c.id.toString().includes(val)
      );
      setResults(filtered);
    } else {
      setResults([]);
    }
  };

  return (
    <div style={{ padding: '40px', color: 'white' }}>
      <header style={{ marginBottom: '40px' }}>
        <h1 style={{ color: '#38bdf8', margin: '0 0 10px 0' }}>🔍 Global Forensic Search</h1>
        <p style={{ color: '#94a3b8' }}>Search across titles, IDs, and case descriptions.</p>
      </header>

      <input 
        type="text" 
        placeholder="Enter keyword, Case ID, or suspect name..." 
        style={searchBarStyle}
        value={query}
        onChange={handleSearch}
        autoFocus
      />

      <div style={{ marginTop: '30px' }}>
        {results.length > 0 ? (
          results.map(res => (
            <Link to={`/cases/${res.id}`} key={res.id} style={{ textDecoration: 'none' }}>
              <div style={resultCardStyle}>
                <div style={{ color: '#38bdf8', fontSize: '12px', fontWeight: 'bold' }}>MATCH FOUND: CASE #{res.id}</div>
                <div style={{ fontSize: '18px', margin: '5px 0' }}>{res.title}</div>
                <div style={{ color: '#94a3b8', fontSize: '14px' }}>{res.description.substring(0, 100)}...</div>
              </div>
            </Link>
          ))
        ) : query.length > 1 ? (
          <div style={{ color: '#64748b', textAlign: 'center', marginTop: '50px' }}>
            No forensic matches found for "{query}"
          </div>
        ) : (
          <div style={{ color: '#334155', textAlign: 'center', marginTop: '50px' }}>
            Awaiting input for deep-scan...
          </div>
        )}
      </div>
    </div>
  );
}

// STYLES
const searchBarStyle = {
  width: '100%',
  background: '#1e293b',
  border: '2px solid #38bdf8',
  padding: '20px',
  borderRadius: '12px',
  color: 'white',
  fontSize: '18px',
  outline: 'none',
  boxShadow: '0 0 15px rgba(56, 189, 248, 0.2)'
};

const resultCardStyle = {
  background: '#1e293b',
  padding: '20px',
  borderRadius: '8px',
  marginBottom: '15px',
  border: '1px solid #334155',
  transition: '0.2s',
  cursor: 'pointer'
};

export default Search;