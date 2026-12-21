# Studio histoires courtes

Un site qui fabrique des vidéos verticales (TikTok, Reels, Shorts) qui racontent une histoire, avec voix off et sous-titres. Il y a deux façons de l'utiliser.

**J'ai déjà mon texte** (gratuit, sans clé API) :
1. Tu colles ton histoire.
2. Le site la découpe en scènes d'une ou deux phrases. Pour choisir toi-même le découpage, laisse une ligne vide entre deux scènes.
3. Le site crée la voix et exporte directement la vidéo en MP4 (720×1280), avec la voix, les sous-titres mot par mot et la musique. Sur les navigateurs qui ne savent pas faire de MP4, c'est un fichier WebM.

**Générer avec Claude** (facultatif, payant) : tu donnes une idée, et Claude écrit le script et dessine une illustration par scène, avec ta propre clé API Anthropic.

Tout tourne dans le navigateur. Il n'y a pas de serveur à faire tourner : ce sont des fichiers statiques.

## Mise en ligne avec GitHub Pages

1. Sur GitHub, ouvre le dépôt, puis **Settings → Pages**.
2. Dans **Source**, choisis **Deploy from a branch**, la branche `main` et le dossier `/ (root)`, puis **Save**.
3. Au bout d'une minute, le site est en ligne à l'adresse `https://<ton-nom>.github.io/<nom-du-depot>/`.

## Clé API Anthropic (facultative)

Elle ne sert qu'à l'onglet « Générer avec Claude ». L'onglet « J'ai déjà mon texte » n'en a pas besoin.

- Tu la crées sur https://console.anthropic.com/settings/keys.
- Tu la colles dans l'onglet « Générer avec Claude ». Elle reste dans ton navigateur et n'est envoyée qu'à `api.anthropic.com`.
- Tu paies la consommation sur ton compte Anthropic. Pour réduire le coût, choisis Claude Haiku 5.5 ou les illustrations « Simples ».
- Comme la clé est dans le navigateur, ne mets pas ce site sur un ordinateur partagé.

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
