# Einzbern

Einzbern est un moteur de mémoire de projet pour les assistants de programmation. Dans une nouvelle session, vous pouvez retrouver la raison d’une modification, remonter à la décision d’origine et repérer les tests qui restent à exécuter. [Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate) est la compétence qui guide votre assistant pour installer le moteur, consulter les données et consigner les résultats. Les deux projets publient leurs versions ensemble, sous le même numéro.

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Français**

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## Premiers pas

Utilisez Node.js 24.0.0 ou une version ultérieure avec npx. Dans votre projet, exécutez cette commande et choisissez votre assistant et la portée de l’installation. Pour installer une version précise ou travailler hors ligne, consultez [Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate).

**POSIX / PowerShell**

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

À la racine du projet, demandez à votre assistant de charger Mana Orchestrate.

> Installe la version d’Einzbern qui correspond à la compétence. Indique-moi d’abord où sera stockée la bibliothèque du projet et quels fichiers et paramètres de l’hôte seront modifiés. Attends ma confirmation.

Vérifiez la version et la provenance du moteur avant de le télécharger. Si vous disposez déjà de l’archive correspondante, fournissez-la à l’assistant d’installation. Créez une bibliothèque pour un nouveau projet. Si vous changez d’ordinateur, restaurez la bibliothèque existante. Si le moteur est déjà installé, vérifiez sa version et son état avant de décider d’une mise à jour. Si des données semblent manquer, contrôlez l’emplacement de la bibliothèque avant d’en créer une autre.

## Vérifier l’installation

À la racine du projet, utilisez le bloc adapté à votre interpréteur de commandes. La première commande Node teste le lanceur. La seconde analyse le projet en lecture seule.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine/einzbern.mjs"
node $launcher engine-list
node $launcher doctor --project .
```

- **Moteur** — Comparez `current.version` à la version attendue et vérifiez que le contrôle `engine-version` réussit. Si le lanceur ne démarre pas, vérifiez `EINZBERN_HOME` et la version de Node.js.
- **Hôte** — Examinez le champ `ok` de `doctor` et les contrôles des copies de la compétence, des sections gérées et des hooks applicables. Une fois la configuration terminée, essayez la requête en lecture seule ci-dessous dans une nouvelle session pour vérifier que l’assistant retrouve le texte original dans la bonne bibliothèque.

Claude Code et Codex disposent chacun de leur propre configuration des hooks. Pour vérifier la délégation native de tâches dans Codex, ajoutez `--codex-admission codex-admission.json` à la commande `doctor`. Utilisez un fichier d’observation produit par l’App Server concerné au cours des cinq dernières minutes et vérifiez que `hooks-present.detail.codexGuard.ready=true`. Sans observation valide, la disponibilité de la délégation reste à confirmer.

DeepSeek Harness exécute les hooks via une extension. Dot n’installe aucun hook natif. Pour Kiro, Antigravity, Devin et OpenCode, suivez les instructions de la compétence propres à votre hôte afin de vérifier les fonctions disponibles.

## Transmettre une décision à la session suivante

Imaginons que vous mainteniez l’export des commandes. Les formules des feuilles de calcul de vos clients référencent des colonnes fixes. Changer leur ordre fausserait les résultats. Consignez à la fois la contrainte de compatibilité et la façon de la vérifier.

> Note dans le compte rendu notre décision de conserver l’ordre des colonnes du CSV et d’ajouter les nouvelles à la fin. Explique pourquoi. Relie cette décision au ticket d’export existant et ajoute un test avec l’ancienne feuille aux critères d’acceptation. Donne-moi les identifiants des enregistrements.

Le lendemain, ouvrez une nouvelle session. Vérifiez que l’assistant retrouve la décision à partir de la seule question.

> En lecture seule, peut-on changer l’ordre des colonnes exportées ? Cite le texte de la décision et son identifiant, vérifie les éventuelles révisions et indique les justificatifs qui manquent au ticket.

Utilisez les identifiants trouvés pour consulter le texte original, son champ d’application et les décisions ultérieures. Si la recherche ne donne rien, vérifiez la bibliothèque associée au répertoire courant et cherchez « CSV » ou « ancienne feuille » avant de conclure qu’une règle s’applique.

> Ouvre le nouvel export dans l’ancienne feuille et vérifie les résultats des formules. Consigne dans le ticket les résultats observés et les étapes pour les reproduire, puis relis son état. Liste séparément les contrôles non effectués.

Vérifiez que le ticket indique bien `done` et comparez les résultats aux critères d’origine. Si l’ancienne feuille manque, signalez l’absence de cet échantillon et laissez le contrôle en attente.

## Gérer et partager les données

La bibliothèque `.ether/` contient les tickets, les comptes rendus, les fiches de connaissances et les paramètres. Vous pouvez la placer dans le projet ou ailleurs. Un registre local associe chaque projet à sa bibliothèque. Dans Atelier, consultez les enregistrements et choisissez les principes à activer pour le projet. Avant toute modification, examinez les sections gérées dans `AGENTS.md` et comparez les éventuelles retouches manuelles.

Le moteur n’intègre aucun client de télémétrie. Les contenus consultés peuvent entrer dans le contexte du modèle. Leur traitement dépend de l’hôte. Évitez de consigner des secrets ou des données brutes de clients. Avant tout partage, vérifiez qui peut lire l’intégralité de la bibliothèque. La file d’écriture locale coordonne les opérations sur un seul appareil. Écrivez à tour de rôle et attendez la fin de la synchronisation avant de changer d’appareil.

Pour mettre Einzbern en pause, demandez d’abord à l’assistant de vérifier son état avec `user-switch --action status`. L’action `disable` suspend Einzbern pour tous les projets de votre compte sur cet appareil. Vos données restent en place et `enable` réactive le moteur.

## Pour aller plus loin

[Installation](/docs/wiki/Install-Wizard.md) · [Commandes](/docs/wiki/CLI-Reference.md) · [Synchronisation](/docs/wiki/Multi-Device-and-Cloud.md) · [Assistance](/SUPPORT.md) · [Contributions](/CONTRIBUTING.md) · [Sécurité](/SECURITY.md) · [Confidentialité](/PRIVACY.md)
