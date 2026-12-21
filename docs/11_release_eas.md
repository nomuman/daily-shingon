# ビルドと配信が始まる条件

このリポジトリでは、文書だけの変更を `main` に取り込んだ場合にもPagesの更新とアプリの検証が始まります。配信を予定していない変更は作業ブランチで確認してください。

| 操作                          | ワークフロー                                                                     | 何が起きるか                                            |
| ----------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------- |
| プルリクエストを作成・更新    | [CI](../.github/workflows/ci.yml)・[ラベル](../.github/workflows/pr-labeler.yml) | コードや教材の検査、Web版のビルド、変更量のラベル付け   |
| `main` の更新                 | [Pages](../.github/workflows/pages.yml)                                          | 紹介、問い合わせ、プライバシー、Webアプリをまとめて公開 |
| `main` の更新                 | [EAS Build](../.github/workflows/eas-build.yml)                                  | 設定に応じてプレビューをビルド、または書き出しを検証    |
| `v*.*.*` に一致するタグの送信 | EAS Build                                                                        | 両OSの `production` ビルドと `--auto-submit` を依頼     |

GitHub Actionsの `EXPO_TOKEN` が設定済みの場合、`main` の更新でiOS・Androidの `preview` ビルドをEASに依頼します。未設定の場合は両OS向けにJavaScriptとアセットを書き出します。実行の概要でどちらを行ったか確認してください。書き出しだけでは端末にインストールできるアプリは作成されません。

Pagesには手動実行もあります。EASの手動実行では、選択した参照が `main` ならプレビュー、`refs/tags/v` で始まれば本番のジョブが対象です。

## 配信を始めずに確認する

1. [README](../README.md) の検査を通します。サイトの公開対象は [prepare-pages.mjs](../scripts/prepare-pages.mjs) の一覧で確認できます。
2. [Web版の配置](architecture/41_web_platform_notes.md)に従ってローカルで開き、初回案内、記録、履歴、言語切り替えを試します。
3. 実機では[動作確認表](checklists/implementation_checklist.md)を使います。新しいビルドを試す前に、前の版で作ったダミーの記録を残しておきます。

## 配信前に決めること

- [eas.json](../eas.json) のバージョン管理は `local` です。[app.json](../app.json) のバージョン、iOSのビルド番号、Androidのバージョンコードを配信先と突き合わせます。
- 同期を有効にする場合は[接続先と削除機能](architecture/supabase/00_overview.md)を先に確認します。Pages用のGitHub設定と、EASが使う設定は別です。`EXPO_PUBLIC_` の値はビルドから読めます。
- 提出先の設定を書いているのは `submit.production.ios` だけです。タグを送る前に、Androidを含む提出先、認証情報、配信トラック、公開範囲を確認します。
- ビルド完了、ストアへの送信、審査、利用者への配信はそれぞれ[配信記録](checklists/release_todo.md)に残します。

[Expoの自動提出の説明](https://docs.expo.dev/build/automate-submissions/)も参照してください。
