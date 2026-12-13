# Système intelligent de gestion des présences par RFID

## Description
Projet IoT permettant d'automatiser la gestion des présences
des étudiants grâce à la technologie RFID.

## Objectifs
- Automatiser le pointage des étudiants.
- Consulter les présences et les absences en temps réel.
- Vérifier la double condition RFID et infrarouge.

## Matériel utilisé
- ESP32
- Lecteur RFID RC522
- Capteur infrarouge
- Écran OLED
- LED rouge et verte
- Buzzer
- Transistor NPN 2N2222A

## Technologies utilisées
- Arduino IDE
- Python
- MySQL
- Flask
- MQTT
- Mosquitto
- Node-RED
- HTML, CSS et JavaScript

## Architecture
RFID et IR → ESP32 → MQTT → Python → MySQL → Flask

## Fonctionnement
Un badge reconnu associé à une détection infrarouge
permet de valider et d'enregistrer la présence.
Les résultats sont consultables sur une application web.

## Installation
- Installer les bibliothèques Arduino nécessaires.
- Importer le fichier rfid_complet.sql dans MySQL.
- Configurer le Wi-Fi et l'adresse du broker MQTT.
- Démarrer Mosquitto, Python et Flask.

## Cadre académique
Faculté des Sciences Semlalia de Marrakech
Année universitaire 2026-2027
