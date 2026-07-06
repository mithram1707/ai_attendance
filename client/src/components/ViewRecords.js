import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:5000';

function ViewRecords() {
  const [attendance, setAttendance] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeView, setActiveView] = useState('attendance');
  const [dateFilter, setDateFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    loadAttendance();
    loadUsers();
  }, []);

  const loadAttendance = async (date = '') => {
    try {
      const res = await axios.get(`${API_URL}/attendance${date ? `?date=${date}` : ''}`);
      setAttendance(res.data);
    } catch (e) {}
  };

  const loadUsers = async () => {
    try {
      const res = await axios.get(`${API_URL}/users`);
      setUsers(res.data);
    } catch (e) {}
  };

  const handleDateFilter = (e) => {
    setDateFilter(e.target.value);
    loadAttendance(e.target.value);
  };

  const formatTime = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const filteredAttendance = attendance.filter(r =>
    r.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    (r.roll_no && r.roll_no.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    (u.roll_no && u.roll_no.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  const presentCount = filteredAttendance.filter(r => r.status === 'present' && !r.check_out).length;
  const absentCount = filteredAttendance.filter(r => r.status === 'absent').length;
  const checkoutCount = filteredAttendance.filter(r => r.check_out).length;

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className={`btn ${activeView === 'attendance' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveView('attendance')}
            >
              📋 Attendance
            </button>
            <button
              className={`btn ${activeView === 'students' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveView('students')}
            >
              👥 Students
            </button>
          </div>
          <button className="btn btn-secondary" onClick={() => { loadAttendance(dateFilter); loadUsers(); }}>
            🔄 Refresh
          </button>
        </div>

        {/* Summary badges */}
        {activeView === 'attendance' && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
            <span className="badge badge-present">✅ Present: {presentCount}</span>
            <span className="badge badge-absent">❌ Absent: {absentCount}</span>
            <span className="badge badge-checkout">🚪 Checked Out: {checkoutCount}</span>
          </div>
        )}

        {/* Filters */}
        <div className="filter-bar">
          <input
            type="text"
            className="input-field"
            placeholder="🔍 Search by name or roll no..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            style={{ maxWidth: '280px', margin: 0 }}
          />
          {activeView === 'attendance' && (
            <input
              type="date"
              className="input-field"
              value={dateFilter}
              onChange={handleDateFilter}
              style={{ maxWidth: '180px', margin: 0 }}
            />
          )}
          {dateFilter && (
            <button className="btn btn-secondary" onClick={() => { setDateFilter(''); loadAttendance(''); }}>
              ✕ Clear
            </button>
          )}
        </div>

        {/* Attendance Table */}
        {activeView === 'attendance' && (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student Name</th>
                  <th>Roll No</th>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: '#718096' }}>No records found</td></tr>
                ) : filteredAttendance.map((r, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, #667eea, #764ba2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.85em', flexShrink: 0 }}>
                          {r.name.charAt(0).toUpperCase()}
                        </div>
                        {r.name}
                      </div>
                    </td>
                    <td>{r.roll_no || '—'}</td>
                    <td>{formatDate(r.date)}</td>
                    <td>{formatTime(r.check_in)}</td>
                    <td>{formatTime(r.check_out)}</td>
                    <td>
                      <span className={`badge ${r.check_out ? 'badge-checkout' : r.status === 'present' ? 'badge-present' : 'badge-absent'}`}>
                        {r.check_out ? '🚪 Checked Out' : r.status === 'present' ? '✅ Present' : '❌ Absent'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Students Table */}
        {activeView === 'students' && (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student Name</th>
                  <th>Roll No</th>
                  <th>Registered On</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#718096' }}>No students registered</td></tr>
                ) : filteredUsers.map((u, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, #48bb78, #38a169)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.85em', flexShrink: 0 }}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        {u.name}
                      </div>
                    </td>
                    <td>{u.roll_no || '—'}</td>
                    <td>{formatDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ViewRecords;
