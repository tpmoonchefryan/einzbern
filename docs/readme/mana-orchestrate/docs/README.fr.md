# ![Mana Orchestrate](mana-orchestrate.svg)

<div align="center">

**Le prochain assistant saura ce qu’il reste à faire sur le ticket d’hier.**

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Français**

[Exemples](#exemples-de-demandes) · [Relais](#passer-le-relais) · [Installer](#installation) · [Aide](#diagnostic-de-la-connexion) · [Origine](#lorigine-des-noms)

</div>

Mana Orchestrate est la compétence qui guide les assistants de programmation dans [Einzbern](https://github.com/tpmoonchefryan/einzbern). Elle indique quand consulter les fiches, où retrouver la décision d’origine et sur quel ticket enregistrer les résultats des tests. Un autre assistant peut reprendre le travail dans la même bibliothèque locale. Vous pouvez [définir vos règles et variables ou suspendre le service](#ce-que-vous-contrôlez).

## Exemples de demandes

Après [l’installation](#installation) et la connexion du projet, dites ce que vous cherchez et où l’enregistrer. Pour nommer les outils, commencez par **« Charge Mana Orchestrate et utilise Einzbern pour cette tâche. »**

**Transformer la discussion en ticket**

> Enregistre nos décisions dans le compte rendu du projet. Complète le ticket existant ou crée-le au besoin. Relis dans la bibliothèque la référence, l’état et les critères d’acceptation. Attends avant de commencer.

Nous avons vérifié ces opérations dans une bibliothèque isolée avec la version 5.10.0. Le nouveau ticket `ORDER-INIT-01` affichait `planned` avec un lien vers le compte rendu `ORDER-MIN-01`. On peut donc répondre **« Ticket ouvert, travail en attente de démarrage. »**

| Einzbern | Exemple |
| --- | --- |
| **Vérifier** | Retrouve la dernière décision sur l’export des commandes. Cite le texte et sa référence sans toucher aux fichiers ni aux tickets. |
| **Reprendre** | Classe les tickets ouverts de ce projet selon ce qui reste à faire. Distingue ceux prêts à clore, à vérifier ou en attente de ma décision. |
| **Capitaliser** | Note dans une fiche la cause de l’oubli et les étapes de reproduction. Montre-moi d’abord toute fiche similaire. |
| **Variable** | Vérifie la valeur et la source de `orders.legacy_sheet`. Si elle manque, signale-le sans deviner le chemin. |

## Ce que vous contrôlez

**Que faut-il faire à chaque fois ?** En plus du suivi automatique des décisions et de l’avancement, vous pouvez définir vos propres vérifications dans `AGENTS.md`.

> Après chaque modification de l’export des commandes, lire la variable `orders.legacy_sheet` du projet, vérifier le total dans le tableur indiqué et noter le résultat sur le ticket.

Einzbern gère uniquement le texte entre `einzbern:section` et `einzbern:section-end`. **Modifiez librement le reste.** Si vous retouchez le texte entre ces repères, la prochaine mise à jour conserve vos modifications et signale la section à vérifier.

Si votre équipe partage déjà une règle dans la bibliothèque, l’assistant peut la modifier via le moteur.

> Trouve la règle personnalisée sur l’ancien tableur. Montre-moi le texte complet avec l’ajout « noter le résultat sur le ticket » ainsi que les projets concernés. Attends mon accord. Consigne et cite ma décision lors de la modification via Einzbern, puis montre les changements dans `AGENTS.md`.

**Quelles valeurs répétez-vous souvent ?** Enregistrez les chemins, commandes de test et dossiers de documentation dans des variables personnalisées du projet. Une nouvelle session les retrouve par leur nom. Si le tableur change de dossier, modifiez simplement `orders.legacy_sheet`.

<details>
<summary>Enregistrer le chemin d’un fichier de test dans une variable</summary>

Remplacez le chemin de l’exemple par celui d’un fichier de votre projet.

> J’autorise la définition de la variable texte `orders.legacy_sheet` pour ce projet avec la valeur `tests/fixtures/orders-v1.xlsx`. Si une autre valeur existe, arrête-toi et préviens-moi. Consigne ma décision, cite-la pour enregistrer la variable, puis relis son nom, sa valeur et sa source.

L’assistant doit citer une décision valide du responsable du projet pour cette variable. Vous pouvez aussi la définir dans Atelier. Dans une autre session, demandez de vérifier la valeur et sa source avec `variable-list`, puis de contrôler le fichier. Enregistrer le chemin ne copie pas le fichier et ne crée aucune variable d’environnement.

</details>

**Envie de faire une pause ?** Un seul réglage suspend tous les projets de votre compte sur cet appareil. L’installation et les données restent intactes.

> Utilise `user-switch` pour suspendre Einzbern et Mana Orchestrate sur cet appareil pour tout mon compte. Conserve `AGENTS.md` et les données, puis relis l’état du réglage.

La pause interrompt les rappels automatiques ainsi que la lecture et l’écriture des fiches. L’assistant peut continuer et le client peut encore lire `AGENTS.md`. Dites « Réactive Einzbern et Mana Orchestrate sur cet appareil et vérifie leur état sans modifier mes fichiers » ou utilisez [le terminal](#diagnostic-de-la-connexion).

## Passer le relais

**Hier, l’assistant a dit « C’est corrigé ». Aujourd’hui, dans une nouvelle session, vous voulez savoir si le ticket a vraiment été clos.**

L’export des commandes contient maintenant les identifiants clients et son test passe. L’ancien tableur comptable lit les montants par position. Il reste à vérifier que la nouvelle colonne n’a pas faussé le total.

![Un même ticket en trois étapes. Export validé, tableur à vérifier. Total correct et critères remplis. Clôture autorisée et effectuée, puis relecture de l’état done.](handoff.fr.svg)

Dans un projet connecté, adaptez ces trois demandes à l’un de vos tickets.

**① Retrouver la décision**

> En lecture seule, retrouve le ticket sur l’ajout des identifiants clients. Pourquoi faut-il garder les montants en colonne B ? Cite la décision en vigueur et liste les critères sans résultat.

**② Effectuer la vérification manquante**

> Retrouve le tableur via `orders.legacy_sheet`. Importe deux commandes de 120 et 80 yuans dans une copie. Vérifie que le total est de 200 yuans. Note le chemin, la procédure et la valeur mesurée dans le ticket initial. Si le fichier manque, laisse la vérification en attente.

**③ Vérifier la reprise dans une nouvelle session**

> Où en est le ticket sur l’export des commandes ? Relis sa référence, le dernier résultat de test et les points en attente, sans changer son état.

Comparez les références des deux sessions. `closureReady` indique si les conditions de clôture sont réunies. Après autorisation, fermez le ticket et relisez-le. Annoncez sa clôture uniquement si l’état enregistré est `done`.

## Installation

Prévoyez Git, Node.js 24 ou ultérieur et npx. Lancez la commande dans votre projet, puis choisissez l’assistant et la portée de l’installation.

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

<details>
<summary>Installer la version v{{version}} ou utiliser une archive locale du moteur</summary>

La commande ci-dessus suit la branche par défaut. Pour fixer la version, lancez les commandes suivantes dans un dossier vide hors du projet et choisissez une installation globale. Pour un seul projet, exécutez la seconde commande dans celui-ci avec le chemin réel du clone.

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

Si vous disposez de la même version d’Einzbern, donnez à l’assistant d’installation l’archive locale et son fichier `.sha256`. Après une mise à jour de la compétence, vérifiez aussi la version du moteur.

</details>

Dans une nouvelle session, vérifiez que l’assistant peut lire la compétence.

> Charge `mana-orchestrate`. Indique le guide d’installation que tu as trouvé, sans rien télécharger ni écrire.

Il devrait trouver `references/install.md`. Depuis la racine du projet, demandez ensuite un plan d’installation.

> Charge Mana Orchestrate et installe la même version d’Einzbern. Commence par indiquer la version, la source du téléchargement, l’emplacement de la bibliothèque, les fichiers et les réglages du client à modifier. Attends mon accord.

Si le projet possède déjà des fiches, vérifiez la bibliothèque enregistrée localement. Sur un nouvel ordinateur, [restaurez la bibliothèque d’origine](/skill/mana-orchestrate/references/restore.md). Si des fiches semblent manquer, vérifiez la connexion avant de créer une bibliothèque vide.

## Diagnostic de la connexion

| Symptôme | Point à vérifier |
| --- | --- |
| Compétence introuvable | Vérifiez la portée de l’installation et le dossier que lit le client. |
| Le moteur ne démarre pas | Vérifiez Node.js, `EINZBERN_HOME` et le chemin du lanceur. |
| Le ticket d’hier est introuvable | Cherchez sa référence et contrôlez la bibliothèque associée au projet. |
| La recherche manuelle fonctionne mais les rappels manquent | Vérifiez les hooks ou l’extension. Les rappels automatiques et le panneau latéral dépendent du client. |

Claude Code et Codex ont des hooks distincts. DeepSeek Harness utilise une extension. Vérifiez séparément le CLI et l’IDE de Kiro. Antigravity, Devin, OpenCode et Dot ont des capacités différentes. Suivez le guide de chaque client.

<details>
<summary>Vérifier la connexion, suspendre ou reprendre · POSIX / PowerShell</summary>

Depuis la racine du projet enregistré, choisissez les commandes de votre terminal. Si vous utilisez un répertoire personnalisé sur cet appareil, définissez d’abord `EINZBERN_HOME`.

`user-switch --action status` consulte simplement l’état. Remplacez `status` par `disable` pour suspendre ou `enable` pour reprendre. Relancez `status`. Le champ `enabled` vaut `false` en pause et `true` en activité.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" commands
node "$EINZBERN_LAUNCHER" user-switch --action status
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine\einzbern.mjs"
node $launcher engine-list
node $launcher commands
node $launcher user-switch --action status
node $launcher doctor --project .
```

Les deux premières commandes Node doivent renvoyer `ENGINE_LIST_READY` et `CLI_CATALOG_READY`. Pour une installation à version fixe, vérifiez que `current.version` vaut `{{version}}`. `doctor` examine l’enregistrement local, les copies de la compétence et la connexion. En cas d’échec, donnez à l’assistant le nom du contrôle et le code du motif.

Pour vérifier la délégation native de Codex, utilisez `--codex-admission` avec `doctor` uniquement si vous disposez d’une trace d’autorisation réelle du client actuel. Sans cette trace, la délégation reste à vérifier.

</details>

L’assistant peut transmettre au modèle ce qu’il lit. Retirez les secrets et les données clients brutes avant tout enregistrement. Masquez les chemins privés avant de partager le diagnostic.

## L’origine des noms

Le Graal exauce les vœux. Mais qui rappellera au nouvel assistant la fin du vœu d’hier, « Surtout, préserve l’ancien tableur » ?

Nous appelons **Mana** la magie de la mémoire du projet. Avant le travail, elle ramène cette consigne depuis la bibliothèque. Après la vérification, elle rapporte au ticket le total de 200 yuans. **Orchestrate** désigne l’art de guider cette magie au bon endroit et au bon moment.

---

**Pour corriger un bug de temps en temps, un fichier Markdown bien tenu peut suffire.** Nous avons réalisé 96 essais sur 12 tâches d’un seul dépôt. Le rappel Markdown et Einzbern + Mana Orchestrate 5.10.0 ont chacun obtenu 24/24 au premier essai. E+M a consommé en moyenne 2 434 jetons et 1,4 seconde de plus par essai. [Résultats des quatre groupes et limites du test](https://github.com/tpmoonchefryan/einzbern)

[Installation](/skill/mana-orchestrate/references/install.md) · [Mise à jour](/skill/mana-orchestrate/references/update.md) · [Diagnostic](/skill/mana-orchestrate/references/doctor.md) · [Désinstallation](/skill/mana-orchestrate/references/uninstall.md) · [Apache-2.0](/LICENSE)
