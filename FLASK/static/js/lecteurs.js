
/* =====================================
   GESTION DU LECTEUR RFID
   Projet RFID Attendance
===================================== */

// Vérifier le UID d'une carte RFID
window.validerUID = function (uid) {

    if (!uid || typeof uid !== "string") {
        return false;
    }

    return uid.trim().length > 0;
};


// Traiter une carte RFID
window.traiterCarteRFID = function (uid, listeEtudiants) {

    if (!window.validerUID(uid)) {
        return {
            succes: false,
            message: "UID invalide."
        };
    }

    if (!Array.isArray(listeEtudiants)) {
        return {
            succes: false,
            message: "Liste des étudiants indisponible."
        };
    }

    const etudiant = listeEtudiants.find(
        element => element.uid === uid.trim()
    );

    if (!etudiant) {
        return {
            succes: false,
            message: "Carte non reconnue."
        };
    }

    return {
        succes: true,
        message: "Étudiant reconnu : " +
                 etudiant.prenom + " " + etudiant.nom,
        etudiant: etudiant
    };
};

console.log("Module Lecteur RFID chargé !");
