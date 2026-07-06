import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:5000';

function Dashboard() {
  const [stats, setStats] = useState({ total_students: 0, present_today: 0, absent_today: 0, checked_out: 0, not_marked: 0 });
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    loadStats();
    loadRecent();
  }, []);

  const loadStats = async () => {
    try {
      const res = await axios.get(`${API_URL}/stats`);
      setStats(res.data);
    } catch (e) {}
  };

  const loadRecent = async () => {
    try {
      const res = await axios.get(`${API_URL}/attendance`);
      setRecent(res.data.slice(0, 8));
    } catch (e) {}
  };

  const markAllAbsent = async () => {
    try {
      const res = await axios.post(`${API_URL}/mark-absent`);
      alert(res.data.message);
      loadStats();
    } catch (e) {}
  };

  const formatTime = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const statCards = [
    { label: 'Total Students', value: stats.total_students, icon: '👥', color: 'blue' },
    { label: 'Present Today', value: stats.present_today, icon: '✅', color: 'green' },
    { label: 'Absent Today', value: stats.absent_today, icon: '❌', color: 'red' },
    { label: 'Checked Out', value: stats.checked_out, icon: '🚪', color: 'orange' },
    { label: 'Not Marked', value: stats.not_marked, icon: '⏳', color: 'gray' },
  ];

  return (
    <div>
      <div className="stats-grid">
        {statCards.map((s, i) => (
          <div key={i} className="stat-card">
            <div className={`stat-icon ${s.color}`}>{s.icon}</div>
            <div className="stat-info">
              <h3>{s.value}</h3>
              <p>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2>📋 Recent Activity</h2>
            <button className="btn btn-secondary" onClick={loadRecent}>🔄 Refresh</button>
          </div>
          <div className="recent-list">
            {recent.length === 0 ? (
              <p style={{ color: '#718096', textAlign: 'center', padding: '20px' }}>No activity today</p>
            ) : recent.map((r, i) => (
              <div key={i} className="recent-item">
                <div className="recent-avatar">{r.name.charAt(0).toUpperCase()}</div>
                <div className="recent-info">
                  <div className="recent-name">{r.name}</div>
                  <div className="recent-time">
                    In: {formatTime(r.check_in)} {r.check_out ? `| Out: ${formatTime(r.check_out)}` : ''}
                  </div>
                </div>
                <span className={`badge badge-${r.status === 'present' ? 'present' : r.check_out ? 'checkout' : 'absent'}`}>
                  {r.status === 'present' && !r.check_out ? 'Present' : r.check_out ? 'Checked Out' : 'Absent'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>⚡ Quick Actions</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ padding: '16px', background: '#f0fff4', borderRadius: '10px', border: '1px solid #48bb78' }}>
              <p style={{ fontWeight: 600, color: '#22543d', marginBottom: '6px' }}>📊 Today's Summary</p>
              <p style={{ color: '#2f855a', fontSize: '0.9em' }}>
                {stats.present_today} present out of {stats.total_students} students
                ({stats.total_students > 0 ? Math.round((stats.present_today / stats.total_students) * 100) : 0}% attendance)
              </p>
            </div>
            <div style={{ padding: '16px', background: '#fff5f5', borderRadius: '10px', border: '1px solid #f56565' }}>
              <p style={{ fontWeight: 600, color: '#742a2a', marginBottom: '8px' }}>🚨 Mark Absent</p>
              <p style={{ color: '#c53030', fontSize: '0.85em', marginBottom: '10px' }}>
                Mark all students who haven't checked in today as absent
              </p>
              <button className="btn btn-danger" onClick={markAllAbsent}>
                ❌ Mark Remaining Absent
              </button>
            </div>
            <div style={{ padding: '16px', background: '#f7f8ff', borderRadius: '10px', border: '1px solid #667eea' }}>
              <p style={{ fontWeight: 600, color: '#1a202c', marginBottom: '6px' }}>ℹ️ How It Works</p>
              <ul style={{ color: '#4a5568', fontSize: '0.85em', paddingLeft: '16px', lineHeight: '1.8' }}>
                <li>Check In → Student marked <strong>Present</strong></li>
                <li>Check Out → Student marked <strong>Absent</strong> (left early)</li>
                <li>No scan → Can be marked <strong>Absent</strong> manually</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
