# Einzbern

Einzbern は、コーディングアシスタントがプロジェクトの記録を引き継ぐためのエンジンです。新しいセッションでも、前回の変更理由や判断の根拠、未実施のテストを調べられます。[Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate) は、アシスタントにインストールや記録の検索・書き込みの手順を案内するスキルです。両者は同じバージョンで同時にリリースされます。

[简体中文](../README.md) · [English](README.en.md) · **日本語** · [한국어](README.ko.md) · [Français](README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## はじめに

Node.js 24.0.0 以上と npx を用意します。プロジェクトのディレクトリで次のコマンドを実行し、使用するアシスタントとインストール範囲を選びます。バージョンを固定する場合やオフラインで導入する場合は [Mana Orchestrate の手順](https://github.com/tpmoonchefryan/mana-orchestrate)をご覧ください。

**POSIX / PowerShell**

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

プロジェクトのルートに戻り、アシスタントに Mana Orchestrate を読み込ませてから、次のように依頼します。

> スキルと同じバージョンの Einzbern をインストールしてください。まずライブラリの保存先と、変更するファイルやホストの設定を示し、私が確認するまで待ってください。

ダウンロード前にバージョンと配布元を確認します。同じバージョンのアーカイブが手元にあれば、ウィザードに渡せます。新規プロジェクトではライブラリを作成し、別の端末に移るときは既存のライブラリを復元します。導入済みならバージョンと動作状況を確認してから更新を判断してください。記録が見つからないときは、新規作成する前に参照先を確認しましょう。

## インストールを確認する

プロジェクトのルートで、シェルに合ったコマンドを実行します。最初の Node コマンドで起動を確認し、次のコマンドでプロジェクトを読み取り専用で診断します。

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

- **エンジン**　`current.version` が予定どおりで、`engine-version` の検査に合格しているか確認します。起動できない場合は `EINZBERN_HOME` と Node.js のバージョンを確認してください。
- **ホスト**　`doctor` の `ok`、スキルのコピー、管理対象セクション、該当するフックの結果を確認します。設定後に新しいセッションで下の読み取り専用の質問を試し、目的のライブラリから原文を取得できるか確かめます。

Claude Code と Codex はそれぞれ独自のフック設定を使います。Codex のネイティブ機能でタスクを割り当てられるか調べるには、`doctor` に `--codex-admission codex-admission.json` を追加します。対象の App Server が過去 5 分以内に生成した観測ファイルを使い、`hooks-present.detail.codexGuard.ready=true` を確認します。有効な観測がなければ、割り当ての準備状況は未確認です。

DeepSeek Harness はプラグイン経由でフックを実行します。Dot にはネイティブフックをインストールしません。Kiro、Antigravity、Devin、OpenCode は連携手順や機能が異なるため、スキルのホスト別ガイドに従って確認してください。

## 決定事項を次のセッションに引き継ぐ

注文データのエクスポート機能を担当しているとします。利用者の表計算シートでは数式が特定の列を参照しているため、列を並べ替えると計算結果が変わってしまいます。互換性の要件と確認方法を一緒に記録しましょう。

> 「CSV の既存の列順を保ち、新しい列は末尾に追加する」という決定と理由を議事録に残してください。既存のエクスポートのチケットにこの決定を関連付け、従来のシートでの検証を受け入れ条件に追加し、記録の ID を教えてください。

翌日、新しいセッションで質問だけを手掛かりに同じ記録を探せるか試します。

> 読み取りだけでお願いします。出力列の順序は変更できますか？ 決定の原文と ID を示し、その後の改訂を確認して、チケットに足りない検証結果を教えてください。

検索結果の ID から原文、適用範囲、その後の決定を確認します。見つからなければ、現在のディレクトリに紐付いたライブラリを確認し、「CSV」や「従来のシート」で再検索しましょう。推測でルールを決めつけずに済みます。

> 新しい出力を従来のシートで開いて数式の結果を確認してください。実測結果と再現手順をチケットに記入し、状態を読み直してください。未実施の項目は別に挙げてください。

チケットを読み直して `done` を確認し、実際の結果を当初の条件と照合します。従来のシートがなければ、検証用のサンプルがないことを記録し、検証は保留にします。

## 記録の管理と共有

ライブラリ `.ether/` にはチケット、議事録、知識カード、設定が保存されます。保存先はプロジェクトの内外から選べます。プロジェクトとの対応は端末に登録されます。Atelier では記録を閲覧し、有効にするプロジェクトの原則を選べます。変更前に `AGENTS.md` の管理対象セクションを確認し、手作業での編集があれば差分を確認してください。

エンジンにはテレメトリ用クライアントがありません。取得した内容はモデルのコンテキストに入る場合があり、扱いはホストによって異なります。秘密鍵や顧客の生データは記録しないでください。共有前にライブラリ全体の閲覧権限を確認しましょう。書き込みキューは端末ごとに独立しています。複数端末で使う場合は順番に書き込み、同期の完了を確認してから引き継ぎます。

一時停止するには、まずアシスタントに `user-switch --action status` で状態を確認してもらいます。`disable` はこの端末の現在のユーザーの全プロジェクトに適用されます。記録は残り、`enable` で再開できます。

## 関連情報

[インストール](/docs/wiki/Install-Wizard.md) · [コマンド一覧](/docs/wiki/CLI-Reference.md) · [端末間の同期](/docs/wiki/Multi-Device-and-Cloud.md) · [サポート](/SUPPORT.md) · [貢献](/CONTRIBUTING.md) · [脆弱性の報告](/SECURITY.md) · [プライバシー](/PRIVACY.md)
