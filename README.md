# CINÉMONDE

Application web progressive de découverte du cinéma et des séries.

## Paramètres
- Catalogue international
- Découverte sans compte
- Compte facultatif pour la bibliothèque personnelle
- Gratuit au lancement
- Identité Prestige : noir profond et or champagne

## Stack
- Next.js App Router, React, TypeScript
- TMDB API côté serveur
- Supabase prévu pour les comptes et la synchronisation

## Démarrage
Prérequis : Node.js 20.9+.

```bash
npm install
cp .env.example .env.local
```
Ajoutez votre jeton TMDB dans `.env.local` sous `TMDB_READ_ACCESS_TOKEN`, puis :

```bash
npm run dev
```
Ouvrez http://localhost:3000.

## Recherche
- Interface : `/recherche?q=Interstellar`
- API : `/api/catalogue/recherche?q=Interstellar&type=multi`
- Types : `multi`, `movie`, `tv`, `person`

Ne jamais exposer le jeton TMDB dans une variable `NEXT_PUBLIC_*` ni dans le dépôt. Vérifier les conditions de licence et d'attribution TMDB avant toute exploitation commerciale.
