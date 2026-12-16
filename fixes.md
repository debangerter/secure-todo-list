# Security-Probleme und Fixes

|Problem|File|Beschreibung|Fix|
|-|-|-|-|
|Applikation startet mit `nodemon`|package.json|`"scripts": {"start": "../node_modules/.bin/nodemon --legacy-watch app/app.js"},`|`"scripts": {"start": "node app.js"},`|

