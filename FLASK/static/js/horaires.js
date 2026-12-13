
/* =====================================
   GESTION DES HORAIRES ET SEANCES
   Projet RFID Attendance
===================================== */

// Vérifier les informations d'une séance
window.validerSeance = function (seance) {

    if (!seance) {
        return false;
    }

    if (!seance.date) {
        alert("Veuillez sélectionner la date de la séance.");
        return false;
    }

    if (!seance.module || !seance.module.trim()) {
        alert("Veuillez saisir le nom du module.");
        return false;
    }

    if (!seance.heureDebut || !seance.heureFin) {
        alert("Veuillez saisir les horaires de la séance.");
        return false;
    }

    if (seance.heureDebut >= seance.heureFin) {
        alert("L'heure de fin doit être après l'heure de début.");
        return false;
    }

    return true;
};


// Préparer les informations de la séance
window.creerSeance = function (
    date,
    module,
    heureDebut,
    heureFin,
    groupe,
    salle,
    enseignant
) {
    return {
        date: date,
        module: module,
        heureDebut: heureDebut,
        heureFin: heureFin,
        groupe: groupe,
        salle: salle,
        enseignant: enseignant
    };
};

console.log("Module Horaires chargé !");
