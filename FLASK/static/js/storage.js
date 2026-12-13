/* STOCKAGE SYNCHRONISE AVEC MYSQL (/api/donnees) */

const CLE_ETUDIANTS = "rfid_etudiants";

window.initialiserStockage = async function () {
    try {
        const res = await fetch("/api/donnees");
        if (!res.ok) return window.obtenirEtudiants();

        const data = await res.json();
        const liste = (data.dashboard || []).map(item => ({
            uid: item.uid,
            nom: item.nom,
            prenom: item.prenom,
            date: item.date,
            heure: item.heure,
            statut: item.statut
        }));

        localStorage.setItem(CLE_ETUDIANTS, JSON.stringify(liste));
        return liste;
    } catch (erreur) {
        console.error("Erreur sync MySQL :", erreur);
        return window.obtenirEtudiants();
    }
};

window.obtenirEtudiants = function () {
    try {
        return JSON.parse(localStorage.getItem(CLE_ETUDIANTS)) || [];
    } catch (erreur) {
        console.error(erreur);
        return [];
    }
};

window.enregistrerEtudiants = function (liste) {
    localStorage.setItem(CLE_ETUDIANTS, JSON.stringify(liste));
    return true;
};

console.log("Storage connecté à MySQL !");