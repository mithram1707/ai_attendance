import React, { useRef, useState } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';

const API_URL = 'http://localhost:5000';

function MarkAttendance({ action }) {
  const webcamRef = useRef(null);
  const [message, setMessage] = useState(null);
  const [msgType, setMsgType] = useState('');
  const [loading, setLoading] = useState(false);

  const capture = async () => {
    const image = webcamRef.current?.getScreenshot();
    if (!image) { setMessage('Camera not ready'); setMsgType('error'); return; }

    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/recognize`, { image, action });
      setMessage(res.data.message);
      setMsgType('success');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Error processing');
      setMsgType('error');
    }
    setLoading(false);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2>{action === 'checkout' ? '🚪 Check Out' : '✅ Check In'}</h2>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div className="webcam-wrapper">
          <Webcam ref={webcamRef} screenshotFormat="image/jpeg" width={480} height={360} />
        </div>
        <button className={`btn ${action === 'checkout' ? 'btn-danger' : 'btn-primary'}`} onClick={capture} disabled={loading} style={{ marginTop: '15px' }}>
          {loading ? '⏳ Processing...' : action === 'checkout' ? '🚪 Capture & Check Out' : '📸 Capture & Check In'}
        </button>
        {message && <div className={`alert alert-${msgType}`} style={{ marginTop: '15px' }}>{message}</div>}
      </div>
    </div>
  );
}

export default MarkAttendance;
