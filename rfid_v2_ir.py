import paho.mqtt.client as mqtt
import mysql.connector
import json
import re
from getpass import getpass

# 1. Connexion MySQL

db = mysql.connector.connect(
    host="localhost",
    user="root",
    password=getpass("Mot de passe MySQL : "),
    database="rfid_complet",
    autocommit=True
)

print("MySQL connecte")


# 2. Connexion MQTT

def on_connect(client, userdata, flags,
               reason_code, properties):

    if reason_code == 0:

        print("MQTT connecte")
        client.subscribe("rfid/scan")

    else:

        print("Erreur connexion MQTT")


# 3. Reception du message JSON

def on_message(client, userdata, msg):

    if msg.retain:
        return

    try:

        donnees = json.loads(msg.payload.decode())

        if not isinstance(donnees, dict):
            return

        uid = donnees.get("uid")

        if not isinstance(uid, str):
            return

        uid = uid.strip().upper()

        if not re.fullmatch(
            r"(?:[0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})",
            uid
        ):
            print("UID invalide")
            return

        detection_ir = donnees.get("ir")

        print("----------------------------")
        print("Badge recu :", uid)
        print("Detection IR :", detection_ir)

    except (ValueError, UnicodeError):

        print("Message JSON invalide")
        return


    # 4. Verification du capteur IR

    if detection_ir is not True:

        print("Condition IR : NON")
        print("Presence non enregistree")

        client.publish(
            "rfid/response",
            uid + "|IR_ABSENT||"
        )

        return


    # 5. Recherche du badge dans MySQL

    try:

        db.ping(reconnect=True)

        with db.cursor() as cursor:

            cursor.execute(
                """
                SELECT nom, prenom
                FROM personnes
                WHERE uid = %s
                """,
                (uid,)
            )

            personne = cursor.fetchone()


            # 6. Double condition IR ET RFID

            if detection_ir is True and personne:

                nom, prenom = personne

                print("Condition IR : OK")
                print("Condition RFID : OK")
                print("Bonjour", prenom, nom)

                cursor.execute(
                    """
                    INSERT INTO presences
                    (uid, jour, heure)

                    VALUES
                    (%s, CURDATE(), CURTIME())

                    ON DUPLICATE KEY UPDATE id = id
                    """,
                    (uid,)
                )

                if cursor.rowcount == 1:

                    print("Presence enregistree")

                    reponse = (
                        uid + "|OK|" +
                        prenom + "|NOUVEAU"
                    )

                else:

                    print("Presence deja enregistree")

                    reponse = (
                        uid + "|OK|" +
                        prenom + "|DEJA"
                    )


            # 7. Badge inconnu

            else:

                print("Condition IR : OK")
                print("Condition RFID : NON")
                print("Badge inconnu")
                print("Presence refusee")

                reponse = uid + "|REFUSE||"


    # 8. Gestion des erreurs

    except mysql.connector.Error as erreur:

        print("Erreur MySQL :", erreur)

        reponse = uid + "|ERREUR||"


    # 9. Reponse vers ESP32

    client.publish("rfid/response", reponse)

    print("Reponse envoyee :", reponse)
    print("----------------------------")


# 10. Demarrage MQTT

client = mqtt.Client(
    mqtt.CallbackAPIVersion.VERSION2
)

client.on_connect = on_connect
client.on_message = on_message

client.connect("127.0.0.1", 1883, 60)

client.loop_forever()