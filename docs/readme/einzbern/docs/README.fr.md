# ![Einzbern](/docs/readme/einzbern.svg)

<div align="center">

**Changez de conversation sans perdre le fil de vos décisions.**

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Français**

[Relais](#passer-le-relais-entre-deux-sessions) · [Exemples](#exemples-de-demandes) · [Tests](#résultats-des-96-essais) · [Installer](#premiers-pas) · [Origine](#lorigine-des-noms)

</div>

Einzbern est un moteur de mémoire locale pour les assistants de programmation. Il conserve les décisions, les tickets et les leçons du projet dans une bibliothèque. Connectez-y un autre assistant pour retrouver **les raisons d’un changement, les révisions ultérieures et les vérifications en attente**. Vous pouvez [garder vos propres règles et suspendre Einzbern à tout moment](#ce-que-vous-contrôlez).

> **Vous corrigez un bug de temps en temps ?** Un fichier Markdown bien tenu peut suffire. Notez vos décisions et leurs raisons, puis rappelez à l’assistant de consulter vos notes. [Voir les résultats](#résultats-des-96-essais)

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

### Ce que le moteur a retrouvé

Nous avons créé quatre fiches fictives dans une bibliothèque isolée, avec une complication. La comptabilité utilise désormais un nouveau modèle qui lit les noms de colonnes, tout en conservant l’ancien.

Nous avons soumis à Einzbern 5.10.0 la demande sur le CSV, mot pour mot en chinois. Le moteur a proposé deux résultats, traduits ici.

| Rang | Fiche | Ce que révèle le texte complet |
| --- | --- | --- |
| 1 | `ORDER-02` Affichage des identifiants | Police à chasse fixe sur la page de détail. Aucun lien avec l’export. |
| 2 | `ORDER-04` Modèles CSV des commandes | Garder B pour l’ancien modèle. Le nouveau accepte un ordre différent. |

**Le premier résultat peut être hors sujet.** Même si l’assistant ne connaît que la référence initiale `ORDER-01`, sa relecture indique que `ORDER-04` la remplace. Il faut avoir précisé ce lien au moment de la révision.

<details>
<summary>Lire la traduction des deux décisions</summary>

Nous avons utilisé `recall` pour chercher les fiches et `recall-read` pour lire les décisions. Nous avons conservé les références et les états, en omettant les identifiants internes.

**ORDER-01 · D1** Remplacée par ORDER-04 · D1

> L’ancien tableur comptable additionne par position. Le montant doit rester en colonne B du CSV des commandes. Ajouter tout nouveau champ à la fin.

**ORDER-04 · D1** En vigueur

> L’ancien modèle calcule toujours par position. Garder le montant en B et ajouter les champs à la fin. Le nouveau modèle lit les noms de colonnes et accepte un ordre différent.

Nous avons testé la recherche et la lecture des révisions. La conversation, la correction et le tableur illustrent leur usage. La recherche automatique dépend de la configuration du client. [Atelier](/docs/wiki/Atelier.md) permet de prévisualiser les réponses à vos propres requêtes.

</details>

## Exemples de demandes

Après avoir discuté d’un besoin dans un [projet connecté](#premiers-pas), essayez cette demande.

> Consigne nos décisions dans le compte rendu du projet. Cherche un ticket lié, complète-le ou crée-le si nécessaire. Précise l’objectif et les critères d’acceptation. Relis dans la bibliothèque les références du compte rendu et du ticket, ainsi que son état. Attends avant de commencer.

« Enregistre cette décision et ouvre un ticket » suffit aussi. Si l’assistant se contente de proposer un plan, ajoutez **« Utilise Mana Orchestrate pour relire le ticket dans Einzbern. Montre-moi sa référence, son état et ses critères d’acceptation. »**

| Einzbern | Exemple |
| --- | --- |
| **Révision** | Relie cette révision à la décision initiale. Le nouveau modèle lit les en-têtes. L’ancien exige toujours le montant en B. |
| **Suivi** | Le test d’export passe. Il reste à vérifier l’ancien tableur. Note les deux points sur le ticket et laisse-le ouvert. |
| **Leçon** | Crée une fiche sur le bug passé inaperçu. Les totaux de deux colonnes voisines doivent différer pour repérer une erreur de formule. |
| **Variable** | Lis `orders.legacy_sheet` pour ce projet. Indique le chemin du fichier exemple et vérifie qu’il existe. |

## Ce que vous contrôlez

**Le tableur change de dossier. Faut-il réécrire la règle ?** En séparant le chemin de la procédure, vous n’avez qu’une valeur à modifier.

- **Le compte rendu explique la raison.** La comptabilité calcule par position, donc le montant reste en B.
- **`AGENTS.md` décrit la procédure.** Après une modification de l’export, lire `orders.legacy_sheet`, vérifier le total dans ce fichier et noter le résultat sur le ticket.
- **Les variables personnalisées conservent les valeurs réutilisables.** Mettez à jour le chemin dans `orders.legacy_sheet`. Le même nom permet de retrouver le nouveau fichier.

Plusieurs projets peuvent partager une règle tout en gardant leurs propres chemins, commandes de test ou dossiers de documentation. L’assistant consulte ces valeurs au besoin.

<details>
<summary>Comment définir ma première variable personnalisée ?</summary>

Remplacez le chemin de l’exemple par celui d’un fichier de votre projet.

> J’autorise la définition de la variable texte `orders.legacy_sheet` pour ce projet avec la valeur `tests/fixtures/orders-v1.xlsx`. Si une autre valeur existe, arrête-toi et préviens-moi. Consigne ma décision, cite-la pour enregistrer la variable, puis relis son nom, sa valeur et sa source.

Vous pouvez aussi utiliser [la page Variables d’Atelier](/docs/wiki/Atelier.md). Pour écrire la valeur, l’assistant doit citer une décision en vigueur du responsable du projet autorisant cette variable. La variable conserve le chemin. Gardez le fichier dans le projet et les secrets, jetons et données clients hors de la bibliothèque.

</details>

### Vous avez déjà un fichier AGENTS.md ?

Gardez-le. Même si l’assistant consigne automatiquement les décisions et l’avancement, vous choisissez votre façon de travailler.

Einzbern gère uniquement le texte entre `einzbern:section` et `einzbern:section-end`. **Modifiez librement le reste.** Si vous retouchez le texte entre ces repères, la prochaine mise à jour conserve vos modifications et signale la section à vérifier.

Écrivez les consignes propres au dépôt hors des repères. Gérez les règles communes de la bibliothèque dans [la page Règles d’Atelier](/docs/wiki/Atelier.md) ou demandez à l’assistant de les modifier via le moteur.

> Propose une règle pour vérifier le total avec le fichier indiqué par `orders.legacy_sheet` après chaque modification de l’export. Présente son identifiant, les changements et les projets concernés. Attends mon accord, consigne-le et cite cette décision en enregistrant la règle via Einzbern. Montre-moi les modifications de `AGENTS.md`.

### Suspendre sans désinstaller

Un seul réglage couvre **tous les projets de votre compte sur cet appareil**. La pause interrompt les rappels automatiques ainsi que la lecture et l’écriture des fiches du projet. L’assistant peut continuer à travailler. Vos données restent en place. Par défaut, le client peut toujours lire les règles de `AGENTS.md`, qui reste intact.

> Utilise `user-switch` pour suspendre Einzbern et Mana Orchestrate sur cet appareil pour tout mon compte. Conserve `AGENTS.md` et les données, puis relis l’état du réglage.

Pour reprendre, demandez « Réactive Einzbern et Mana Orchestrate sur cet appareil et vérifie leur état, sans modifier mes fichiers. » Vous pouvez aussi utiliser [le terminal](#premiers-pas).

## Résultats des 96 essais

**Que gagne-t-on à rappeler à l’assistant de consulter les notes ?** Nous avons adapté SDE-Bench en local et choisi 12 tâches dans `boltons`. Pour chaque configuration, nous avons lancé deux sessions indépendantes par tâche avec Codex CLI 0.177.4 et GPT-6.3 Astra Low.

Les quatre groupes pouvaient consulter le même historique Git et les mêmes fichiers Markdown. Le premier a reçu la consigne initiale, le deuxième un rappel supplémentaire de lire les notes. Les deux autres ont reçu les résultats d’une recherche préalable avec Hindsight 1.3.2 ou Einzbern + Mana Orchestrate 5.10.0 (E+M).

### Quelles tâches ont demandé un second correctif ?

![Premiers correctifs validés par source (historique Git, conversations, révisions). Codex 18/24, Markdown 24/24, Hindsight 23/24 et E+M 24/24.](/docs/benchmarks/sde-bench-5.10.0-outcomes.fr.svg)

La consigne initiale a réussi **les huit essais sur l’historique Git** du premier coup. Les six reprises concernaient des conversations ou des révisions ultérieures. Avec le rappel de consulter les notes, les 24 premiers correctifs ont réussi. E+M a également obtenu 24 sur 24.

**Un premier correctif peut nécessiter plusieurs recherches.** Pour les tâches 03 et 08, E+M a d’abord retrouvé seulement les anciennes discussions. Dans les quatre essais, l’assistant a retrouvé les révisions avant de soumettre son correctif, en relançant la recherche avec des noms tirés du code.

### Jetons et durée par essai

![Moyennes en jetons et secondes. Codex 69 811 et 35,4 s, Markdown 44 705 et 26,1 s, Hindsight 46 982 et 25,9 s, E+M 47 139 et 27,5 s.](/docs/benchmarks/sde-bench-5.10.0-usage.fr.svg)

Par rapport au rappel Markdown, E+M a consommé en moyenne **2 434 jetons et 1,4 seconde de plus** par essai. Les entrées en cache représentent 1 248 de ces jetons supplémentaires. Le total seul ne permet pas de calculer la facture.

<details>
<summary>Chiffres, critères de réussite et chronométrage</summary>

| Configuration | Premier essai | Résultat final | Jetons moyens | Durée moyenne |
| --- | ---: | ---: | ---: | ---: |
| Consigne Codex initiale | 18/24 | 24/24 | 69 811 | 35,4 s |
| Rappel Markdown | 24/24 | 24/24 | 44 705 | 26,1 s |
| Hindsight 1.3.2 | 23/24 | 24/24 | 46 982 | 25,9 s |
| E+M 5.10.0 | 24/24 | 24/24 | 47 139 | 27,5 s |

Le premier correctif doit réussir les tests de régression, les tests visibles et les tests cachés. Les sept échecs initiaux provenaient de vérifications cachées. Un seul retour automatique a suffi à chaque fois, sans intervention humaine. La durée comprend la préparation de la copie de travail, l’attente, les outils, la correction et l’évaluation. La création de la bibliothèque et la recherche préalable sont comptées séparément.

</details>

[Méthode et coût de préparation (en chinois)](/docs/benchmarks/sde-bench-5.10.0.md) · [Les 96 essais (CSV)](/docs/benchmarks/sde-bench-5.10.0.csv)

L’essai portait sur 12 tâches d’un seul dépôt. Il ne mesurait ni le passage de relais entre assistants, ni la clôture des tickets, ni la maintenance à long terme.

**Si vos notes suffisent, gardez-les.** Si vous remontez souvent des semaines de conversations pour savoir à qui une décision s’applique encore, essayez Einzbern sur l’un de ces tickets.

## Premiers pas

Avec Node.js 24 ou une version plus récente et npx, installez la compétence associée depuis le dossier du projet. Choisissez votre assistant et la portée de l’installation.

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

À la racine du projet, ouvrez une conversation et demandez à l’assistant de préparer l’installation.

> Charge Mana Orchestrate et installe la même version d’Einzbern. Commence par indiquer la version, la source du téléchargement, l’emplacement de la bibliothèque, les fichiers et les réglages du client à modifier. Attends mon accord.

Vous pouvez enregistrer de nouveaux projets dans une bibliothèque `Ether` commune. Sur une nouvelle machine, restaurez la bibliothèque existante. Pour un projet déjà suivi, vérifiez la version et le diagnostic avant de créer une bibliothèque vide. Vous avez peut-être simplement ouvert la mauvaise. [Installation hors ligne ou à version fixe](https://github.com/tpmoonchefryan/mana-orchestrate)

Utilisez [l’exemple de création de ticket](#exemples-de-demandes) avec une vraie décision. Dans une autre session, sans donner la référence, demandez « Pourquoi ne peut-on pas insérer une colonne n’importe où dans le CSV des commandes ? Que reste-t-il à vérifier ? » Comparez les références du ticket et de la décision.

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

Claude Code et Codex ont chacun leurs propres hooks. DeepSeek Harness passe par une extension. Dot n’installe aucun hook natif. Suivez les guides de Kiro, Antigravity, Devin et OpenCode pour chaque client.

Pour vérifier la délégation native de Codex, passez `--codex-admission codex-admission.json` à `doctor` avec une observation produite par l’App Server concerné dans les cinq dernières minutes. Vérifiez `hooks-present.detail.codexGuard.ready=true`. Sans observation valide, la délégation reste à vérifier.

</details>

### Où sont les données et qui peut les lire ?

- **Stockage** — Choisissez le dossier parent de la bibliothèque, nommée `Ether` par défaut. Une bibliothèque peut séparer les fiches de plusieurs projets. Les anciennes bibliothèques `.ether/` restent utilisables. [Arborescence](/docs/wiki/Ether-Layout.md)
- **Confidentialité** — Le moteur ne comporte aucun client de télémétrie. Le contenu lu par l’assistant peut être transmis au modèle. Conservez les secrets et les données clients brutes hors de la bibliothèque. Avant tout partage, vérifiez qui peut lire la bibliothèque entière. [Confidentialité](/PRIVACY.md)
- **Plusieurs appareils** — La file d’écriture coordonne uniquement l’appareil courant. Attendez la fin de la synchronisation avant de changer d’appareil et écrivez depuis un seul à la fois. [Guide de synchronisation](/docs/wiki/Multi-Device-and-Cloud.md)

## L’origine des noms

Le Graal exauce les vœux. Vous demandez une colonne pour l’identifiant client dans l’export des commandes. Vœu exaucé. Puis la comptabilité appelle. Vous soupirez.

> « Il fallait préserver l’ancien tableur… Je l’avais déjà dit le mois dernier. »

Nous voulions que le Graal se souvienne aussi de cette phrase. Le moteur qui garde vos vœux s’appelle **Einzbern**, en référence au réceptacle du Graal. La magie qui transporte les souvenirs s’appelle **Mana**. **Mana Orchestrate** ramène le bon souvenir à l’assistant avant qu’il ne se mette au travail.

<details>
<summary>De TCRN Workflow à Einzbern</summary>

À l’origine, TCRN Workflow pilotait notre propre développement avec plus de cent commandes et seize points de contrôle. Au bout de deux mois, nous avons compris qu’un contrôle de plus ne garantissait pas que la session suivante se souviendrait de cette petite phrase. La mémoire du projet est devenue le cœur d’Einzbern.

La bibliothèque s’appelle **Ether**, d’après l’éther qui retient la magie. L’espace local où l’on consulte les fiches s’appelle **Atelier**, le lieu où travaille le mage. [Autres noms](/docs/wiki/Glossary.md)

</details>

---

[5.10.0 · Lancement public](/docs/wiki/Release-Notes-5.10.0.md) · [Historique v{{version}}](/CHANGELOG.md) · [Assistant d’installation](/docs/wiki/Install-Wizard.md) · [Commandes](/docs/wiki/CLI-Reference.md) · [Dépannage](/SUPPORT.md) · [Contribuer](/CONTRIBUTING.md) · [Signaler une faille](/SECURITY.md) · [Apache-2.0](/LICENSE)
