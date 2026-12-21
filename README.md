# Studio histoires courtes

Un site gratuit qui transforme un dialogue écrit en vidéo verticale animée (TikTok, Reels, Shorts).

## Dialogues animés (page d'accueil)

Tu écris une réplique par ligne, sous la forme `NOM : texte`. Le site fait le reste :

- **Personnages :** il dessine les personnages. Il y a 8 apparences : homme, femme, garçon, fille, grand-père, grand-mère, monstre et robot. Tu peux changer la couleur et la peau de chacun.
- **Animation :** chaque personnage parle avec la bouche synchronisée sur sa voix, cligne des yeux, fait des gestes et regarde celui qui parle.
- **Voix :** chaque personnage a sa voix. Il y en a 10 : Tom, Pierre, Siwis, Jessica, petite fille, petit garçon, vieil homme, vieille dame, monstre et robot.
- **Caméra :** elle passe du plan large au gros plan sur celui qui parle.
- **Vidéo :** il ajoute les sous-titres mot par mot, avec le nom de celui qui parle, et la musique, puis il exporte un fichier MP4 en 720×1280. Sur les navigateurs qui ne savent pas faire de MP4, c'est un fichier WebM.

Ce que tu peux écrire en plus des répliques :

- **Émotions** entre parenthèses : `LÉA (effrayée) : …`. Le site reconnaît effrayé, en colère, content, triste, surpris, crie et murmure.
- **Mouvements :** `(s'approche)`, `(recule)`, `(arrive)`, `(part)`.
- **Décor :** `[décor : forêt]`, au choix chambre, salon, rue, forêt, métro ou parc.
- **Titre :** `Titre : …`.
- **Narration :** `NARRATEUR : …`, sans personnage à l'écran.

Un personnage qui parle pour la première fois après les deux premières répliques entre en scène à ce moment-là.

L'ancien mode (une histoire illustrée avec voix off) reste disponible dans `classique.html`.

## Mise en ligne avec GitHub Pages

1. Sur GitHub, ouvre le dépôt, puis **Settings → Pages**.
2. Dans **Source**, choisis **Deploy from a branch**, la branche `main` et le dossier `/ (root)`, puis **Save**.
3. Au bout d'une minute, le site est en ligne à l'adresse `https://<ton-nom>.github.io/<nom-du-depot>/`.

## Clé API Anthropic (facultative, ancien mode seulement)

Elle ne sert qu'à l'onglet « Générer avec Claude » de `classique.html`. Les dialogues animés n'en ont pas besoin.

- Tu la crées sur https://console.anthropic.com/settings/keys.
- Tu la colles dans l'onglet « Générer avec Claude ». Elle reste dans ton navigateur et n'est envoyée qu'à `api.anthropic.com`.
- Tu paies la consommation sur ton compte Anthropic. Pour réduire le coût, choisis Claude Haiku 5.5 ou les illustrations « Simples ».
- Comme la clé est dans le navigateur, ne mets pas ce site sur un ordinateur partagé.

## Voix

Les voix sont des modèles [Piper](https://github.com/rhasspy/piper) :

- Il y en a trois modèles : Tom, Siwis, et « UPMC », qui contient Jessica et Pierre. Les voix d'enfant, de vieillard, de monstre et de robot sont ces mêmes voix, avec une hauteur modifiée.
- Au premier usage, le site les télécharge depuis Hugging Face (`rhasspy/piper-voices`), soit 63 à 77 Mo par modèle et 30 Mo de moteur. Ensuite, elles restent dans le cache du navigateur.
- Le moteur (ONNX Runtime Web et espeak-ng) est dans le dossier `voix/`.

## Tester en local

```bash
python3 -m http.server 8000
```

Puis ouvre http://localhost:8000. Ouvrir directement le fichier `index.html` ne marche pas pour la voix.

## Licences

Voir `voix/LICENCES.md`.
