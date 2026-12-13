
/* =====================================
   GESTION DES PRESENCES ET ABSENCES
   Projet RFID Attendance
===================================== */

// Filtrer les présences
window.filtrerPresences = function (liste, statut) {

    if (!Array.isArray(liste)) {
        return [];
    }

    if (!statut || statut === "Tous") {
        return liste;
    }

    return liste.filter(etudiant =>
        etudiant.statut === statut
    );
};


// Calculer le taux de présence
window.calculerTauxPresence = function (liste) {

    if (!Array.isArray(liste) || liste.length === 0) {
        return 0;
    }

    const presents = liste.filter(
        etudiant => etudiant.statut === "Présent"
    ).length;

    return Math.round((presents / liste.length) * 100);
};


// Vérifier si la présence est déjà enregistrée
window.presenceDejaEnregistree = function (liste, uid) {

    if (!Array.isArray(liste)) {
        return false;
    }

    return liste.some(etudiant => etudiant.uid === uid);
};

console.log("Module Présences chargé !");
