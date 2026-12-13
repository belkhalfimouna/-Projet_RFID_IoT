
#include <WiFi.h>
#include <PubSubClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// =====================================
// 1. CONFIGURATION WIFI
// =====================================

const char* ssid = "Mb";
const char* password = "bm@12000";

// =====================================
// 2. CONFIGURATION MQTT
// =====================================

const char* mqtt_server = "10.94.66.71";
const int mqtt_port = 1883;

WiFiClient espClient;
PubSubClient client(espClient);

// =====================================
// 3. BRANCHEMENTS
// =====================================

#define SS_PIN 5
#define RST_PIN 27
#define LED_VERTE 26
#define LED_ROUGE 25
#define CAPTEUR_IR 32

MFRC522 rfid(SS_PIN, RST_PIN);

// =====================================
// 4. ECRAN OLED
// =====================================

Adafruit_SSD1306 display(128, 64, &Wire, -1);

// =====================================
// 5. VARIABLES
// =====================================

String uidAttendu = "";

bool attenteReponse = false;
bool resultatAffiche = false;

unsigned long debutAttente = 0;
unsigned long debutResultat = 0;
unsigned long derniereTentative = 0;

// =====================================
// 6. FONCTION AFFICHAGE OLED
// =====================================

void afficher(String ligne1,
              String ligne2 = "",
              String ligne3 = "") {

  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);

  display.setCursor(0, 0);
  display.println(ligne1);

  display.setCursor(0, 18);
  display.println(ligne2);

  display.setCursor(0, 36);
  display.println(ligne3);

  display.setCursor(0, 55);

  if (digitalRead(CAPTEUR_IR) == LOW) {

    display.println("IR : Detection");

  } else {

    display.println("IR : Libre");

  }

  display.display();
}

// =====================================
// 7. ECRAN D'ACCUEIL
// =====================================

void accueil() {

  digitalWrite(LED_VERTE, LOW);
  digitalWrite(LED_ROUGE, LOW);

  if (digitalRead(CAPTEUR_IR) == HIGH) {

    afficher(
      "WiFi OK - MQTT OK",
      "Approchez votre",
      "main"
    );

  } else {

    afficher(
      "WiFi OK - MQTT OK",
      "Presentez votre",
      "badge RFID"
    );

  }

}

// =====================================
// 8. RECEPTION REPONSE PYTHON
// =====================================

void callback(char* topic,
              byte* payload,
              unsigned int length) {

  String message = "";

  for (unsigned int i = 0; i < length; i++) {

    message += (char)payload[i];

  }

  Serial.println("Reponse Python : " + message);

  if (String(topic) != "rfid/response") {

    return;

  }

  // Separation des informations

  int p1 = message.indexOf('|');
  int p2 = message.indexOf('|', p1 + 1);
  int p3 = message.indexOf('|', p2 + 1);

  if (p1 < 0 || p2 < 0 || p3 < 0) {

    return;

  }

  String uid = message.substring(0, p1);

  String etat = message.substring(p1 + 1, p2);

  String prenom = message.substring(p2 + 1, p3);

  String statut = message.substring(p3 + 1);

  // Verification du badge attendu

  if (!attenteReponse || uid != uidAttendu) {

    return;

  }

  attenteReponse = false;
  resultatAffiche = true;
  debutResultat = millis();

  // ===================================
  // CAS 1 : BADGE RECONNU ET IR VALIDE
  // ===================================

  if (etat == "OK") {

    digitalWrite(LED_VERTE, HIGH);
    digitalWrite(LED_ROUGE, LOW);

    if (statut == "DEJA") {

      afficher(
        "Bonjour",
        prenom,
        "Deja enregistree"
      );

    } else {

      afficher(
        "Bonjour",
        prenom,
        "Presence validee"
      );

    }

  }

  // ===================================
  // CAS 2 : DETECTION IR ABSENTE
  // ===================================

  else if (etat == "IR_ABSENT") {

    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, LOW);

    afficher(
      "Detection absente",
      "Approchez la main"
    );

  }

  // ===================================
  // CAS 3 : BADGE INCONNU
  // ===================================

  else if (etat == "REFUSE") {

    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, HIGH);

    afficher(
      "Badge inconnu",
      "Acces refuse"
    );

  }

  // ===================================
  // CAS 4 : ERREUR SERVEUR
  // ===================================

  else {

    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, HIGH);

    afficher(
      "Erreur serveur",
      "Reessayez"
    );

  }

}

// =====================================
// 9. RECONNEXION MQTT
// =====================================

void reconnectMQTT() {

  if (millis() - derniereTentative < 5000) {

    return;

  }

  derniereTentative = millis();

  afficher("Connexion MQTT...");

  if (client.connect("ESP32_RFID_01")) {

    if (client.subscribe("rfid/response")) {

      Serial.println("MQTT connecte");

      accueil();

    } else {

      client.disconnect();

      afficher("Erreur abonnement");

    }

  } else {

    Serial.print("Erreur MQTT : ");
    Serial.println(client.state());

    afficher("MQTT deconnecte");

  }

}

// =====================================
// 10. INITIALISATION
// =====================================

void setup() {

  Serial.begin(115200);

  // Configuration des LED et du capteur IR

  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(CAPTEUR_IR, INPUT_PULLUP);

  digitalWrite(LED_VERTE, LOW);
  digitalWrite(LED_ROUGE, LOW);

  // Initialisation I2C

  Wire.begin(21, 22);

  // Initialisation OLED

  if (!display.begin(
      SSD1306_SWITCHCAPVCC, 0x3C)) {

    Serial.println("Erreur OLED");

    while (true) {

      delay(100);

    }

  }

  afficher("Demarrage...");

  // Initialisation SPI et RFID

  SPI.begin(18, 19, 23, SS_PIN);

  rfid.PCD_Init();

  // Connexion WIFI

  WiFi.mode(WIFI_STA);

  WiFi.setAutoReconnect(true);

  WiFi.begin(ssid, password);

  afficher("Connexion WiFi...");

  // Configuration MQTT

  client.setServer(mqtt_server, mqtt_port);

  client.setCallback(callback);

  client.setSocketTimeout(2);

}

// =====================================
// 11. BOUCLE PRINCIPALE
// =====================================

void loop() {

  // Verification de la connexion WIFI

  if (WiFi.status() != WL_CONNECTED) {

    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, LOW);

    attenteReponse = false;
    resultatAffiche = false;

    afficher("WiFi deconnecte");

    delay(300);

    return;

  }

  // Verification de la connexion MQTT

  if (!client.connected()) {

    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, LOW);

    attenteReponse = false;
    resultatAffiche = false;

    reconnectMQTT();

    delay(100);

    return;

  }

  client.loop();

  // Attente de la reponse Python

  if (attenteReponse) {

    if (millis() - debutAttente >= 5000) {

      attenteReponse = false;
      resultatAffiche = true;
      debutResultat = millis();

      digitalWrite(LED_VERTE, LOW);
      digitalWrite(LED_ROUGE, HIGH);

      afficher(
        "Pas de reponse",
        "Verifier Python"
      );

    }

    return;

  }

  // Affichage du resultat pendant 3 secondes

  if (resultatAffiche) {

    if (millis() - debutResultat >= 3000) {

      resultatAffiche = false;

      accueil();

    }

    return;

  }

  // Actualisation de l'ecran

  static unsigned long dernierAffichage = 0;

  if (millis() - dernierAffichage >= 250) {

    dernierAffichage = millis();

    accueil();

  }

  // ===================================
  // CONDITION 1 : DETECTION IR
  // ===================================

  bool detectionIR =
      (digitalRead(CAPTEUR_IR) == LOW);

  if (!detectionIR) {

    // Aucun obstacle detecte
    // Lecture RFID suspendue

    return;

  }

  // ===================================
  // CONDITION 2 : LECTURE RFID
  // ===================================

  byte atqa[2];

  byte taille = sizeof(atqa);

  if (rfid.PICC_RequestA(atqa, &taille)
      != MFRC522::STATUS_OK) {

    return;

  }

  if (!rfid.PICC_ReadCardSerial()) {

    return;

  }

  // Recuperation UID

  String uid = "";

  for (byte i = 0; i < rfid.uid.size; i++) {

    if (rfid.uid.uidByte[i] < 0x10) {

      uid += "0";

    }

    uid += String(rfid.uid.uidByte[i], HEX);

  }

  uid.toUpperCase();

  Serial.println("Badge : " + uid);

  rfid.PICC_HaltA();

  rfid.PCD_StopCrypto1();

  // ===================================
  // DEUXIEME VERIFICATION IR
  // ===================================

  detectionIR =
      (digitalRead(CAPTEUR_IR) == LOW);

  if (!detectionIR) {

    Serial.println("Detection IR absente");

    accueil();

    return;

  }

  // ===================================
  // CREATION DU MESSAGE JSON
  // ===================================

  String message = String("{\"uid\":\"")
                   + uid
                   + "\",\"ir\":true}";

  Serial.println("Message JSON : " + message);

  // ===================================
  // ENVOI MQTT VERS PYTHON
  // ===================================

  uidAttendu = uid;

  attenteReponse = true;

  debutAttente = millis();

  if (client.publish(
      "rfid/scan", message.c_str())) {

    afficher(
      "Badge detecte",
      uid,
      "Identification..."
    );

  } else {

    attenteReponse = false;
    resultatAffiche = true;
    debutResultat = millis();

    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, HIGH);

    afficher("Erreur envoi MQTT");

  }

}
