# Studio histoires courtes

Un site qui fabrique des vidéos verticales (TikTok, Reels, Shorts) qui racontent une histoire :

1. Tu écris une idée, puis tu choisis le genre, la durée, le style et la voix.
2. Claude écrit le script en scènes et dessine une illustration par scène.
3. Une voix française lit la narration. Elle est calculée dans ton navigateur, gratuitement.
4. Les sous-titres s'affichent mot par mot, avec de la musique et des zooms lents sur les images.
5. Tu exportes un fichier MP4 en 720×1280, voix comprise. Sur les navigateurs qui ne savent pas faire de MP4, c'est un fichier WebM.

Tout tourne dans le navigateur. Il n'y a pas de serveur à faire tourner : ce sont des fichiers statiques.

## Mise en ligne avec GitHub Pages

1. Sur GitHub, ouvre le dépôt, puis **Settings → Pages**.
2. Dans **Source**, choisis **Deploy from a branch**, la branche `main` et le dossier `/ (root)`, puis **Save**.
3. Au bout d'une minute, le site est en ligne à l'adresse `https://<ton-nom>.github.io/<nom-du-depot>/`.

## Clé API Anthropic

Le script et les illustrations utilisent l'API Anthropic avec ta propre clé :

- Tu la crées sur https://console.anthropic.com/settings/keys.
- Tu la colles dans **Réglages IA**. Elle reste dans ton navigateur et n'est envoyée qu'à `api.anthropic.com`.
- Tu paies la consommation sur ton compte Anthropic. Pour réduire le coût, choisis Claude Haiku 5.5 ou les illustrations « Simples ».
- Comme la clé est dans le navigateur, ne mets pas ce site sur un ordinateur partagé.

Sans clé, le site marche quand même. Tu écris ton propre script (« Écrire mon propre script, sans IA »), puis la voix, les sous-titres et l'export fonctionnent normalement.

## Voix

Les voix sont des modèles [Piper](https://github.com/rhasspy/piper) :

- **Tom** (homme) et **Siwis** (femme).
- Au premier usage, le site les télécharge depuis Hugging Face (`rhasspy/piper-voices`), soit environ 63 Mo par voix et 30 Mo de moteur. Ensuite, elles restent dans le cache du navigateur.
- Le moteur (ONNX Runtime Web et espeak-ng) est dans le dossier `voix/`.

## Tester en local

```bash
python3 -m http.server 8000
```

Puis ouvre http://localhost:8000. Ouvrir directement le fichier `index.html` ne marche pas pour la voix.

## Licences

Voir `voix/LICENCES.md`.
