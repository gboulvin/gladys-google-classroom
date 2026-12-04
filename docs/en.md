# Google Classroom

Homework and deadlines of your students, from Google Classroom.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Google Classroom** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration reads Google Classroom as a **student** through the official API, with your own OAuth credentials (cloud access, internet required).

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable the **Google Classroom API**.
2. Create an **OAuth client ID** and note the client ID and the client secret.
3. Get a **refresh token** for the Google account of the student with the scopes `https://www.googleapis.com/auth/classroom.courses.readonly` and `https://www.googleapis.com/auth/classroom.coursework.me.readonly` (for example with the OAuth 2.0 Playground, using your own client).
4. Paste the three values in the **Configuration** tab. Use **Test the connection** to check them.

Optional settings: the "due soon" window (48 hours by default) and the refresh interval (15 minutes by default). The secrets are stored by Gladys and never written to the logs.

## Usage

Create the **Google Classroom** device from the integration's discovery. It has three counters, with history: open assignments, assignments due soon, overdue assignments. Assignments already turned in are ignored; an assignment without a time is due at the end of its day (UTC).

## Scenes and dashboards

**Triggers**: _New assignment_ (a teacher posted one) and _Assignment due soon_ (an open assignment enters the window), each fired once per assignment, with an optional course filter and the course, title and deadline as variables. The very first sync only records the existing assignments.

**Action**: _Refresh assignments_ reads Google Classroom now and returns the counters (`pending`, `due_soon`, `overdue`).

**Widget**: _Assignments_ shows the three counters, the next assignments and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-google-classroom/issues).
