import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from "react-router-dom"; 

import './index.css'; 

// Ensure these paths match your folder structure exactly
import App from './App.jsx';
import Dashboard from './pages/Dashboard.jsx'; 
import CaseDetails from './pages/CaseDetails.jsx'; 
import Search from './pages/Search.jsx'; 
import AuditLogs from './pages/AuditLogs.jsx'; 

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Main Layout Shell */}
        <Route path="/" element={<App />}>
          {/* Dashboard is the default content */}
          <Route index element={<Dashboard />} />
          <Route path="search" element={<Search />} />
          <Route path="audit" element={<AuditLogs />} />
        </Route>

        {/* Case Detail is usually its own full-page view */}
        <Route path="/cases/:id" element={<CaseDetails />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);