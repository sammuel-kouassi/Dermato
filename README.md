This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Fonctionnalités

- Pages publiques : accueil, soins, téléconsultation, cabinet, contact, FAQ, confidentialité et mentions légales.
- Prise de rendez-vous en trois étapes (format et motif, créneau, coordonnées) sur `/rendez-vous`. Seuls les créneaux réellement libres sont proposés, calculés à partir des horaires du cabinet, des fermetures et des rendez-vous déjà pris (`GET /api/availability`), puis revérifiés côté serveur.
- Lien personnel du patient (`/rendez-vous/gerer/<jeton>`), sans compte : voir, déplacer ou annuler son rendez-vous, et rejoindre la téléconsultation. Seule une empreinte du jeton est stockée.
- Téléconsultation vidéo et vocale avec Daily.co : salle privée par rendez-vous, accès par jeton nominatif, ouverte 15 minutes avant l’heure et fermée une heure après. En mode vocal, la caméra n’est jamais activée. La dermatologue rejoint la salle comme hôte depuis `/admin`.
- E-mails (Resend) : accusé de réception, confirmation avec le lien personnel, annulation par le cabinet ; notification facultative du cabinet.
- Espace cabinet `/admin` : rendez-vous (confirmation, annulation, démarrage des appels) et horaires (plages hebdomadaires, durée des créneaux, fermetures exceptionnelles).
- Pages audio et vidéo pour tester le microphone et la caméra avant le rendez-vous.

## Configuration des réservations

1. Configurez `DATABASE_URL`, `BOOKING_HASH_SECRET` (au moins 32 caractères aléatoires), `APP_ORIGIN`, `ADMIN_PASSWORD` (au moins 16 caractères) et `ADMIN_SESSION_SECRET` (au moins 32 caractères aléatoires) dans `.env.local`, à partir des clés de `.env.example`. Ne transmettez jamais ces secrets au navigateur ni au dépôt.
2. La base est hébergée sur Neon (projet `dermato`, branche `production`). `neon env pull --project-id empty-haze-44484238 --branch production -s postgres --file .env.local` écrit `DATABASE_URL` (poolée, utilisée par l’application) et `DATABASE_URL_UNPOOLED` (directe, utilisée pour les migrations).
3. Appliquez les migrations avec `npm run db:migrate`. Le script exécute dans l’ordre les fichiers de `db/migrations/` qui ne figurent pas encore dans la table `schema_migrations` ; il peut être relancé sans risque.
4. Téléconsultation et e-mails : créez un compte Daily.co et un compte Resend (domaine d’envoi vérifié), puis renseignez `DAILY_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM` et éventuellement `PRACTICE_NOTIFY_EMAIL`. Sans ces clés, la réservation fonctionne ; les e-mails sont simplement ignorés (avertissement dans les journaux serveur) et la salle d’appel affiche « téléconsultation pas encore activée ». En production, `APP_ORIGIN` doit être l’adresse publique du site : elle sert à construire les liens des e-mails.
5. Lancez `npm run dev`, puis ouvrez `/rendez-vous`. La réponse confirme seulement la réception de la demande ; le cabinet doit confirmer le créneau.
6. Ouvrez `/admin` et utilisez le mot de passe configuré pour consulter les demandes et gérer leurs statuts. La connexion est limitée à cinq tentatives par adresse IP toutes les 15 minutes ; l’hébergeur doit transmettre correctement `x-real-ip` ou `x-forwarded-for`.

Les demandes n’enregistrent pas de symptômes, de photos ni de notes médicales. Le code limite les envois par adresse e-mail et bloque les créneaux identiques ; une protection anti-abus au niveau de l’hébergeur reste recommandée. L’accès administrateur utilise un secret partagé et une session signée valable huit heures ; configurez également une limitation de débit au niveau de l’hébergeur avant publication.

Avant la mise en production, le cabinet doit choisir un hébergeur et un fournisseur de téléconsultation adaptés à sa juridiction et à ses obligations de protection des données de santé, puis compléter et faire valider les pages légales. Daily.co propose un accord de traitement des données (DPA) et des options adaptées aux données de santé sur ses offres payantes : vérifiez-les avant d’ouvrir la téléconsultation au public.

## Tests

```bash
npm test
npm run lint
npm run build
```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

Le site utilise Newsreader (titres) et Albert Sans (texte), chargées via `next/font`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
