# Mana Orchestrate

Pour reprendre l’analyse d’un bug dans une nouvelle session, demandez à votre assistant de programmation quel test a échoué la dernière fois. Mana Orchestrate est une compétence qui guide l’assistant lors de l’installation, de la recherche et de la consignation des résultats. Le moteur local [Einzbern](https://github.com/tpmoonchefryan/einzbern) gère les tickets, les décisions et les fiches de connaissances du projet.

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Français**

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## Charger la compétence

Prévoyez Git, Node.js 24.0.0 ou une version ultérieure et npx.

Pour installer la compétence actuelle, exécutez `npx skills add tpmoonchefryan/mana-orchestrate` dans votre projet. Choisissez votre assistant et la portée de l’installation. Pour cette version précise, lancez les commandes suivantes dans un dossier vide hors du projet et choisissez une installation globale. Pour limiter l’installation au projet, exécutez la seconde commande dans celui-ci en indiquant le chemin du dépôt cloné.

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

Ouvrez une nouvelle session dans votre hôte et faites cet essai.

> Charge `mana-orchestrate` et indique-moi quel guide d’installation tu as trouvé. Attends avant de télécharger quoi que ce soit ou de modifier des fichiers.

L’assistant devrait trouver `references/install.md`. Sinon, vérifiez si l’installation est globale ou limitée au projet et quels répertoires l’hôte consulte.

## Configurer Einzbern pour ce projet

> Installe Einzbern {{version}} pour ce projet. Montre-moi d’abord où sera la bibliothèque, quels hôtes seront connectés et quels fichiers changeront. Attends ma confirmation.

L’assistant d’installation regroupe les questions en suspens. Le téléchargement du moteur nécessite votre accord. Vous pouvez aussi fournir une archive locale de la version et son fichier `.sha256`. Avant de valider, vérifiez la racine du projet, l’emplacement de la bibliothèque partagée `Ether` et les paramètres de l’hôte, surtout les réglages globaux qui touchent d’autres projets.

**Vous utilisez déjà Einzbern ?** Demandez la version actuelle et un plan de mise à jour. Vérifiez la version du moteur même après avoir mis à jour la compétence. Choisissez la restauration pour réutiliser votre bibliothèque sur un autre appareil. Si seule l’intégration pose problème, essayez une réparation. En cas de souci après une mise à jour, demandez à revenir à la version précédente du moteur.

## Vérifier l’installation

À la racine du projet enregistré, exécutez le bloc adapté à votre terminal. Si vous avez choisi un emplacement personnalisé, définissez d’abord `EINZBERN_HOME` pour qu’il désigne le répertoire d’installation sur cet appareil.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" commands
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine\einzbern.mjs"
node $launcher engine-list
node $launcher commands
node $launcher doctor --project .
```

1. **Moteur**. Les deux premières commandes Node doivent renvoyer respectivement `ENGINE_LIST_READY` et `CLI_CATALOG_READY`. Vérifiez que `current.version` vaut `{{version}}`. Si le moteur ne démarre pas, vérifiez la version de Node.js et le chemin du lanceur.
2. **Projet**. `doctor` vérifie l’enregistrement local, les copies de la compétence et les paramètres d’intégration. En cas d’échec, transmettez le nom du contrôle et le code de motif à l’assistant et demandez un plan de réparation.
3. **Hôte**. Dans une nouvelle session, demandez à l’assistant de suivre le guide de diagnostic de l’hôte pour vérifier que les hooks ont bien été exécutés. L’intégration varie selon l’hôte (Claude Code, Codex, Kiro, Antigravity ou DeepSeek Harness). Vérifiez séparément Kiro CLI et l’IDE. Pour Codex, utilisez `--codex-admission` avec `doctor` uniquement si vous disposez du relevé d’admission observé dans le client actuel. Sans ce relevé, l’autorisation de déléguer des tâches à des agents reste à vérifier.

## Reprendre à partir du test en échec

> Retrouve le ticket sur l’échec de l’export d’un tableau vide. Qu’avons-nous essayé la dernière fois ? Liste les tests qui échouent encore et cite tes sources.

> Relance uniquement ce cas. Ajoute la commande, le résultat et les vérifications restantes au même ticket, puis relis et affiche ce qui a été enregistré.

Dans une autre session, indiquez le même projet et le même ticket et demandez quelle est la prochaine étape. Retirez les jetons et les données clients avant d’enregistrer les résultats. Masquez aussi les chemins privés avant de partager un diagnostic.

[Installation](/skill/mana-orchestrate/references/install.md) · [Mise à jour](/skill/mana-orchestrate/references/update.md) · [Diagnostic](/skill/mana-orchestrate/references/doctor.md) · [Désinstallation](/skill/mana-orchestrate/references/uninstall.md)
