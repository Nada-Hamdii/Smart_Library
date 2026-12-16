# SmartLibrary — Tests et migrations

Depuis le dossier smart-library, avec Docker Compose et le fichier .env local, démarrer le TP et appliquer les migrations en attente. TypeORM a la synchronisation automatique désactivée.

```powershell
docker compose up -d --build
docker compose exec api npm test -- --runInBand
docker compose exec api npm run build
docker compose exec api npm run migration:show
docker compose exec api npm run migration:run
```

## Tests E2E

La base smart_library_e2e utilise un serveur MySQL sans port publié. Son stockage temporaire disparaît à chaque arrêt du service. Relancer les migrations après chaque redémarrage. Le test des emprunts vérifie aussi les confirmations dans Mailpit.

```powershell
docker compose --profile e2e up -d --wait mysql-e2e
docker compose exec -T -e DB_HOST=mysql-e2e -e DB_PORT=3306 -e DB_NAME=smart_library_e2e -e DB_USERNAME=e2e -e DB_PASSWORD=e2e-local api npm run migration:run
docker compose exec api npm run test:e2e -- --runInBand
docker compose --profile e2e stop mysql-e2e
```

## Évolution du schéma

Pour générer la prochaine migration, utiliser une base de développement à jour avec toutes les migrations existantes. Modifier les entités, puis compiler et générer le nouveau fichier.

```powershell
docker compose exec api npm run build
docker compose exec api npm run migration:generate -- src/migrations/NomDuChangement
```

Relire le SQL généré, recompiler, appliquer et tester sur la base E2E avant de reconstruire l’image. La base historique du TP a déjà été alignée sur la migration initiale. Sur une base vide, exécuter toutes les migrations normalement.

## Image de production

```powershell
docker compose config --quiet
docker build --target production -t smart-library-api:1.0 .
```

Fournir les variables DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME, JWT_SECRET, MAIL_HOST, MAIL_PORT et MAIL_FROM au conteneur. Garder DB_SYNC=false. Sauvegarder la base cible et exécuter une seule fois npm run migration:run avec la nouvelle image avant de démarrer les instances. Monter un volume persistant accessible en écriture par node sur /app/uploads.

Le fichier compose.yaml sert au TP. Garder phpMyAdmin et Mailpit sur le réseau local. L’image de production désactive Swagger. La commande docker compose --profile e2e down arrête le TP et conserve les volumes nommés. Ajouter -v supprime les données MySQL et les couvertures persistantes.
