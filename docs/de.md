# Google Classroom

Hausaufgaben und Abgabetermine der Schüler aus Google Classroom.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Google Classroom** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration liest Google Classroom als **Schüler** über die offizielle API, mit Ihren eigenen OAuth-Zugangsdaten (Cloud-Zugriff, Internet erforderlich).

1. Erstellen Sie in der [Google Cloud Console](https://console.cloud.google.com/) ein Projekt und aktivieren Sie die **Google Classroom API**.
2. Erstellen Sie eine **OAuth-Client-ID** und notieren Sie Client-ID und Client-Secret.
3. Holen Sie ein **Refresh-Token** für das Google-Konto des Schülers mit den Scopes `https://www.googleapis.com/auth/classroom.courses.readonly` und `https://www.googleapis.com/auth/classroom.coursework.me.readonly` (z. B. mit dem OAuth 2.0 Playground und Ihrem eigenen Client).
4. Fügen Sie die drei Werte im Tab **Konfiguration** ein. **Verbindung testen** prüft sie.

Optionale Einstellungen: das Zeitfenster „bald fällig“ (standardmäßig 48 Stunden) und das Aktualisierungsintervall (standardmäßig 15 Minuten). Die Geheimnisse speichert Gladys; sie landen nie in den Logs.

## Nutzung

Erstellen Sie das Gerät **Google Classroom** über die Erkennung der Integration. Es hat drei Zähler mit Verlauf: offene, bald fällige und überfällige Aufgaben. Bereits abgegebene Aufgaben werden ignoriert; eine Aufgabe ohne Uhrzeit ist am Ende ihres Tages (UTC) fällig.

## Szenen und Dashboards

**Auslöser**: _Neue Aufgabe_ (eine Lehrkraft hat sie gestellt) und _Aufgabe bald fällig_ (eine offene Aufgabe tritt in das Zeitfenster ein), je einmal pro Aufgabe, mit optionalem Kursfilter und Kurs, Titel und Frist als Variablen. Die allererste Synchronisierung erfasst nur die vorhandenen Aufgaben.

**Aktion**: _Aufgaben aktualisieren_ liest Google Classroom sofort und liefert die Zähler (`pending`, `due_soon`, `overdue`).

**Widget**: _Aufgaben_ zeigt die drei Zähler, die nächsten Aufgaben und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-google-classroom/issues).
