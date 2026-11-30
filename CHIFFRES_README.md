# Chiffres 2025 — mode d'emploi

Les chiffres de l'année 2025 (rapport AG 2026) sont dans un seul fichier :
`site/src/data/chiffres-2025.json`

Chaque ligne a un **statut** parmi :
- `public`     → affiché en ligne (version grand public).
- `a_valider`  → affiché pendant la revue de Sophie (badge « à valider »), caché en ligne grand public.
- `exclu`      → jamais affiché, nulle part.

## Changer le statut d'un chiffre

1. Ouvre `site/src/data/chiffres-2025.json`.
2. Repère la ligne (son `id` ou son `libelle`).
3. Remplace la valeur de `"statut"` par `public`, `a_valider` ou `exclu`.
4. Sauvegarde, puis `npx astro build` + `npx vercel --prod --yes --force`.

## Mode revue → mode grand public

La page `src/pages/chiffres-2025.astro` filtre aujourd'hui `statut !== "exclu"` pour que Sophie voie **tout** sauf les chiffres exclus.

Quand tu veux publier **uniquement les chiffres validés**, change cette ligne dans le fichier :
```ts
const visibles = (chiffres as Chiffre[]).filter((c) => c.statut !== 'exclu');
```
en :
```ts
const visibles = (chiffres as Chiffre[]).filter((c) => c.statut === 'public');
```
puis re-build + re-déploie.

## Verrou de la page /accueil

Un code d'accès couvre `/accueil` pendant la revue (Sophie).
- Code actuel : `ccn2025` (dans `src/layouts/Base.astro`).
- Pour changer le code : modifier la constante `CODE` dans le même fichier.
- Pour retirer le verrou avant la mise en ligne : supprimer les blocs balisés « Verrou de revue » dans `src/layouts/Base.astro`.
