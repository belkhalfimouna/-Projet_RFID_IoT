/* =====================================
   GESTION DES ETUDIANTS
   Projet RFID Attendance
===================================== */

window.rechercherEtudiants = function (liste, terme = "") {
    if (!Array.isArray(liste)) return [];
    const q = terme.trim().toLowerCase();
    if (!q) return liste;

    return liste.filter(e =>
        (e.nom || "").toLowerCase().includes(q) ||
        (e.prenom || "").toLowerCase().includes(q) ||
        (e.matricule || "").toLowerCase().includes(q) ||
        (e.uid || e.uid_rfid || "").toLowerCase().includes(q)
    );
};

window.uidExisteDeja = function (liste, uid, idExclu = null) {
    if (!Array.isArray(liste) || !uid) return false;
    const cible = String(uid).trim().toUpperCase();

    return liste.some(e => {
        const memeId = idExclu !== null && e.id === idExclu;
        const uidActuel = String(e.uid || e.uid_rfid || "").trim().toUpperCase();
        return !memeId && uidActuel === cible;
    });
};

console.log("Module Étudiants chargé !");