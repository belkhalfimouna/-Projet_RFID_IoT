
/* =====================================
   SERVICES COMMUNS
   Projet RFID Attendance
===================================== */

// Obtenir la date actuelle
window.obtenirDateActuelle = function () {
    return new Date().toISOString().split("T")[0];
};


// Formater une date
window.formaterDate = function (date) {

    if (!date) {
        return "";
    }

    const dateFormatee = new Date(date + "T00:00:00");

    return dateFormatee.toLocaleDateString("fr-FR");
};


// Afficher un message
window.afficherMessage = function (message, type = "info") {

    console.log("[" + type.toUpperCase() + "] " + message);
};


// Vérifier les champs obligatoires
window.champsObligatoiresRemplis = function (valeurs) {

    if (!Array.isArray(valeurs)) {
        return false;
    }

    return valeurs.every(
        valeur => valeur !== null &&
                  valeur !== undefined &&
                  String(valeur).trim() !== ""
    );
};

console.log("Services communs chargés !");

