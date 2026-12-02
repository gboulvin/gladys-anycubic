# Anycubic

Imprimantes 3D Anycubic sur votre réseau local : progression, températures et événements d'impression dans Gladys.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Anycubic** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

L'intégration parle à l'imprimante **en local**, via le broker MQTT que l'imprimante fait tourner en mode LAN. Aucun compte Anycubic ni jeton cloud n'est nécessaire.

1. Activez le **mode LAN** sur l'imprimante. Attention : activer le mode LAN retire l'imprimante de votre compte Anycubic, et le désactiver ne la remet pas.
2. Ouvrez l'onglet **Configuration** de l'intégration et renseignez :
   - **Adresse de l'imprimante** : son adresse IP (ou son nom d'hôte) ;
   - **Identifiant de l'imprimante** : celui qui apparaît dans les topics MQTT (`.../printer/public/<modèle>/<identifiant>/...`) ;
   - **Port du broker** (9883 par défaut), **Connexion** (TLS par défaut) et, si l'imprimante les demande, l'**utilisateur MQTT** et le **mot de passe**.
3. Cliquez sur **Tester la connexion** pour vérifier que l'imprimante répond.

L'imprimante ne sert qu'un client LAN à la fois : fermez d'abord les autres outils connectés (Home Assistant, slicer).

## Utilisation

Une fois configurée, l'appareil **Imprimante** apparaît dans la liste de découverte de Gladys. Ajoutez-le : il expose l'état d'impression, la progression (%), le temps restant, les températures de la buse et du plateau, la couche en cours et le nom du fichier. L'imprimante envoie elle-même ses valeurs, sans interrogation périodique.

## Scènes et tableaux de bord

Déclencheurs :

- **Impression démarrée** : filtre par imprimante ; variable `file_name`.
- **Impression terminée** : filtres par imprimante et résultat (terminée, échouée, annulée) ; variables `file_name` et `result`.
- **Imprimante hors ligne** : la connexion à l'imprimante est perdue ; variable `printer_name`.

Action :

- **Lire l'état de l'impression** : sorties `state`, `progress`, `remaining_minutes` et `online`, utilisables par les actions suivantes de la scène.

Widget **État de l'imprimante** : état d'impression, connexion, jauge de progression, températures de la buse et du plateau, et un bouton de test de la connexion.

## Limites

- Seule la connexion locale est implémentée : le cloud Anycubic, les emplacements de filament ACE et la caméra ne sont pas encore pris en charge.
- Le format des rapports et les topics MQTT suivent le firmware Anycubic tel que la communauté le documente ; ils n'ont pas été vérifiés sur tous les modèles. Signalez toute imprimante dont les valeurs n'apparaissent pas.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-anycubic/issues).
