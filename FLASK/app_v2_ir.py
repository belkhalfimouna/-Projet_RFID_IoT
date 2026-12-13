"""Interface FSSM : consultation de rfid_complet, sans écriture de pointage."""
from datetime import timedelta
from getpass import getpass
import secrets
from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
import mysql.connector

app = Flask(__name__)
app.secret_key = secrets.token_hex(32)
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax")
EMAIL_ENSEIGNANT = "enseignant@universite.ma"
DB = dict(host="127.0.0.1", user="root", database="rfid_complet")
PASSWORD_HASH = None

SQL_JOUR = """
    SELECT e.uid, e.nom, e.prenom, p.heure,
           CASE WHEN p.uid IS NOT NULL THEN 'Présent' ELSE 'Absent' END AS statut
    FROM personnes e
    LEFT JOIN presences p ON e.uid = p.uid AND p.jour = %s
    ORDER BY e.nom, e.prenom
"""
SQL_HISTORIQUE = """
    SELECT e.uid, e.nom, e.prenom, p.jour, p.heure
    FROM presences p INNER JOIN personnes e ON e.uid = p.uid
    ORDER BY p.jour DESC, p.heure DESC, e.nom
"""

def format_heure(h):
    if h is None:
        return "—"
    if isinstance(h, timedelta):
        secondes = int(h.total_seconds())
        return f"{secondes // 3600:02d}:{secondes // 60 % 60:02d}:{secondes % 60:02d}"
    return str(h)


def preparer_donnees(jour, lignes, historique, profils=None):
    profils = profils or {}
    tableau = [dict(uid=r['uid'], nom=r['nom'], prenom=r['prenom'],
                    date=str(jour), heure=format_heure(r['heure']), statut=r['statut'])
               for r in lignes]
    presents = [r for r in tableau if r['statut'] == 'Présent']
    absents = [r for r in tableau if r['statut'] == 'Absent']
    total = len(tableau)
    return dict(jour=str(jour), stats=dict(total=total, presents=len(presents),
                absents=len(absents), taux=f"{round(100 * len(presents) / total) if total else 0}%"),
                dashboard=tableau,
                etudiants=[dict(uid=r['uid'], nom=r['nom'], prenom=r['prenom'],
                                statut=r['statut'], badge='Actif',
                                cne=profils.get(r['uid'], {}).get('cne') or '',
                                classe=profils.get(r['uid'], {}).get('classe') or '') for r in tableau],
                presences=presents, absences=absents,
                historique=[dict(uid=r['uid'], nom=r['nom'], prenom=r['prenom'],
                                 date=str(r['jour']), heure=format_heure(r['heure']), statut='Présent')
                            for r in historique])

@app.route('/')
def accueil():
    if 'enseignant' not in session:
        return redirect(url_for('login'))
    if 'csrf' not in session:
        session['csrf'] = secrets.token_urlsafe(32)
    return render_template('index.html')

@app.route('/api/donnees')
def api_donnees():
    if 'enseignant' not in session:
        return jsonify(erreur='Non autorisé'), 401
    cnx = cur = None
    try:
        cnx = mysql.connector.connect(**DB)
        cur = cnx.cursor(dictionary=True)
        cur.execute('SELECT CURDATE() AS jour')
        jour = cur.fetchone()['jour']
        cur.execute(SQL_JOUR, (jour,))
        lignes = cur.fetchall()
        cur.execute(SQL_HISTORIQUE)
        historique = cur.fetchall()
        cur.execute('SELECT uid, cne, classe FROM profils_etudiants')
        profils = {r['uid']: r for r in cur.fetchall()}
        return jsonify(preparer_donnees(jour, lignes, historique, profils))
    except mysql.connector.Error as err:
        app.logger.error('Erreur MySQL : %s', err)
        return jsonify(erreur='Base de données indisponible'), 503
    finally:
        if cur is not None:
            cur.close()
        if cnx is not None:
            cnx.close()

@app.route('/api/profil', methods=['POST'])
def modifier_profil():
    if 'enseignant' not in session:
        return jsonify(erreur='Non autorisé'), 401
    if not session.get('csrf') or not secrets.compare_digest(session['csrf'], request.headers.get('X-CSRF-Token', '')):
        return jsonify(erreur='Session invalide : rechargez la page'), 403
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or any(not isinstance(data.get(k), str) for k in ('uid', 'cne', 'classe')):
        return jsonify(erreur='Données invalides'), 400
    uid, cne, classe = (data[k].strip() for k in ('uid', 'cne', 'classe'))
    if not uid or len(uid) > 30 or len(cne) > 30 or len(classe) > 80:
        return jsonify(erreur='Longueur de champ invalide'), 400
    cnx = cur = None
    try:
        cnx = mysql.connector.connect(**DB)
        cur = cnx.cursor(dictionary=True)
        cur.execute('SELECT uid FROM personnes WHERE uid = %s', (uid,))
        personne = cur.fetchone()
        if not personne:
            return jsonify(erreur='Étudiant introuvable'), 404
        cur.execute('SELECT uid FROM profils_etudiants WHERE uid = %s', (personne['uid'],))
        if cur.fetchone():
            cur.execute('UPDATE profils_etudiants SET cne = %s, classe = %s WHERE uid = %s',
                        (cne or None, classe or None, personne['uid']))
        else:
            cur.execute('INSERT INTO profils_etudiants (uid, cne, classe) VALUES (%s, %s, %s)',
                        (personne['uid'], cne or None, classe or None))
        cnx.commit()
        return jsonify(message='Profil enregistré')
    except mysql.connector.Error as err:
        if cnx is not None:
            cnx.rollback()
        if err.errno == 1062:
            return jsonify(erreur='Ce CNE est déjà utilisé'), 409
        app.logger.error('Erreur profil : %s', err)
        return jsonify(erreur='Enregistrement impossible'), 503
    finally:
        if cur is not None:
            cur.close()
        if cnx is not None:
            cnx.close()

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')
        if PASSWORD_HASH and email == EMAIL_ENSEIGNANT and check_password_hash(PASSWORD_HASH, password):
            session.clear()
            session['enseignant'] = email
            return redirect(url_for('accueil'))
        flash('Adresse e-mail ou mot de passe incorrect.')
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

@app.after_request
def no_cache(response):
    if request.path.startswith('/api/') or request.path in ('/', '/login', '/logout'):
        response.headers['Cache-Control'] = 'no-store'
    return response

if __name__ == '__main__':
    print('=== RFID FSSM - Interface V2 IR ===')
    DB['password'] = getpass('Mot de passe MySQL (root) : ')
    try:
        cnx = mysql.connector.connect(**DB)
        cur = cnx.cursor()
        cur.execute("""CREATE TABLE IF NOT EXISTS profils_etudiants (
            uid VARCHAR(30) PRIMARY KEY,
            cne VARCHAR(30) UNIQUE NULL,
            classe VARCHAR(80) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""")
        cnx.commit()
        cur.close()
        cnx.close()
    except mysql.connector.Error as err:
        raise SystemExit(f'Connexion MySQL impossible : {err}')
    print('MySQL connecte a rfid_complet.')
    print('Email enseignant : ' + EMAIL_ENSEIGNANT)
    password = getpass('Choisissez un mot de passe de connexion enseignant (8 caracteres minimum) : ')
    while len(password) < 8:
        password = getpass('Mot de passe trop court. Reessayez : ')
    PASSWORD_HASH = generate_password_hash(password)
    del password
    print('Ouvrez http://127.0.0.1:5000')
    app.run(host='127.0.0.1', port=5000, debug=False)
