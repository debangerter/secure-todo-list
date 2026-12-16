# Setup Guide

## Docker Compose

Für das [compose](docker-compose/compose.app.yml) file werden folgende Environment Variabeln benötigt:

|Variable|Beschreibung|
|--|--|
|`$POSTGRES_PASSWORD`|PostgreSQL-Server Passwort für den Serverzugriff|
|`$DB_PWD`|Passwort für den Zugriff auf die Datenbank|

Dazu kann ein `.env` File erstellt werden und dem docker-compose Befehl mitgegeben werden.

```shell
docker-compose -f docker-compose/compose.app.yml --env-file .env up -d
```
