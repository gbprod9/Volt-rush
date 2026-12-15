# Volt Rush

Jeu d'arène 2D (HTML5 Canvas, sans dépendance). **Charge ton boost. Fonce dans les autres. Vole la couronne.**

Des matchs de 90 secondes contre 9 adversaires : ramasse les orbes pour recharger ton boost,
percute tes rivaux en plein boost pour les éjecter (+100 points, combos jusqu'à x5), vole la couronne
et termine en tête du classement pour gagner des jetons.

## Jouer

Double-clique sur `index.html` (ou sur `volt-rush.html`, la version en un seul fichier).
Aucun serveur requis, aucune installation. Le jeu tourne aussi sur mobile.

Pour jouer en ligne : active **GitHub Pages** dans les réglages du dépôt (Source : `main`, dossier `/`) —
`index.html` est à la racine, le jeu est jouable directement depuis le navigateur.

## Contrôles

| Action | Clavier / souris | Tactile |
|---|---|---|
| Conduire | Souris (le bolide suit le curseur) ou WASD / flèches | Joystick virtuel (glisser) |
| Boost | Espace, Shift ou clic maintenu | Bouton BOOST |
| Rejouer | R ou Entrée (écran de fin) | Bouton Rejouer |
| Menu / fermer | Échap | Bouton Menu |

Astuce : percute un adversaire **en boost** pour faire un KO. Un KO sur le porteur de la couronne
te donne la couronne — et les points qui vont avec.

## Garage et boutique

Personnalise ton bolide avec les jetons gagnés en match (1 jeton par 8 points + bonus de fin de match :
25 de base, 150 pour une victoire, 70 pour un podium) :

- **Carrosseries** : Volt, Citron, Damier, Circuit, Holo, et les exclusives Sunset 84, Biohazard, Nébuleuse
- **Sillages** : Néon, Flammes, Pixels, Prisme, Laser 84, Bave, Comète
- **Explosions de KO** : Étincelles, Confettis, Vortex, Supernova, Game Over, Acide, Trou noir
- **Packs thématiques** : Synthwave, Toxique, Cosmos — et 4 niveaux de rareté (Commun, Rare, Épique, Légendaire)

Les achats de jetons affichés dans la boutique sont **simulés (aucun débit)** : c'est un prototype,
les paiements réels ne sont pas branchés.

## Fonctionnalités

- Arène 2D avec caméra suiveuse, particules, secousses d'écran et effets de KO
- 9 adversaires (bots) avec noms et styles aléatoires, classement en direct
- Orbes d'énergie, bonus (bouclier, aimant, overdrive), combos et couronne
- Sons en Web Audio (bouton Son pour couper), vibrations sur mobile
- Progression sauvegardée en local (pseudo, meilleur score, jetons, inventaire)
- Bonus de connexion quotidien (+100 jetons) et astuces affichées sur l'écran titre
- Version en un seul fichier (`volt-rush.html`) régénérable avec `python3 build.py`

## Structure

| Fichier | Rôle | À modifier pour |
|---|---|---|
| `js/config.js` | Réglages et catalogue | Équilibrage, nouveaux items, prix, packs |
| `js/sim.js` | Simulation pure, sans DOM | Règles du jeu ; tournera côté serveur |
| `js/render.js` | Dessin Canvas, particules | Nouveaux styles de skins, sillages, explosions |
| `js/audio.js` | Sons Web Audio | Effets sonores |
| `js/services.js` | Compte, persistance, paiement | Comptes, base de données, Stripe |
| `js/ui.js` | HUD, garage, boutique | Interface |
| `js/main.js` | Boucle et entrées | Contrôles, futur client réseau |

## Étapes suivantes

1. **Multijoueur** : faire tourner `VR.Sim` sur un serveur Node (WebSocket ou Colyseus), envoyer `{x, y, boost}` depuis le client,
   renvoyer des snapshots de l'état. Ajouter interpolation et prédiction côté client.
2. **Comptes et base de données** : remplacer `VR.Storage` / `VR.Account` par des appels API (Supabase, Postgres...).
3. **Stripe** : remplacer `VR.Payments.purchase` par une session Checkout créée côté serveur.
   Créditer les jetons uniquement depuis le webhook signé, de façon idempotente.
4. **Avant d'encaisser** : solde, inventaire, scores et gains doivent être autoritaires côté serveur.
   Aujourd'hui tout est dans `localStorage` et modifiable par le joueur.
