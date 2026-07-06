from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import numpy as np
import os, sqlite3, base64, pickle
from datetime import datetime

app = Flask(__name__)
CORS(app)

FACES_DIR = 'known_faces'
DB = 'data/attendance.db'

face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
recognizer = cv2.face.LBPHFaceRecognizer_create()

def init_db():
    os.makedirs('data', exist_ok=True)
    os.makedirs(FACES_DIR, exist_ok=True)
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    # Create tables if not exist (simple schema, no roll_no)
    c.execute('''CREATE TABLE IF NOT EXISTS users
                 (id INTEGER PRIMARY KEY, name TEXT UNIQUE, created_at TEXT)''')
    c.execute('''CREATE TABLE IF NOT EXISTS attendance
                 (id INTEGER PRIMARY KEY, user_id INTEGER, date TEXT,
                  check_in TEXT, check_out TEXT, status TEXT)''')
    # Add missing columns if they don't exist
    for col in [
        ('users', 'roll_no', 'TEXT DEFAULT ""'),
        ('attendance', 'date', 'TEXT'),
        ('attendance', 'check_in', 'TEXT'),
        ('attendance', 'check_out', 'TEXT'),
        ('attendance', 'status', 'TEXT DEFAULT "present"'),
    ]:
        try:
            c.execute(f'ALTER TABLE {col[0]} ADD COLUMN {col[1]} {col[2]}')
        except:
            pass
    conn.commit()
    conn.close()

def to_gray(image_data):
    img_bytes = base64.b64decode(image_data.split(',')[1])
    arr = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    return cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

def get_face_roi(gray):
    faces = face_cascade.detectMultiScale(gray, 1.1, 4)
    if len(faces) > 0:
        x, y, w, h = faces[0]
        return cv2.resize(gray[y:y+h, x:x+w], (200, 200))
    return cv2.resize(gray, (200, 200))

def train_model():
    faces, labels, label_map = [], [], {}
    i = 0
    for f in os.listdir(FACES_DIR):
        if f.endswith('.pkl'):
            with open(os.path.join(FACES_DIR, f), 'rb') as fp:
                d = pickle.load(fp)
                faces.append(d['face'])
                labels.append(i)
                label_map[i] = d['name']
                i += 1
    if faces:
        recognizer.train(faces, np.array(labels))
        return recognizer, label_map
    return None, {}

@app.route('/register', methods=['POST'])
def register():
    data = request.json
    name = data.get('name', '').strip()
    roll_no = data.get('roll_no', '').strip()
    image_data = data.get('image', '')

    if not name or not image_data:
        return jsonify({'error': 'Name and image required'}), 400

    try:
        gray = to_gray(image_data)
        face = get_face_roi(gray)

        conn = sqlite3.connect(DB)
        c = conn.cursor()
        c.execute('INSERT INTO users (name, roll_no, created_at) VALUES (?, ?, ?)',
                  (name, roll_no, datetime.now().isoformat()))
        conn.commit()
        conn.close()

        with open(os.path.join(FACES_DIR, f'{name}.pkl'), 'wb') as fp:
            pickle.dump({'name': name, 'face': face}, fp)

        return jsonify({'message': f'{name} registered successfully!'}), 200

    except sqlite3.IntegrityError:
        return jsonify({'error': f'{name} already registered'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/recognize', methods=['POST'])
def recognize():
    data = request.json
    image_data = data.get('image', '')
    action = data.get('action', 'checkin')

    if not image_data:
        return jsonify({'error': 'Image required'}), 400

    try:
        gray = to_gray(image_data)
        faces = face_cascade.detectMultiScale(gray, 1.1, 4)

        if len(faces) == 0:
            return jsonify({'error': 'No face detected. Come closer to camera.'}), 400

        rec, label_map = train_model()
        if rec is None:
            return jsonify({'error': 'No students registered yet'}), 400

        x, y, w, h = faces[0]
        face = cv2.resize(gray[y:y+h, x:x+w], (200, 200))
        label, confidence = rec.predict(face)

        if confidence > 130:
            return jsonify({'error': 'Face not recognized'}), 404

        name = label_map[label]
        today = datetime.now().date().isoformat()
        now = datetime.now().isoformat()

        conn = sqlite3.connect(DB)
        c = conn.cursor()
        c.execute('SELECT id FROM users WHERE name = ?', (name,))
        user_id = c.fetchone()[0]
        c.execute('SELECT id, check_out FROM attendance WHERE user_id=? AND date=?', (user_id, today))
        record = c.fetchone()

        if action == 'checkin':
            if record:
                conn.close()
                return jsonify({'name': name, 'message': f'{name} already checked in today', 'status': 'already_in'}), 200
            c.execute('INSERT INTO attendance (user_id, date, check_in, status) VALUES (?,?,?,?)',
                      (user_id, today, now, 'present'))
            conn.commit()
            conn.close()
            return jsonify({'name': name, 'message': f'Attendance marked for {name}', 'status': 'checked_in'}), 200

        elif action == 'checkout':
            if not record:
                conn.close()
                return jsonify({'error': f'{name} has not checked in today'}), 400
            if record[1]:
                conn.close()
                return jsonify({'name': name, 'message': f'{name} already checked out', 'status': 'already_out'}), 200
            c.execute('UPDATE attendance SET check_out=?, status=? WHERE user_id=? AND date=?',
                      (now, 'absent', user_id, today))
            conn.commit()
            conn.close()
            return jsonify({'name': name, 'message': f'{name} checked out - marked absent', 'status': 'checked_out'}), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/mark-absent', methods=['POST'])
def mark_absent():
    today = datetime.now().date().isoformat()
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute('SELECT id FROM users')
    count = 0
    for (uid,) in c.fetchall():
        c.execute('SELECT id FROM attendance WHERE user_id=? AND date=?', (uid, today))
        if not c.fetchone():
            c.execute('INSERT INTO attendance (user_id, date, status) VALUES (?,?,?)', (uid, today, 'absent'))
            count += 1
    conn.commit()
    conn.close()
    return jsonify({'message': f'Marked {count} students as absent'}), 200

@app.route('/attendance', methods=['GET'])
def get_attendance():
    date = request.args.get('date', '')
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    if date:
        c.execute('''SELECT u.name, u.roll_no, a.date, a.check_in, a.check_out, a.status
                     FROM attendance a JOIN users u ON a.user_id=u.id
                     WHERE a.date=? ORDER BY a.check_in DESC''', (date,))
    else:
        c.execute('''SELECT u.name, u.roll_no, a.date, a.check_in, a.check_out, a.status
                     FROM attendance a JOIN users u ON a.user_id=u.id
                     ORDER BY a.date DESC, a.check_in DESC''')
    rows = c.fetchall()
    conn.close()
    return jsonify([{'name': r[0], 'roll_no': r[1], 'date': r[2],
                     'check_in': r[3], 'check_out': r[4], 'status': r[5]} for r in rows])

@app.route('/users', methods=['GET'])
def get_users():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute('SELECT name, roll_no, created_at FROM users ORDER BY name')
    rows = c.fetchall()
    conn.close()
    return jsonify([{'name': r[0], 'roll_no': r[1], 'created_at': r[2]} for r in rows])

@app.route('/stats', methods=['GET'])
def get_stats():
    today = datetime.now().date().isoformat()
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute('SELECT COUNT(*) FROM users')
    total = c.fetchone()[0]
    c.execute("SELECT COUNT(*) FROM attendance WHERE date=? AND status='present'", (today,))
    present = c.fetchone()[0]
    c.execute("SELECT COUNT(*) FROM attendance WHERE date=? AND status='absent'", (today,))
    absent = c.fetchone()[0]
    c.execute("SELECT COUNT(*) FROM attendance WHERE date=? AND check_out IS NOT NULL", (today,))
    checkout = c.fetchone()[0]
    conn.close()
    return jsonify({'total_students': total, 'present_today': present,
                    'absent_today': absent, 'checked_out': checkout,
                    'not_marked': total - present - absent})

if __name__ == '__main__':
    init_db()
    app.run(debug=True, host='0.0.0.0', port=5000)
