# ![Einzbern](/docs/readme/einzbern.svg)

<div align="center">

**Votre assistant de programmation garde en mémoire le projet et ce qu’il reste à faire.**

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Français**

[Fonctions](#ce-que-vous-pouvez-faire) · [Relais](#passer-le-relais-entre-deux-sessions) · [Tickets](#de-la-demande-à-la-validation) · [Résultats](#résultats-des-96-essais) · [Clients](#compatibilité-des-clients) · [Installation](#premiers-pas) · [Limitation connue](#limitation-connue)

</div>

Einzbern est un **moteur de mémoire locale** pour les assistants de programmation. Il conserve les décisions, les tickets et les enseignements du projet. Avec [Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate), l’assistant consulte les accords avant de commencer et consigne ses résultats à la fin.

> **Vous corrigez un bug de temps en temps ?** Un fichier Markdown bien tenu peut suffire. [Voir les résultats](#résultats-des-96-essais)

## Pourquoi passer le relais quand on travaille en solo ?

Je voulais créer **TCRN TMS**, un CRM en mode SaaS destiné à un secteur précis. J’allais en assurer la maintenance pendant des années. Pourtant, à chaque nouvelle conversation avec l’IA, j’avais l’impression d’accueillir un collègue pour son premier jour.

Dans mon entreprise, nous suivions le travail dans **Jira** et consignions les options et les compromis dans **Confluence**. Même en l’absence de la personne qui avait tranché, un nouveau collègue pouvait retrouver **les raisons du choix et le travail restant**.

> Si un nouveau collègue peut reprendre le travail de cette façon, pourquoi pas une IA ?

J’ai donc fait de nos méthodes de travail un ensemble d’outils pour les assistants de programmation, un « harness ». D’abord appelé **TCRN Workflow**, il est devenu **Einzbern + Mana Orchestrate**.

## Ce que vous pouvez faire

**Choisissez les pratiques qui vous servent.** Pour retrouver un accord, posez simplement la question. Utilisez des tickets pour répartir le travail, suivre son avancement ou valider le résultat.

| Pratique de l’équipe | Ce que fait l’assistant avec la bibliothèque locale |
| --- | --- |
| Lire la documentation | **[Rappel automatique](#compatibilité-des-clients)** Une fois activé, il cherche les notes liées à votre question. |
| Rédiger un compte rendu | **Décisions** L’assistant y consigne le choix retenu et sa justification. |
| Vérifier les accords en vigueur | **Révisions** Il relit les textes pour repérer les décisions remplacées ou retirées. |
| Passer le relais | **Reprise** Un autre assistant retrouve le même ticket et les tâches en attente. |
| Décomposer une demande | **[Planification](#de-la-demande-à-la-validation)** Il précise les dépendances, les blocages et les critères d’acceptation. |
| Travailler en parallèle | **Délégation** Il distribue les tâches indépendantes et vérifie les résultats de chaque agent. |
| Vérifier avant de clôturer | **Validation** Il recense les contrôles en attente et les sous-tâches ouvertes. Un ticket prêt à être clos peut rester ouvert. |
| Analyser une panne | **Fiches de connaissances** Il conserve la cause et les étapes du diagnostic. |
| Examiner le travail | **Gestion locale** Dans [Atelier](/docs/wiki/Atelier.md), consultez les notes, prévisualisez le rappel et validez ou renvoyez le travail. |

Pour lire ou modifier des documents ou des tickets dans des **systèmes externes**, configurez et autorisez un outil distinct dans votre client, par exemple un serveur MCP.

[Exemples](#exemples-de-demandes) · [Usages](#choisir-selon-ses-besoins) · [Règles et variables](#ce-que-vous-contrôlez) · [Confidentialité](#entretien-de-la-mémoire-et-confidentialité) · [Les noms](#lorigine-des-noms)

## Passer le relais entre deux sessions

**Hier, vous avez demandé à l’assistant de retenir une consigne.**

> L’ancien tableur de la comptabilité additionne les montants par position. À chaque modification de l’export des commandes, garde les montants en colonne B.

**Aujourd’hui, dans une nouvelle conversation, vous demandez simplement une modification.**

> Ajoute une colonne pour l’identifiant client dans l’export CSV des commandes.

Vous n’avez pas parlé de la colonne B. En retrouvant la décision précédente, l’assistant sait qu’il faut **ajouter l’identifiant à la fin et vérifier le résultat dans l’ancien tableur**.

<details>
<summary>Que se passe-t-il si on insère l’identifiant avant le montant ?</summary>

![Le tableur additionne toujours la colonne B. Après l’insertion, les valeurs 120 et 80 laissent place à 1301 et 1302.](/docs/readme/columns.fr.svg)

L’export réussit et toutes les lignes sont là. Pourtant, la formule `=SUM(B2:B3)` additionne deux identifiants et affiche 2 603 yuans. Pour détecter ce décalage, choisissez des données de test dont les totaux diffèrent entre colonnes voisines.

</details>

<details>
<summary>Résultats réels et raison pour laquelle la première piste ne convenait pas</summary>

Nous avons placé quatre entrées fictives dans une bibliothèque isolée. Le service financier utilisait encore l’ancien modèle en plus du nouveau, qui lit les noms de colonnes. Einzbern 5.10.0 a renvoyé deux résultats pour la demande originale en chinois, traduite ci-dessus.

| Rang | Fiche | Ce que révèle le texte complet |
| --- | --- | --- |
| 1 | `ORDER-02` Affichage des identifiants | Police à chasse fixe sur la page de détail. Aucun lien avec l’export. |
| 2 | `ORDER-04` Modèles CSV des commandes | Garder B pour l’ancien modèle. Le nouveau accepte un ordre différent. |

**Le premier résultat ne concernait pas l’export.** Même si vous n’avez que la référence `ORDER-01`, sa lecture mène à la décision qui la remplace, `ORDER-04`, à condition d’avoir consigné ce lien lors de la révision.

**Traduction des deux décisions**

Nous avons utilisé `recall` pour chercher les fiches et `recall-read` pour lire les décisions. Nous avons conservé les références et les états, en omettant les identifiants internes.

**ORDER-01 · D1** Remplacée par ORDER-04 · D1

> L’ancien tableur comptable additionne par position. Le montant doit rester en colonne B du CSV des commandes. Ajouter tout nouveau champ à la fin.

**ORDER-04 · D1** En vigueur

> L’ancien modèle calcule toujours par position. Garder le montant en B et ajouter les champs à la fin. Le nouveau modèle lit les noms de colonnes et accepte un ordre différent.

Nous avons testé la recherche et la relecture des révisions. La conversation, la modification et le tableau illustrent le cas. [Atelier](/docs/wiki/Atelier.md) permet de prévisualiser les résultats de vos propres questions.

</details>

## De la demande à la validation

Le service financier veut **rapprocher les commandes par client tout en conservant son ancien tableur**. Ajouter une colonne avec l’identifiant client n’est qu’une étape.

```text
INIT  Rapprochement par client
├─ EPIC  Export des commandes
│  ├─ STORY  ID client à la fin
│  └─ STORY  Montant en B
└─ EPIC  Rapprochement
   ├─ STORY  Total par client
   └─ STORY  Vérifier le total
```

| Niveau | Question à trancher |
| --- | --- |
| **INIT** · Initiative | Que doit-on livrer ? Comment valider l’ensemble ? |
| **EPIC** · Epic | Que faut-il livrer ensemble ? Comment ces éléments s’articulent-ils avec les autres ? |
| **STORY** · Story | Quel comportement précis faut-il obtenir ? Comment le tester isolément ? |

**Un total de 200 yuans suffit-il à valider les comptes ?** Le client 1301 doit 120 yuans et le client 1302 en doit 80. Inversez les montants et l’ancien tableur affichera toujours 200 yuans.

Une fois les EPIC prêts, faites valider l’INIT de façon indépendante au regard de son objectif. Sur les mêmes commandes, vérifiez le total général et chaque sous-total par client.

Un compte rendu suffit pour consigner une décision. Si un ticket couvre déjà la modification, complétez-le.

## Exemples de demandes

Après avoir discuté d’un besoin dans un [projet connecté](#premiers-pas), essayez cette demande.

> Consigne nos décisions dans le compte rendu du projet. Cherche un ticket lié, complète-le ou crée-le si nécessaire. Précise l’objectif et les critères d’acceptation. Relis dans la bibliothèque les références du compte rendu et du ticket, ainsi que son état. Attends avant de commencer.

L’accord est alors enregistré dans la bibliothèque du projet. Vous pouvez simplement dire « Enregistre cette décision et ouvre un ticket. »

<details>
<summary>Autres exemples pour les révisions, le suivi, les leçons et les variables</summary>

| Einzbern | Exemple |
| --- | --- |
| **Révision** | Relie cette révision à la décision initiale. Le nouveau modèle lit les en-têtes. L’ancien exige toujours le montant en B. |
| **Suivi** | Le test d’export passe. Il reste à vérifier l’ancien tableur. Note les deux points sur le ticket et laisse-le ouvert. |
| **Leçon** | Crée une fiche sur le bug passé inaperçu. Les totaux de deux colonnes voisines doivent différer pour repérer une erreur de formule. |
| **Variable** | Consulte la variable du projet qui indique où se trouve le tableur exemple. Donne-moi le chemin et vérifie que le fichier existe. |

Si l’assistant se contente de proposer un plan dans la conversation, précisez « Utilise Mana Orchestrate pour relire dans Einzbern la référence du ticket, son état et ses critères d’acceptation. »

</details>

## Choisir selon ses besoins

- **Corrections ponctuelles** Gardez vos notes Markdown. Utilisez les comptes rendus et le rappel pour retrouver une décision.
- **Maintenance à long terme** Demandez à l’assistant de consigner automatiquement les décisions selon vos règles et d’ajouter les résultats des tests aux tickets.
- **Plusieurs projets** Partagez une bibliothèque et gérez les recherches et variables par projet.
- **Travail en parallèle** Répartissez les tâches selon leurs dépendances et validez le résultat d’ensemble. Choisissez une gamme de modèles par tâche ou laissez le client choisir.

## Ce que vous contrôlez

**Faut-il revoir les contrôles si le tableur change de dossier ?** Séparez le chemin de la procédure. Une seule valeur sera à modifier.

| Où le noter | Exemple de l’export des commandes |
| --- | --- |
| `AGENTS.md` | Vérifier chaque modification de l’export dans l’ancien tableur. |
| Compte rendu | Pourquoi faut-il garder le montant en colonne B ? |
| Variable personnalisée | Chemin de l’ancien tableur de test. |
| Fiche de connaissances | Comment détecter une formule qui lit la mauvaise colonne ? |
| Ticket | Résultat du contrôle et travail restant. |

Vous pouvez continuer à utiliser vos fichiers Markdown et la mémoire native du client. Déposez dans la bibliothèque partagée les décisions et l’avancement utiles au prochain assistant.

<details>
<summary>Comment définir ma première variable personnalisée ?</summary>

Remplacez le chemin de l’exemple par celui d’un fichier de votre projet.

> J’autorise la définition de la variable texte `orders.legacy_sheet` pour ce projet avec la valeur `tests/fixtures/orders-v1.xlsx`. Si une autre valeur existe, arrête-toi et préviens-moi. Consigne ma décision, cite-la pour enregistrer la variable, puis relis son nom, sa valeur et sa source.

Vous pouvez aussi utiliser [la page Variables d’Atelier](/docs/wiki/Atelier.md). Pour écrire à votre place, l’assistant doit citer une décision en vigueur du responsable du projet autorisant expressément cette variable. Seul le chemin est enregistré. Le fichier reste dans le projet.

</details>

**Gardez votre `AGENTS.md`** Modifiez librement le texte hors des balises. Lors d’une mise à jour, les retouches à l’intérieur sont conservées et signalées pour examen.

<details>
<summary>Demander la modification des règles communes aux projets d’une bibliothèque</summary>

Einzbern gère uniquement le texte entre `einzbern:section` et `einzbern:section-end`.

> Propose une règle pour vérifier le total avec le fichier indiqué par `orders.legacy_sheet` après chaque modification de l’export. Présente son identifiant, les changements et les projets concernés. Attends mon accord, consigne-le et cite cette décision en enregistrant la règle via Einzbern. Montre-moi les modifications de `AGENTS.md`.

Sur [la page Règles d’Atelier](/docs/wiki/Atelier.md), vous pouvez aussi modifier, activer ou désactiver des règles et examiner les sections retouchées à la main.

</details>

**Suspendez sans désinstaller** Le réglage couvre tous les projets de votre compte sur cet appareil. Par défaut, les données et les fichiers restent en place. L’assistant peut continuer à travailler.

<details>
<summary>Comment suspendre et reprendre ? Que se passe-t-il pendant la pause ?</summary>

Pendant la pause, Einzbern suspend les suggestions automatiques ainsi que la lecture et l’écriture des données du projet. Le client peut encore lire le fichier `AGENTS.md` conservé.

> Utilise `user-switch` pour suspendre Einzbern et Mana Orchestrate pour tout mon compte sur cet appareil. Conserve les fichiers et les données. Relis l’état du réglage.

> Réactive Einzbern et Mana Orchestrate sur cet appareil. Ne modifie aucun fichier et relis l’état du réglage.

</details>

## Résultats des 96 essais

**Que gagne-t-on à rappeler à l’assistant de lire les notes ?** Nous avons comparé quatre configurations sur 12 tâches du dépôt `boltons`, avec deux essais par tâche et par configuration.

Les quatre groupes avaient accès aux mêmes archives. Nous avons comparé la consigne initiale, un rappel de consulter le Markdown, Hindsight et Einzbern + Mana Orchestrate (E+M).

- **Mesuré** Résolution de problèmes de code à partir des archives. Nous avons relevé la réussite au premier correctif, la durée et les jetons consommés.
- **Couverture partielle** Recherche des décisions et de leurs révisions. Des recherches supplémentaires étaient permises avant l’envoi.
- **Hors périmètre** Enregistrement automatique, liens explicites de remplacement et de retrait, relais entre clients, travail à plusieurs agents, rappels, clôture et coût de maintenance à long terme.

### Quelles tâches ont demandé un second correctif ?

![Premiers correctifs validés par source (historique Git, conversations, révisions). Codex 18/24, Markdown 24/24, Hindsight 23/24 et E+M 24/24.](/docs/benchmarks/sde-bench-5.10.0-outcomes.fr.svg)

- **Premier correctif** Le rappel Markdown et E+M ont tous deux obtenu 24/24. Les six reprises avec la consigne initiale concernaient des conversations ou des révisions.
- **Première recherche** Sur deux des quatre tâches de révision, E+M n’a d’abord retrouvé que l’ancienne conversation. Pour les quatre essais des tâches 03 et 08, une recherche complémentaire a retrouvé la nouvelle entrée avant l’envoi.

### Jetons et durée par essai

![Moyennes en jetons et secondes. Codex 69 811 et 35,4 s, Markdown 44 705 et 26,1 s, Hindsight 46 982 et 25,9 s, E+M 47 139 et 27,5 s.](/docs/benchmarks/sde-bench-5.10.0-usage.fr.svg)

Par rapport au rappel Markdown, E+M a consommé en moyenne **2 434 jetons et 1,4 seconde de plus** par essai. Les entrées en cache expliquent 1 248 de ces jetons supplémentaires. Le total des jetons ne suffit pas à calculer la facture.

<details>
<summary>Chiffres, critères de réussite et chronométrage</summary>

Nous avons adapté SDE-Bench localement et utilisé partout Codex CLI 0.177.4 et GPT-6.3 Astra Low. Tous les groupes pouvaient lire l’historique Git et les fichiers Markdown. Les groupes Hindsight et E+M recevaient en plus les résultats d’une recherche préalable avec leur outil.

| Groupe | 1er essai | Par essai (moy.) |
| --- | ---: | ---: |
| Consigne Codex initiale | 18/24 | 69 811 jetons · 35,4 s |
| Rappel Markdown | 24/24 | 44 705 jetons · 26,1 s |
| Hindsight 1.3.2 | 23/24 | 46 982 jetons · 25,9 s |
| E+M 5.10.0 | 24/24 | 47 139 jetons · 27,5 s |

Les quatre groupes ont finalement atteint 24/24.

Le premier correctif doit réussir les tests de régression, les tests visibles et les tests cachés. Les sept échecs initiaux provenaient de vérifications cachées. Un seul retour automatique a suffi à chaque fois, sans intervention humaine. La durée comprend la préparation de la copie de travail, l’attente, les outils, la correction et l’évaluation. La création de la bibliothèque et la recherche préalable sont comptées séparément.

</details>

[Méthode et coût de préparation (en chinois)](/docs/benchmarks/sde-bench-5.10.0.md) · [Les 96 essais (CSV)](/docs/benchmarks/sde-bench-5.10.0.csv)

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

## Premiers pas

Avec Node.js 24 ou une version plus récente et npx, installez la compétence associée depuis le dossier du projet. Choisissez votre assistant et la portée de l’installation.

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

À la racine du projet, ouvrez une conversation et demandez à l’assistant de préparer l’installation.

> Charge Mana Orchestrate et installe la même version d’Einzbern. Commence par indiquer la version, la source du téléchargement, l’emplacement de la bibliothèque, les fichiers et les réglages du client à modifier. Attends mon accord.

1. **Choisissez la bibliothèque.** Un nouveau projet peut rejoindre la bibliothèque partagée `Ether`. Sur un nouvel ordinateur, choisissez la restauration. Pour un projet existant, vérifiez la connexion à sa bibliothèque d’origine.
2. **Consignez une décision.** Reprenez [l’exemple de création de ticket](#exemples-de-demandes) avec une décision réelle. Conservez les références obtenues.
3. **Vérifiez le relais.** Dans un nouveau fil, sans donner les références, demandez « Pourquoi ce choix ? Que reste-t-il à vérifier ? » Comparez les références et le texte original.

[Installer une version précise ou travailler hors ligne](https://github.com/tpmoonchefryan/mana-orchestrate)

<details>
<summary>Vérifier la connexion, suspendre ou reprendre · POSIX / PowerShell</summary>

À la racine du projet, choisissez les commandes correspondant à votre terminal. Elles vérifient la configuration. Pour suspendre ou reprendre, relancez uniquement la ligne `user-switch` en remplaçant `status` par `disable` ou `enable`. Relisez `status`. Le champ `enabled` vaut `false` en pause et `true` en activité.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" user-switch --action status
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine/einzbern.mjs"
node $launcher engine-list
node $launcher user-switch --action status
node $launcher doctor --project .
```

Vérifiez `current.version`, `engine-version` et le résultat `ok` de `doctor`. Si le lanceur est introuvable, contrôlez Node.js et `EINZBERN_HOME`. Dans une nouvelle session, vérifiez ensuite que vous pouvez lire le texte d’origine dans la bonne bibliothèque.

Pour vérifier la délégation native de Codex, passez `--codex-admission codex-admission.json` à `doctor` avec une observation produite par l’App Server concerné dans les cinq dernières minutes. Vérifiez `hooks-present.detail.codexGuard.ready=true`. Sans observation valide, la délégation reste à vérifier.

</details>

## Entretien de la mémoire et confidentialité

- **Retrouver et corriger** Prévisualisez le rappel dans Atelier et relisez la source. Précisez quelle décision a été remplacée ou retirée. Vous pouvez supprimer les fiches obsolètes.
- **Stockage** Les nouvelles bibliothèques portent par défaut le nom `Ether`. Vous choisissez le dossier parent. Les anciennes bibliothèques `.ether/` restent utilisables. [Arborescence](/docs/wiki/Ether-Layout.md)
- **Accès** Le moteur n’embarque aucun client de télémétrie. Ce que lit l’assistant peut entrer dans le contexte du modèle. Avant tout partage, vérifiez les droits sur la bibliothèque entière. Gardez les secrets et données clients brutes à l’extérieur. [Confidentialité](/PRIVACY.md)

## Limitation connue

**Travaillez sur un même ticket depuis un seul appareil à la fois.** Si vous partagez une bibliothèque via un dossier synchronisé, le verrou d’écriture ne s’applique qu’à l’appareil local. Les deux appareils peuvent confirmer l’enregistrement alors qu’une seule des modifications est retenue après la synchronisation. L’assistant risque de poursuivre le travail en se fondant sur la modification écartée.

- Pour travailler en parallèle, attribuez des tickets différents à chaque appareil.
- Avant de changer d’appareil, arrêtez les mises à jour du ticket sur le premier. Attendez la fin de la synchronisation sur les deux appareils, puis rouvrez le ticket sur le second et vérifiez son état et les dernières modifications.
- Si le contenu diffère de ce que vous attendiez, suspendez les tâches qui dépendent de cette modification. Suivez le [guide de synchronisation](/docs/wiki/Multi-Device-and-Cloud.md) pour résoudre le conflit avant de reprendre.

## L’origine des noms

Le Graal exauce les vœux. Vous demandez une colonne pour l’identifiant client dans l’export des commandes. Vœu exaucé. Puis la comptabilité appelle. Vous soupirez.

> « Il fallait préserver l’ancien tableur… Je l’avais déjà dit le mois dernier. »

Nous voulions que le Graal se souvienne aussi de cette phrase. Le moteur qui garde vos vœux s’appelle **Einzbern**, en référence au réceptacle du Graal. La magie qui transporte les souvenirs s’appelle **Mana**. **Mana Orchestrate** ramène le bon souvenir à l’assistant avant qu’il ne se mette au travail.

<details>
<summary>Pourquoi privilégier la mémoire du projet ? Que signifient Ether et Atelier ?</summary>

À l’origine, TCRN Workflow pilotait notre propre développement avec plus de cent commandes et seize points de contrôle. Au bout de deux mois, nous avons compris qu’un contrôle de plus ne garantissait pas que la session suivante se souviendrait de cette petite phrase. La mémoire du projet est devenue le cœur d’Einzbern.

La bibliothèque s’appelle **Ether**, d’après l’éther qui retient la magie. L’espace local où l’on consulte les fiches s’appelle **Atelier**, le lieu où travaille le mage. [Autres noms](/docs/wiki/Glossary.md)

</details>

---

[5.11.0 · Mise à niveau et restauration](/docs/wiki/Release-Notes-5.11.0.md) · [5.10.0 · Lancement public](/docs/wiki/Release-Notes-5.10.0.md) · [Historique v{{version}}](/CHANGELOG.md) · [Assistant d’installation](/docs/wiki/Install-Wizard.md) · [Commandes](/docs/wiki/CLI-Reference.md) · [Dépannage](/SUPPORT.md) · [Contribuer](/CONTRIBUTING.md) · [Signaler une faille](/SECURITY.md) · [Apache-2.0](/LICENSE)
