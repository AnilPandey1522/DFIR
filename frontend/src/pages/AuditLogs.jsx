import React from 'react';

function AuditLogs() {
  return (
    <div style={{ padding: '40px', color: 'white' }}>
      <h1 style={{ color: '#38bdf8' }}>📜 System Audit Trail</h1>
      <p style={{ color: '#94a3b8' }}>Immutable record of all investigator actions and system events.</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px', background: '#1e293b', borderRadius: '8px', overflow: 'hidden' }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '1px solid #334155', color: '#64748b' }}>
            <th style={{ padding: '15px' }}>Timestamp</th>
            <th style={{ padding: '15px' }}>Action</th>
            <th style={{ padding: '15px' }}>User</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ padding: '15px', fontSize: '13px' }}>2026-02-17 21:05:12</td>
            <td style={{ padding: '15px', color: '#22c55e' }}>Login Successful</td>
            <td style={{ padding: '15px' }}>Investigator_Admin</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
export default AuditLogs;