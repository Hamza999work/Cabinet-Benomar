# Cabinet BENOMAR – Avocats

Site institutionnel statique One Page à Oujda, disponible en français, arabe et anglais (`/Cabinet-Benomar/fr/`, `/Cabinet-Benomar/ar/`, `/Cabinet-Benomar/en/`). Le préfixe de déploiement est défini dans `data/site-config.json` (`basePath`). Il comprend les sections Cabinet, Avocats, Équipe, Domaines communiqués et Contact.

## Lancer le site en local

```powershell
node build.js
node serve-local.cjs
```

Ouvrir `http://127.0.0.1:8765/` ou `http://127.0.0.1:8765/Cabinet-Benomar/fr/`. Le serveur accepte le préfixe de déploiement et redirige la racine vers le français. `Ctrl+C` arrête le serveur.

Les règles `_redirects` définissent les replis pour Netlify et Cloudflare Pages. `404.html` est le repli statique localisé prévu pour GitHub Pages.

## Configuration et contenus

- `data/site-config.json` : identité, `basePath` GitHub Pages, coordonnées communiquées, horaires, liens Google Maps basés sur l’adresse et état de publication.
- `data/onepage.json` : textes, métadonnées et libellés traduits.
- `data/lawyers.json`, `data/team.json` : profils et équipe.
- `data/practice-area-descriptions.json` : descriptions neutres des six domaines communiqués.

Le formulaire WhatsApp est activé dans la configuration. Il valide les champs localement puis ouvre WhatsApp avec une demande préremplie; il n’envoie ni ne conserve les données sur un serveur. L’adresse e-mail et le numéro WhatsApp proviennent des coordonnées fournies. La carte utilise une recherche à partir de l’adresse, sans coordonnées GPS inventées.

Le logo source et les photographies d’origine sont conservés. `node build.js` génère les variantes WebP, les pages trilingues et les favicons à partir des ressources disponibles.

## Publication et référencement

Le domaine n’est pas configuré et `professionalPublicationAuthorized` reste `false`. Les pages conservent `noindex,nofollow`, le sitemap reste vide et `robots.txt` bloque l’exploration. Les URLs canoniques et hreflang ne sont générées qu’après configuration d’un domaine. Le chemin projet `/Cabinet-Benomar/` reste utilisé par les ressources, les langues, l’index et le repli 404. Aucun déploiement public ni approbation professionnelle n’est revendiqué.

Les sections Mentions légales et Confidentialité ne sont pas incluses dans le site.

## Vérifications

```powershell
node build.js
node validate.js
node audit-browser.cjs
node audit-callback.cjs
node audit-visual.cjs
```

`audit-browser.cjs` teste les trois langues aux largeurs 375, 390, 768, 1024, 1440 et 1920 px, ainsi que les ancres, le menu mobile, le changement de langue, les accordéons, le clavier et la réduction du mouvement. `audit-callback.cjs` vérifie la validation locale et le message WhatsApp préparé.

Lighthouse a été exécuté localement sur `/fr/`, `/ar/` et `/en/`; le SEO reste volontairement limité par le verrou d’indexation.
