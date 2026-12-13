/* Script principal - modèle FSSM, données MySQL V2 */
const $ = id => document.getElementById(id);
let donnees = null, chargement = false, rechercheActive = false, profilUID = null;
const champsJour = ['uid','nom','prenom','date','heure','statut'];
function ligne(item, champs) {
    const tr = document.createElement('tr');
    for (const champ of champs) {
        const td = document.createElement('td');
        td.textContent = item[champ] || '—';
        if(champ === 'statut') td.className = item.statut === 'Présent' ? 'status-present' : 'status-absent';
        tr.append(td);
    }
    return tr;
}
function remplir(id, items, champs, action = false) {
    const tbody = $(id); tbody.replaceChildren();
    for (const item of items) {
        const tr = ligne(item, champs);
        if(action) {
            const td = document.createElement('td'), b = document.createElement('button');
            b.textContent = 'Modifier'; b.type = 'button'; b.className = 'btn-profil';
            b.addEventListener('click', () => ouvrirProfil(item)); td.append(b); tr.append(td);
        }
        tbody.append(tr);
    }
    if (!items.length) {
        const tr = document.createElement('tr'), td = document.createElement('td');
        td.colSpan = champs.length + Number(action); td.textContent = 'Aucune donnée à afficher.';
        tr.append(td); tbody.append(tr);
    }
}
function activerNavigationSections() {
    const liens = document.querySelectorAll('.nav-link[data-section]');
    for(const lien of liens) lien.addEventListener('click', e => {
        e.preventDefault();
        document.querySelectorAll('.page-section').forEach(s => s.hidden = s.id !== lien.dataset.section);
        liens.forEach(l => l.classList.toggle('active', l === lien));
    });
}
function historiqueFiltre() {
    const date = $('date-historique').value;
    return (donnees?.historique || []).filter(r => !date || r.date === date);
}
function afficherHistorique() { remplir('table-historique', historiqueFiltre(), champsJour); }
function rechercher() {
    const zone = $('resultat-recherche'); zone.replaceChildren();
    if(!rechercheActive || !donnees) return;
    const nom = $('recherche-nom').value.trim().toLowerCase(), prenom = $('recherche-prenom').value.trim().toLowerCase();
    if(!nom && !prenom) {zone.textContent = 'Veuillez saisir un nom ou un prénom.'; return;}
    const resultats = donnees.dashboard.filter(r => r.nom.toLowerCase().includes(nom) && r.prenom.toLowerCase().includes(prenom));
    if(!resultats.length) {zone.textContent = 'Aucun étudiant trouvé.'; return;}
    const wrap = document.createElement('div'); wrap.className = 'table-container';
    const t = document.createElement('table'), thead = t.createTHead(), row = thead.insertRow();
    for(const h of ['UID RFID','Nom','Prénom','Date','Heure','Statut']) {const th = document.createElement('th'); th.textContent = h; row.append(th);}
    const body = t.createTBody(); for(const r of resultats) body.append(ligne(r,champsJour));
    wrap.append(t); zone.append(wrap);
}
async function chargerDonneesRFID() {
    if(chargement) return;
    chargement = true;
    const etat = $('etat-sync');
    try {
        const res = await fetch('/api/donnees', {cache:'no-store'});
        if(res.status === 401) { location.assign('/login'); return; }
        if(!res.ok) throw Error('MySQL indisponible');
        donnees = await res.json();
        $('total-etudiants').textContent = donnees.stats.total;
        $('total-presents').textContent = donnees.stats.presents;
        $('total-absents').textContent = donnees.stats.absents;
        $('taux-presence').textContent = donnees.stats.taux;
        remplir('table-dashboard', donnees.dashboard, champsJour);
        remplir('table-etudiants', donnees.etudiants, ['uid','nom','prenom','cne','classe','badge','statut'], true);
        remplir('table-presences', donnees.presences, champsJour);
        remplir('table-absences', donnees.absences, ['uid','nom','prenom','date','statut']);
        afficherHistorique(); rechercher();
        etat.textContent = `Journée : ${donnees.jour} • Données MySQL actualisées à ${new Date().toLocaleTimeString('fr-FR')}`;
        etat.classList.remove('erreur');
    } catch(err) {
        etat.textContent = 'Connexion indisponible : données non actualisées. Nouvelle tentative automatique.';
        etat.classList.add('erreur');
    } finally {chargement = false;}
}
function ouvrirProfil(item) {
    profilUID = item.uid; $('nom-profil').textContent = `${item.prenom} ${item.nom} — ${item.uid}`;
    $('cne-profil').value = item.cne || ''; $('classe-profil').value = item.classe || '';
    $('message-profil').textContent = ''; $('dialog-profil').showModal();
}
async function enregistrerProfil(e) {
    e.preventDefault();
    const form = $('form-profil'), bouton = form.querySelector('[type=submit]'); bouton.disabled = true;
    try {
        const res = await fetch('/api/profil', {method:'POST', headers:{'Content-Type':'application/json','X-CSRF-Token':document.querySelector('meta[name=csrf-token]').content},body:JSON.stringify({uid:profilUID,cne:$('cne-profil').value,classe:$('classe-profil').value})});
        const data = await res.json(); if(!res.ok) throw Error(data.erreur || 'Erreur');
        $('dialog-profil').close(); await chargerDonneesRFID();
    } catch(err) {$('message-profil').textContent = err.message;}
    finally {bouton.disabled = false;}
}
function exporter(items, nom) {
    if(!items?.length) {alert('Aucune donnée à exporter.'); return;}
    const cell = v => {let s = String(v ?? ''); if(/^[\s]*[=+\-@]/.test(s) && s !== '—') s = "'"+s; return '"'+s.replace(/"/g,'""')+'"';};
    const contenu = ['sep=;', 'UID;Nom;Prenom;Date;Heure;Statut', ...items.map(r => champsJour.map(k => cell(r[k])).join(';'))].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF'+contenu],{type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = nom; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.addEventListener('DOMContentLoaded', () => {
    activerNavigationSections();
    $('btn-rechercher').onclick = () => {rechercheActive = true; rechercher();};
    $('btn-effacer').onclick = () => {rechercheActive = false; $('recherche-nom').value = ''; $('recherche-prenom').value = ''; rechercher();};
    $('export-excel').onclick = () => exporter(donnees?.dashboard, 'presences_rfid.csv');
    $('date-historique').onchange = afficherHistorique;
    $('effacer-date').onclick = () => {$('date-historique').value = ''; afficherHistorique();};
    $('export-historique').onclick = () => exporter(historiqueFiltre(), 'historique_rfid.csv');
    $('form-profil').onsubmit = enregistrerProfil; $('annuler-profil').onclick = () => $('dialog-profil').close();
    chargerDonneesRFID(); setInterval(chargerDonneesRFID, 3000);
});
