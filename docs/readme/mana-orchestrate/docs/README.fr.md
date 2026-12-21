# ![Mana Orchestrate](mana-orchestrate.svg)

<div align="center">

**Le prochain assistant saura ce qu’il reste à faire sur le ticket d’hier.**

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Français**

[Fonctions](#ce-que-vous-pouvez-demander) · [Exemples](#exemples-de-demandes) · [Relais](#passer-le-relais) · [Équipe](#un-assistant-ou-plusieurs-agents) · [Clients](#compatibilité-des-clients) · [Installation](#installation)

</div>

Mana Orchestrate est la compétence qui permet à un assistant de programmation d’utiliser [Einzbern](https://github.com/tpmoonchefryan/einzbern). Parlez-lui naturellement. Il consulte les textes originaux dans la bibliothèque locale du projet et y consigne les décisions, l’avancement et les résultats des tests.

## Ce que vous pouvez demander

| Mana | Exemple de demande |
| --- | --- |
| **Vérifier** | Pourquoi faut-il garder le montant en colonne B dans l’export des commandes ? Consulte la décision initiale et ses révisions. |
| **Noter** | Note notre décision dans le compte rendu. Donne-moi sa référence sans ouvrir de ticket pour le moment. |
| **Reprise** | Relis le ticket d’hier. Quels tests ont été faits ? Que reste-t-il à tester ? Qu’est-ce qui bloque ? |
| **Plan** | Dresse la liste des dépendances et indique les tâches qui peuvent avancer en parallèle. |
| **Clôture** | Répartis les tickets ouverts en trois groupes. Lesquels sont prêts à clore, à vérifier ou en attente de ma décision ? |
| **Bilan** | Crée une fiche expliquant pourquoi le test a manqué le problème et comment le reproduire. |
| **Valeur** | Retrouve la valeur et la source de `orders.legacy_sheet`. Ne devine pas le chemin. |

[Découpage](#comment-découper-le-travail) · [Règles et variables](#ce-que-vous-contrôlez) · [Diagnostic](#diagnostic-de-la-connexion) · [Confidentialité](#données-et-confidentialité) · [Les noms](#lorigine-des-noms)

## Exemples de demandes

Après [l’installation](#installation) et la connexion au projet, précisez quoi chercher et où consigner le résultat. Pour nommer les outils, ajoutez « Charge Mana Orchestrate et utilise Einzbern pour cette demande. »

> À partir de notre discussion, ouvre un ticket pour le projet. Consigne les décisions confirmées dans le compte rendu. S’il existe déjà un ticket pertinent, complète-le en priorité. Relis les références, l’état et les critères d’acceptation. Ne commence pas encore le travail.

**Ticket créé, travail en attente.** Voici ce que nous avons relu dans une bibliothèque isolée en version 5.10.0.

- Le ticket `ORDER-INIT-01` renvoie au compte rendu `ORDER-MIN-01`.
- Son état est `planned` et les critères d’acceptation sont enregistrés.

## Comment découper le travail

**Ajouter un seul contrôle**

> Retrouve le ticket de compatibilité avec l’ancien tableur. Ajoute « Le montant reste en colonne B » aux critères d’acceptation. Si tu ne le trouves pas, préviens-moi sans en créer un autre.

**Livrer la fonction complète de rapprochement**

> Le service financier doit pouvoir rapprocher les commandes par client et garder l’ancien tableur. Vérifie les tickets existants, puis propose un découpage en INIT, EPIC et STORY. Indique les tickets réutilisables et les tâches parallélisables. N’enregistre rien et ne commence pas encore.

| Niveau | Exemple de proposition |
| --- | --- |
| **INIT** | **Objectif** Le service financier peut rapprocher les commandes par client et garder son tableur. |
| **EPIC** | **Répartition** L’export fournit les identifiants et les montants. Le rapport de rapprochement les additionne par client. |
| **STORY** | **Changement vérifiable** Après l’ajout de l’identifiant client, l’ancien tableur lit toujours les montants en colonne B. |

<details>
<summary>Comment déléguer, passer le relais et valider après accord ?</summary>

**Déléguer**

> Complète les tickets selon le plan approuvé. Fixe d’abord les colonnes à exporter et les données de test. Confie ensuite les tâches indépendantes à des sous-agents. Note les attributions réelles, les résultats et les contrôles en attente dans chaque ticket.

**Reprendre dans un autre fil**

> Pars de l’INIT de rapprochement par client. Pour chaque EPIC, liste les STORY terminées et celles en attente de vérification avec les références et les résultats des tests. Consultation uniquement.

**Valider l’ensemble**

> Une fois les deux EPIC prêts, fais vérifier l’ensemble de l’INIT de façon indépendante. Avec deux commandes de test, vérifie les sous-totaux de 120 yuans pour le client 1301 et 80 pour le client 1302. Le total des commandes et celui du tableur doivent chacun valoir 200 yuans. Rapporte les valeurs obtenues et le travail restant. Laisse le ticket ouvert.

</details>

## Passer le relais

**Hier, l’assistant a dit « c’est corrigé ». Le ticket d’export est-il clos ?** Le test de l’export a réussi. Comme l’ancien tableur calcule la somme par position de colonne, il reste à vérifier le total après l’ajout de l’identifiant client.

![Un même ticket en trois étapes. Export validé, tableur à vérifier. Total correct et critères remplis. Clôture autorisée et effectuée, puis relecture de l’état done.](handoff.fr.svg)

<details>
<summary>Sur votre ticket, relisez la décision, faites le test manquant et changez de session</summary>

**① Retrouver la décision**

> En lecture seule, retrouve le ticket sur l’ajout des identifiants clients. Pourquoi faut-il garder les montants en colonne B ? Cite la décision en vigueur et liste les critères sans résultat.

**② Effectuer la vérification manquante**

> Retrouve le tableur via `orders.legacy_sheet`. Importe deux commandes de 120 et 80 yuans dans une copie. Vérifie que le total est de 200 yuans. Note le chemin, la procédure et la valeur mesurée dans le ticket initial. Si le fichier manque, laisse la vérification en attente.

**③ Vérifier la reprise dans une nouvelle session**

> Où en est le ticket sur l’export des commandes ? Relis sa référence, le dernier résultat de test et les points en attente, sans changer son état.

Comparez les références des deux sessions pour vérifier qu’il s’agit du même ticket. Si vous changez de client, connectez-le à la même bibliothèque.

</details>

Après validation, `closureReady` à `true` indique un ticket **prêt à être clos**. Effectuez la clôture dans les limites de votre autorisation, puis relisez le même ticket. Seul l’état `done` confirme qu’il est **clos**.

## Un assistant ou plusieurs agents

L’assistant actuel peut consulter les notes, rédiger les comptes rendus et suivre les tickets. Vous pouvez décider séparément de déléguer et de choisir les modèles par gamme.

- **Travail en solo** Fais la modification et les tests dans ce fil. Consigne le résultat sans déléguer à des sous-agents.
- **Travail en parallèle** Demande à un sous-agent de vérifier la logique d’export et à un autre les formules du tableur. Rassemble les deux résultats sur le ticket d’origine.
- **Coordination économique (facultative)** Ouvre un fil Codex distinct pour la coordination économique. Répartis les tâches selon les gammes de modèles configurées. À la fin, renvoie dans ce fil la référence du ticket, le résultat de la validation et l’état réel.

<details>
<summary>Quand peut-on travailler en parallèle ?</summary>

1. **Dépendances** Les tâches indépendantes qui touchent des zones distinctes peuvent avancer ensemble. Respectez l’ordre des tâches qui dépendent d’un résultat antérieur.
2. **Client** Il faut un outil de délégation opérationnel, une autorisation et une place disponible. En cas d’échec, demandez la cause et les tâches en attente.
3. **Retours** Le plan indique la répartition prévue. Vérifiez qui a reçu chaque tâche, ce qui a été rendu et les contrôles qui restent à faire.

Dans Codex, le fil actuel assure la coordination par défaut. Pour confier la coordination économique à un fil distinct, choisissez cette option explicitement et configurez les gammes principale et économique sur l’appareil. Pour une délégation classique, le client peut choisir les modèles.

</details>

## Ce que vous contrôlez

L’assistant peut consigner automatiquement les décisions confirmées selon les règles du projet. Vos notes et la mémoire native du client restent utilisables.

**Gardez votre `AGENTS.md`** Modifiez librement le texte hors des balises. Lors d’une mise à jour, les retouches à l’intérieur sont conservées et signalées pour examen.

<details>
<summary>Écrire une règle d’acceptation ou demander une modification de règle commune</summary>

Einzbern gère uniquement le texte entre `einzbern:section` et `einzbern:section-end`.

**Pour ce dépôt uniquement** Placez la règle suivante hors des balises dans `AGENTS.md`.

> Après chaque modification de l’export des commandes, lire la variable `orders.legacy_sheet` du projet, vérifier le total dans le tableur indiqué et noter le résultat sur le ticket.

**Pour les projets d’une même bibliothèque** Gérez la règle sur la page Règles d’Atelier ou adressez-vous à l’assistant.

> Trouve la règle personnalisée sur l’ancien tableur. Montre-moi le texte complet avec l’ajout « noter le résultat sur le ticket » ainsi que les projets concernés. Attends mon accord. Consigne et cite ma décision lors de la modification via Einzbern, puis montre les changements dans `AGENTS.md`.

</details>

**Variables personnalisées** Conservez les chemins des échantillons, les commandes de test ou les dossiers de documentation dans des variables de projet. Si le tableur change de place, mettez simplement à jour `orders.legacy_sheet`.

<details>
<summary>Enregistrer le chemin d’un fichier de test dans une variable</summary>

Remplacez le chemin de l’exemple par celui d’un fichier de votre projet.

> J’autorise la définition de la variable texte `orders.legacy_sheet` pour ce projet avec la valeur `tests/fixtures/orders-v1.xlsx`. Si une autre valeur existe, arrête-toi et préviens-moi. Consigne ma décision, cite-la pour enregistrer la variable, puis relis son nom, sa valeur et sa source.

- **Configuration manuelle** Saisissez le chemin réel sur la page Variables d’Atelier.
- **Écriture par l’assistant** Il doit citer la décision en vigueur du responsable autorisant la variable. Dans un nouveau fil, utilisez `variable-list` pour vérifier la valeur et la source, puis contrôlez le fichier.
- **Données enregistrées** Seul le chemin est conservé. L’échantillon reste en place et aucune variable d’environnement n’est créée.

</details>

**Suspendez sans désinstaller** Le réglage couvre tous les projets de votre compte sur cet appareil. Par défaut, les données et les fichiers restent en place. L’assistant peut continuer à travailler.

<details>
<summary>Comment suspendre et reprendre ? Que se passe-t-il pendant la pause ?</summary>

Pendant la pause, Einzbern suspend les suggestions automatiques ainsi que la lecture et l’écriture des données du projet. Le client peut encore lire le fichier `AGENTS.md` conservé.

> Utilise `user-switch` pour suspendre Einzbern et Mana Orchestrate pour tout mon compte sur cet appareil. Conserve les fichiers et les données. Relis l’état du réglage.

> Réactive Einzbern et Mana Orchestrate sur cet appareil. Ne modifie aucun fichier et relis l’état du réglage.

</details>

## Compatibilité des clients

Pour changer de client, connectez le nouveau à la même bibliothèque de projet. Voici quand se déclenche le rappel automatique et comment déléguer en 5.10.0.

| Client | Rappel | Agents |
| --- | --- | --- |
| Codex | À l’envoi | Sous-agents et fil dédié en mode éco en option |
| Claude Code | À l’envoi | Sous-agents natifs |
| DeepSeek Harness | Plugin avant chaque étape | Envoi auto de tâches non vérifié |
| OpenCode | Saisie via le plugin V2 | Sous-agents en arrière-plan |
| Kiro | À l’envoi en CLI V3 | Tâches via la CLI. Tester l’IDE à part. |
| Antigravity | Par tour, avant le 1er appel au modèle | Sous-agents ou Swarm en mode dialogue |
| Devin | À l’envoi | Sous-agents en arrière-plan |

Activez le hook ou l’extension pour le rappel automatique. La délégation dépend aussi des outils et autorisations de la session.

- **Rappels des tickets ouverts** Le client doit les demander à l’ouverture du projet ou au passage de relais. Un rappel ne relance aucune tâche.
- **Panneau des tickets** Le client doit l’intégrer séparément. L’installation de la compétence ne l’ajoute pas.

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

Pour les versions officielles postérieures à 5.11.0, ajoutez le fichier `.tar.gz.sig.json` correspondant. Arrêtez l’installation si la vérification hors ligne échoue.

</details>

Dans une nouvelle session, vérifiez que l’assistant peut lire la compétence.

> Charge `mana-orchestrate`. Indique le guide d’installation que tu as trouvé, sans rien télécharger ni écrire.

Il devrait trouver `references/install.md`. Depuis la racine du projet, demandez ensuite un plan d’installation.

> Charge Mana Orchestrate et installe la même version d’Einzbern. Commence par indiquer la version, la source du téléchargement, l’emplacement de la bibliothèque, les fichiers et les réglages du client à modifier. Attends mon accord.

Si le projet possède déjà des fiches, vérifiez la bibliothèque enregistrée localement. Sur un nouvel ordinateur, [restaurez la bibliothèque d’origine](/skill/mana-orchestrate/references/restore.md). Si des fiches semblent manquer, vérifiez la connexion avant de créer une bibliothèque vide.

## Diagnostic de la connexion

Dans un nouveau fil, recherchez un ancien ticket par sa référence. Vérifiez le texte d’origine, puis posez une question sans indiquer la référence.

<details>
<summary>Que vérifier en l’absence de compétence, de ticket ou de suggestion automatique ?</summary>

| Symptôme | Point à vérifier |
| --- | --- |
| Compétence introuvable | Vérifiez la portée de l’installation et le dossier que lit le client. |
| Le moteur ne démarre pas | Vérifiez Node.js, `EINZBERN_HOME` et le chemin du lanceur. |
| Le ticket d’hier est introuvable | Cherchez sa référence et contrôlez la bibliothèque associée au projet. |
| La recherche manuelle fonctionne mais les rappels manquent | Vérifiez les hooks ou l’extension. Les rappels automatiques et le panneau latéral dépendent du client. |

</details>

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

## Données et confidentialité

- **Avant d’enregistrer** Retirez les secrets, les jetons d’accès et les données clients brutes. Le texte lu par l’assistant peut entrer dans le contexte du modèle.
- **Avant de partager** Vérifiez qui peut lire la bibliothèque entière. Masquez les chemins privés dans les diagnostics.

## L’origine des noms

Le Graal exauce les vœux. Mais qui rappellera au nouvel assistant la fin du vœu d’hier, « Surtout, préserve l’ancien tableur » ?

Nous appelons **Mana** la magie de la mémoire du projet. Avant le travail, elle ramène cette consigne depuis la bibliothèque. Après la vérification, elle rapporte au ticket le total de 200 yuans. **Orchestrate** désigne l’art de guider cette magie au bon endroit et au bon moment.

---

**Si vous corrigez un bug de temps en temps, un fichier Markdown bien tenu peut suffire.**

- **Premier correctif** Quatre configurations ont traité 12 tâches d’un même dépôt, soit 96 essais. Le rappel Markdown et Einzbern + Mana Orchestrate 5.10.0 ont chacun réussi dès le premier correctif lors des 24 essais.
- **Temps et jetons** Einzbern + Mana Orchestrate a consommé en moyenne 2 434 jetons et 1,4 seconde de plus.
- **Périmètre** Ces essais ne couvraient ni le relais entre clients, ni la délégation, ni la clôture des tickets. [Résultats et graphiques](https://github.com/tpmoonchefryan/einzbern)

[Installation](/skill/mana-orchestrate/references/install.md) · [Mise à jour](/skill/mana-orchestrate/references/update.md) · [Diagnostic](/skill/mana-orchestrate/references/doctor.md) · [Désinstallation](/skill/mana-orchestrate/references/uninstall.md) · [Apache-2.0](/LICENSE)
