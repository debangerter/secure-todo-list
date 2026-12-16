# Security-Probleme und Fixes

## Risikomatrix

| # | Problem | L | I | Risk | E |
| --- | --- | --- | --- | --- | --- |
| 1 | Any logged-in user can open the admin user list, and its page source contains all passwords | 5 | 5 | 25 | 1 |
| 2 | SQL injection (7 places, several reachable without login) | 5 | 5 | 25 | 2 |
| 3 | Login state is just cookies the browser can edit, so anyone can pretend to be anyone | 5 | 5 | 25 | 3 |
| 4 | Passwords are stored and compared in plain text | 5 | 5 | 25 | 3 |
| 5 | Users can read or change other users' tasks (IDOR); search works without login | 5 | 4 | 20 | 2 |
| 6 | Cross-site scripting (XSS) in several places | 5 | 4 | 20 | 2 |
| 7 | One bad request crashes the server; DB connections are never closed | 5 | 4 | 20 | 2 |
| 8 | Passwords, secrets and default accounts are committed to the repo | 4 | 5 | 20 | 2 |
| 9 | Server-side request forgery (SSRF) in `/search` | 4 | 4 | 16 | 2 |
| 10 | The app connects to the database as `root` | 4 | 4 | 16 | 2 |
| 11 | Login data is sent in the URL; password field shows plain text | 5 | 3 | 15 | 1 |
| 12 | Sensitive data (cookies, passwords) written to logs | 5 | 3 | 15 | 1 |
| 13 | Weak session and cookie settings | 4 | 3 | 12 | 2 |
| 14 | No protection against password guessing (no rate limit) | 4 | 3 | 12 | 2 |
| 15 | No HTTPS, only plain HTTP on port 80 | 3 | 4 | 12 | 2 |
| 16 | Login reveals which usernames exist | 5 | 2 | 10 | 1 |
| 17 | Outdated or unpinned dependencies | 3 | 3 | 9 | 1 |
| 18 | No CSRF protection | 3 | 3 | 9 | 2 |
| 19 | Missing security headers | 4 | 2 | 8 | 1 |
| 20 | Missing input validation | 3 | 2 | 6 | 1 |
| 21 | Inconsistent or dead auth code; errors are ignored | 2 | 2 | 4 | 1 |

## Fixes

|Problem|File|Beschreibung|Fix|
|-|-|-|-|
|Applikation startet mit `nodemon`|package.json|`"scripts": {"start": "../node_modules/.bin/nodemon --legacy-watch app/app.js"},`|`"scripts": {"start": "node app.js"},`|
|MariaDB und Root-Datenbankzugriff|`containerfiles/Containerfile.db`, `docker-compose/compose.app.yml`, `db/init/01_schema.sql`, `app/fw/migrate.js`|Datenbank und Anwendung nutzen MariaDB beziehungsweise den privilegierten Datenbankbenutzer.|PostgreSQL mit den Schemas `config` und `security`; die Anwendung verbindet sich als eigener Benutzer `todo-list`, und die Initialdaten werden beim ersten Start migriert.|
|SQL-Injection in Datenbankabfragen|`app/login.js`, `app/edit.js`, `app/savetask.js`, `app/search/v2/index.js`, `app/user/tasklist.js`, `app/fw/header.js`|Eingaben wurden direkt in SQL-Abfragen eingesetzt.|PostgreSQL-Abfragen verwenden gebundene Parameter; UUID-Eingaben werden vor der Abfrage validiert.|
|Anwendung läuft als Root|`containerfiles/Containerfile.web`|Ein privilegierter Containerbenutzer könnte bei einem kompromittierten Prozess den Schaden vergrößern.|Der Container startet bereits mit `USER node` und damit als nicht privilegierter Benutzer.|
