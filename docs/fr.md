# Google Classroom

Devoirs et échéances des élèves, depuis Google Classroom.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Google Classroom** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

L'intégration lit Google Classroom en tant qu'**élève** via l'API officielle, avec vos propres identifiants OAuth (accès cloud, internet requis).

1. Dans la [console Google Cloud](https://console.cloud.google.com/), créez un projet et activez l'**API Google Classroom**.
2. Créez un **ID client OAuth** et notez l'ID client et le secret client.
3. Obtenez un **jeton d'actualisation** pour le compte Google de l'élève avec les portées `https://www.googleapis.com/auth/classroom.courses.readonly` et `https://www.googleapis.com/auth/classroom.coursework.me.readonly` (par exemple avec l'OAuth 2.0 Playground, en utilisant votre propre client).
4. Collez les trois valeurs dans l'onglet **Configuration**. Le bouton **Tester la connexion** les vérifie.

Réglages facultatifs : la fenêtre « bientôt » (48 heures par défaut) et l'intervalle de rafraîchissement (15 minutes par défaut). Les secrets sont stockés par Gladys et jamais écrits dans les logs.

## Utilisation

Créez l'appareil **Google Classroom** depuis la découverte de l'intégration. Il a trois compteurs, avec historique : devoirs à rendre, devoirs bientôt dus, devoirs en retard. Les devoirs déjà rendus sont ignorés ; un devoir sans heure est dû à la fin de sa journée (UTC).

## Scènes et tableaux de bord

**Déclencheurs** : _Nouveau devoir_ (un enseignant en a publié un) et _Devoir bientôt dû_ (un devoir à rendre entre dans la fenêtre), chacun émis une fois par devoir, avec un filtre de cours facultatif et le cours, le titre et l'échéance comme variables. La toute première synchronisation enregistre seulement les devoirs existants.

**Action** : _Actualiser les devoirs_ lit Google Classroom tout de suite et renvoie les compteurs (`pending`, `due_soon`, `overdue`).

**Widget** : _Devoirs_ affiche les trois compteurs, les prochains devoirs et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-google-classroom/issues).
