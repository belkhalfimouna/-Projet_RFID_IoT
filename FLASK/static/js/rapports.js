
/* =====================================
   GESTION DES RAPPORTS
   Projet RFID Attendance
===================================== */

// Générer un résumé des présences
window.genererRapport = function (liste) {

    if (!Array.isArray(liste)) {
        return {
            total: 0,
            presents: 0,
            absents: 0,
            taux: 0
        };
    }

    const total = liste.length;

    const presents = liste.filter(
        e => e.statut === "Présent"
    ).length;

    const absents = liste.filter(
        e => e.statut === "Absent"
    ).length;

    const taux = total > 0
        ? Math.round((presents / total) * 100)
        : 0;

    return {
        total: total,
        presents: presents,
        absents: absents,
        taux: taux
    };
};


// Exporter les données au format CSV
window.exporterRapportCSV = function (liste) {

    if (!Array.isArray(liste) || liste.length === 0) {
        alert("Aucune donnée à exporter.");
        return;
    }

    const entete = [
        "ID",
        "Nom",
        "Prénom",
        "UID RFID",
        "Statut",
        "Date"
    ];

    const lignes = liste.map(e => [
        e.id,
        e.nom,
        e.prenom,
        e.uid,
        e.statut,
        e.date
    ]);

    const contenu = [entete, ...lignes]
        .map(ligne => ligne.join(";"))
        .join("\n");

    const fichier = new Blob(
        ["\uFEFF" + contenu],
        { type: "text/csv;charset=utf-8;" }
    );

    const lien = document.createElement("a");
    const url = URL.createObjectURL(fichier);

    lien.href = url;
    lien.download = "rapport_presences.csv";
    lien.click();

    URL.revokeObjectURL(url);
};

console.log("Module Rapports chargé !");
