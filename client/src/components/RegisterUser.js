import React, { useRef, useState } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';

const API_URL = 'http://localhost:5000';

function RegisterUser() {
  const webcamRef = useRef(null);
  const [name, setName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [message, setMessage] = useState(null);
  const [msgType, setMsgType] = useState('');
  const [loading, setLoading] = useState(false);

  const register = async () => {
    if (!name.trim()) { setMessage('Please enter a name'); setMsgType('error'); return; }
    const image = webcamRef.current?.getScreenshot();
    if (!image) { setMessage('Camera not ready'); setMsgType('error'); return; }

    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/register`, { name, roll_no: rollNo, image });
      setMessage(res.data.message);
      setMsgType('success');
      setName(''); setRollNo('');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Registration failed');
      setMsgType('error');
    }
    setLoading(false);
  };

  return (
    <div className="card">
      <div className="card-header"><h2>👤 Register Student</h2></div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div>
          <div className="input-group">
            <label className="input-label">Student Name *</label>
            <input className="input-field" placeholder="Enter full name" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="input-group">
            <label className="input-label">Roll Number</label>
            <input className="input-field" placeholder="Enter roll number" value={rollNo} onChange={e => setRollNo(e.target.value)} />
          </div>
          {message && <div className={`alert alert-${msgType}`}>{message}</div>}
          <button className="btn btn-success" onClick={register} disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
            {loading ? '⏳ Registering...' : '✅ Register'}
          </button>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div className="webcam-wrapper">
            <Webcam ref={webcamRef} screenshotFormat="image/jpeg" width={480} height={360} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterUser;
