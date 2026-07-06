import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import MarkAttendance from './components/MarkAttendance';
import RegisterUser from './components/RegisterUser';
import ViewRecords from './components/ViewRecords';
import './App.css';

const navItems = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'checkin', icon: '✅', label: 'Check In' },
  { id: 'checkout', icon: '🚪', label: 'Check Out' },
  { id: 'register', icon: '👤', label: 'Register Student' },
  { id: 'records', icon: '📋', label: 'Attendance Records' },
];

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">🎯</span>
            {sidebarOpen && <span className="logo-text">AI Attendance</span>}
          </div>
          <button className="toggle-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </button>
          ))}
        </nav>
        {sidebarOpen && (
          <div className="sidebar-footer">
            <p>AI Face Recognition</p>
            <p>v2.0</p>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className="topbar">
          <div className="topbar-left">
            <h2>{navItems.find(n => n.id === activePage)?.icon} {navItems.find(n => n.id === activePage)?.label}</h2>
          </div>
          <div className="topbar-right">
            <span className="date-badge">📅 {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </div>

        <div className="page-content">
          {activePage === 'dashboard' && <Dashboard />}
          {activePage === 'checkin' && <MarkAttendance action="checkin" />}
          {activePage === 'checkout' && <MarkAttendance action="checkout" />}
          {activePage === 'register' && <RegisterUser />}
          {activePage === 'records' && <ViewRecords />}
        </div>
      </main>
    </div>
  );
}

export default App;
