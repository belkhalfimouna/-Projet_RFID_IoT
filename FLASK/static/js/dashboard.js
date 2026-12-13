
/* =====================================
   DASHBOARD - GESTION DES PRESENCES RFID
===================================== */

window.afficherStatistiques = function (etudiants) {

    // Vérifier les données
    if (!Array.isArray(etudiants)) {
        console.error("Liste des étudiants invalide.");
        return;
    }

    const total = etudiants.length;

    const presents = etudiants.filter(
        etudiant => etudiant.statut === "Présent"
    ).length;

    const absents = etudiants.filter(
        etudiant => etudiant.statut === "Absent"
    ).length;

    const taux = total > 0
        ? Math.round((presents / total) * 100)
        : 0;

    // Afficher les statistiques
    document.getElementById("total-etudiants").textContent = total;
    document.getElementById("total-presents").textContent = presents;
    document.getElementById("total-absents").textContent = absents;
    document.getElementById("taux-presence").textContent = taux + "%";
};

console.log("Module Dashboard chargé !");
