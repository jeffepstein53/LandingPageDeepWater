# Landing page de Deepwater Mark 4

La page de présentation de [Deepwater Mark 4](https://github.com/jeffepstein53/DeepwaterMark4), terminal de marché pour Windows 64 bits.

En ligne : https://deepwater-eight.vercel.app

Une page, en français, sans bibliothèque ni étape de compilation. Vercel la remet en ligne à chaque envoi sur la branche `main`.

## Voir la page chez soi

```sh
python -m http.server 4173
```

Puis ouvrir http://localhost:4173. Un serveur est nécessaire : le globe lit sa carte par une requête, qu'un fichier ouvert directement ne permet pas.

## Ce qu'il y a dedans

| Fichier | Rôle |
|---|---|
| `index.html` | Tous les textes de la page |
| `assets/style.css` | Mise en forme, couleurs du thème « Deepwater » du programme |
| `assets/app.js` | Visite des 8 onglets, heures de marché, jauge, thèmes, dernière version |
| `assets/globe.js` | Le globe de points, porté depuis `src/ui/DotGlobe.cpp` |
| `assets/captures/` | Captures du programme, en 2880 et 1440 pixels de large |
| `assets/globe-land.pbm` | Terres du globe, d'après Natural Earth (domaine public) |
| `assets/fonts/` | JetBrains Mono et Chakra Petch (licence SIL OFL 1.1, voir `OFL.txt`) |
| `assets/og.png` | Image affichée quand on partage le lien |

## Version et téléchargement

La page demande à GitHub la dernière version publiée de Deepwater Mark 4 : le bouton « Télécharger » mène alors au fichier `.exe` et la ligne de version se met à jour seule. Sans réponse, le bouton mène à la page de la dernière version. Le navigateur du visiteur contacte donc `api.github.com` ; la page n'utilise ni traceur ni cookie.

## Ce qui est daté

Les captures viennent du programme 0.4.5, dans un profil d'essai neuf, le 26 novembre 2026. Les titres de presse et la télé sont masqués ; le journal montre les trades d'exemple inventés par le programme. Les chiffres du bandeau, des marques du globe, de la jauge, du tableau des taux et de l'exemple avec Claude sont ceux du relevé du 26 novembre 2026 à 13 h 35 : ils sont signalés comme tels et ne se mettent pas à jour. Seules les heures de marché sont calculées en direct par le navigateur.

Après une version du programme qui change ses pages, refaire les captures et revoir les textes.
