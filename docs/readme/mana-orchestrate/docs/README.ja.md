# Mana Orchestrate

昨日の不具合調査を新しいセッションで再開するとき、前回どのテストが失敗したかをコーディングアシスタントに聞けます。Mana Orchestrate は、導入から記録の検索、結果の書き込みまでを案内するスキルです。ローカルで動く [Einzbern](https://github.com/tpmoonchefryan/einzbern) エンジンがプロジェクトのチケット、決定事項、ナレッジカードを管理します。

[简体中文](../README.md) · [English](README.en.md) · **日本語** · [한국어](README.ko.md) · [Français](README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## スキルを読み込む

Git、Node.js 24.0.0 以上、npx を用意します。

最新版はプロジェクトで `npx skills add tpmoonchefryan/mana-orchestrate` を実行し、アシスタントとインストール範囲を選びます。このリリースに固定するには、プロジェクト外の空のディレクトリで次のコマンドを実行し、グローバルインストールを選びます。プロジェクト専用にする場合は、2 行目をプロジェクト内で実行し、クローン先のパスを指定してください。

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

ホストで新しいセッションを開き、次のように依頼します。

> `mana-orchestrate` を読み込んで、見つかったインストールガイドを教えて。ダウンロードやファイルの変更はまだしないで。

`references/install.md` が見つかれば準備完了です。見つからない場合は、プロジェクト単位とグローバルのどちらにインストールしたか、ホストがどこを検索するかを確認します。

## このプロジェクトで Einzbern を使う

> このプロジェクトに Einzbern {{version}} を導入して。ライブラリの場所、連携するホスト、変更するファイルを先に示して、確認を待って。

ウィザードは未決定の項目をまとめて質問します。エンジンのダウンロードには許可が必要です。手元の配布アーカイブと付属の `.sha256` ファイルも使えます。適用前にプロジェクトのルート、共有ライブラリ `Ether` の場所、ホスト設定を確認します。特に他のプロジェクトにも影響するグローバル設定に注意してください。

**導入済みの場合**は現在のバージョンと更新計画を尋ねます。スキルの更新後もエンジンのバージョンを確認してください。別の端末で既存のライブラリを使うには復元を選びます。連携設定だけに問題があれば修復を試し、更新後に不具合があれば以前のエンジンへのロールバックを依頼できます。

## 導入結果を確認する

登録済みのプロジェクトのルートで、端末に合う方を実行します。インストール先を変更した場合は、先に `EINZBERN_HOME` に実際の端末用ディレクトリを指定します。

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

1. **エンジン**。最初の 2 つの Node コマンドが順に `ENGINE_LIST_READY`、`CLI_CATALOG_READY` を返し、`current.version` が `{{version}}` であることを確認します。起動できない場合は Node.js のバージョンとランチャーの場所を調べます。
2. **プロジェクト**。`doctor` は端末の登録情報、スキルのコピー、連携設定を検査します。失敗した項目名と理由コードを伝え、修復案を依頼します。
3. **ホスト**。新しいセッションでホスト別の診断ガイドに従い、フックが実行されたかを確認するよう依頼します。Claude Code、Codex、Kiro、Antigravity、DeepSeek Harness で連携方法は異なります。Kiro CLI と IDE は別々に確認します。Codex では、現在のクライアントで実際に取得した許可判定の記録がある場合のみ、`--codex-admission` で `doctor` に渡します。記録がなければエージェントへの作業委任が許可されているかは未確認です。

## 失敗したテストから再開する

> 空の表をエクスポートできない件のチケットを探して。前回は何を試した？ まだ失敗するテストと根拠になる記録を示して。

> そのケースだけを再実行して。コマンド、結果、未確認の項目を元のチケットに追記し、保存した内容を読み直して見せて。

別のセッションで同じプロジェクトとチケットを指定し、次の作業を尋ねてみましょう。記録前にトークンと顧客データを削除し、診断結果を共有する際は個人用のパスも伏せます。

[インストール](/skill/mana-orchestrate/references/install.md) · [更新](/skill/mana-orchestrate/references/update.md) · [診断](/skill/mana-orchestrate/references/doctor.md) · [アンインストール](/skill/mana-orchestrate/references/uninstall.md)
