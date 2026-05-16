import os
from flask import Flask, render_template, request, jsonify, redirect, url_for
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from database import init_db, get_db
from datetime import date, timedelta

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'dev-secret-change-in-production')

login_manager = LoginManager(app)

class User(UserMixin):
    def __init__(self, id, username):
        self.id = id
        self.username = username

@login_manager.user_loader
def load_user(user_id):
    db = get_db()
    row = db.execute('SELECT id, username FROM users WHERE id = ?', (user_id,)).fetchone()
    db.close()
    if row:
        return User(row['id'], row['username'])
    return None

@login_manager.unauthorized_handler
def unauthorized():
    if request.path.startswith('/api/'):
        return jsonify({'error': 'Ikke innlogget'}), 401
    return redirect(url_for('index'))

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'error': 'Brukernavn og passord er påkrevd'}), 400
    if len(username) < 2:
        return jsonify({'error': 'Brukernavnet må være minst 2 tegn'}), 400
    if len(password) < 6:
        return jsonify({'error': 'Passordet må være minst 6 tegn'}), 400

    db = get_db()
    existing = db.execute('SELECT id FROM users WHERE username = ?', (username,)).fetchone()
    if existing:
        db.close()
        return jsonify({'error': 'Brukernavnet er allerede tatt'}), 409

    password_hash = generate_password_hash(password)
    cursor = db.execute(
        'INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)',
        (username, password_hash, date.today().isoformat())
    )
    db.commit()
    user_id = cursor.lastrowid
    db.close()

    login_user(User(user_id, username), remember=True)
    return jsonify({'status': 'ok', 'username': username})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')

    db = get_db()
    row = db.execute(
        'SELECT id, username, password_hash FROM users WHERE username = ?', (username,)
    ).fetchone()
    db.close()

    if not row or not check_password_hash(row['password_hash'], password):
        return jsonify({'error': 'Feil brukernavn eller passord'}), 401

    login_user(User(row['id'], row['username']), remember=True)
    return jsonify({'status': 'ok', 'username': username})

@app.route('/api/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({'status': 'ok'})

@app.route('/api/goals', methods=['GET'])
@login_required
def get_goals():
    today = date.today().isoformat()
    db = get_db()
    rows = db.execute(
        'SELECT goal_key, completed FROM daily_log WHERE log_date = ? AND user_id = ?',
        (today, current_user.id)
    ).fetchall()
    db.close()
    completed = {row['goal_key']: bool(row['completed']) for row in rows}
    return jsonify({'date': today, 'completed': completed})

@app.route('/api/goals', methods=['POST'])
@login_required
def set_goal():
    data = request.get_json()
    goal_key = data.get('goal_key')
    completed = data.get('completed', False)
    today = date.today().isoformat()
    db = get_db()
    db.execute(
        '''INSERT INTO daily_log (user_id, log_date, goal_key, completed)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(user_id, log_date, goal_key) DO UPDATE SET completed=excluded.completed''',
        (current_user.id, today, goal_key, int(completed))
    )
    db.commit()
    db.close()
    return jsonify({'status': 'ok', 'goal_key': goal_key, 'completed': completed})

@app.route('/api/stats/daily')
@login_required
def stats_daily():
    today = date.today().isoformat()
    db = get_db()
    rows = db.execute(
        'SELECT goal_key, completed FROM daily_log WHERE log_date = ? AND user_id = ?',
        (today, current_user.id)
    ).fetchall()
    db.close()
    total = len(rows)
    done = sum(1 for r in rows if r['completed'])
    return jsonify({'date': today, 'total': total, 'done': done})

@app.route('/api/stats/weekly')
@login_required
def stats_weekly():
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    days = [(week_start + timedelta(days=i)).isoformat() for i in range(7)]
    db = get_db()
    result = []
    for d in days:
        rows = db.execute(
            'SELECT goal_key, completed FROM daily_log WHERE log_date = ? AND user_id = ?',
            (d, current_user.id)
        ).fetchall()
        total = len(rows)
        done = sum(1 for r in rows if r['completed'])
        result.append({'date': d, 'total': total, 'done': done})
    db.close()
    return jsonify(result)

@app.route('/api/stats/monthly')
@login_required
def stats_monthly():
    today = date.today()
    first_day = today.replace(day=1)
    db = get_db()
    rows = db.execute(
        '''SELECT log_date, goal_key, completed FROM daily_log
           WHERE log_date >= ? AND log_date <= ? AND user_id = ?''',
        (first_day.isoformat(), today.isoformat(), current_user.id)
    ).fetchall()
    db.close()

    by_date = {}
    for row in rows:
        d = row['log_date']
        if d not in by_date:
            by_date[d] = {'total': 0, 'done': 0}
        by_date[d]['total'] += 1
        if row['completed']:
            by_date[d]['done'] += 1

    result = []
    current = first_day
    while current <= today:
        d = current.isoformat()
        entry = by_date.get(d, {'total': 0, 'done': 0})
        result.append({'date': d, 'total': entry['total'], 'done': entry['done']})
        current += timedelta(days=1)
    return jsonify(result)

@app.route('/api/stats/streaks')
@login_required
def stats_streaks():
    db = get_db()
    rows = db.execute(
        '''SELECT log_date, goal_key, completed FROM daily_log
           WHERE user_id = ? ORDER BY log_date DESC''',
        (current_user.id,)
    ).fetchall()
    db.close()

    by_date = {}
    for row in rows:
        d = row['log_date']
        if d not in by_date:
            by_date[d] = {'total': 0, 'done': 0}
        by_date[d]['total'] += 1
        if row['completed']:
            by_date[d]['done'] += 1

    today = date.today()
    streak = 0
    current = today
    while True:
        d = current.isoformat()
        entry = by_date.get(d)
        if entry and entry['total'] > 0 and entry['done'] == entry['total']:
            streak += 1
            current -= timedelta(days=1)
        else:
            break

    return jsonify({'current_streak': streak})

if __name__ == '__main__':
    init_db()
    app.run(debug=True, host='0.0.0.0')
