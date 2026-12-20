# Expoのバージョンを更新するとき

現在の依存関係は[package.json](../../package.json)と[ロックファイル](../../package-lock.json)を確認します。Node.jsは[.nvmrc](../../.nvmrc)に合わせます。

1. 更新前の状態で `npm ci` と[通常の検査](../../README.md)を実行し、すでに失敗している項目を控えます。
2. [Expoの更新手順](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/)と対象版の変更点を確認します。複数版をまたぐときは、各段階で `npx expo install --check` と `npm run doctor` の結果を見ます。
3. 依存関係とロックファイルの差分を確認し、`npm run licenses` で同梱する表示を更新します。`npm audit` の結果は直接利用しているものと、ビルドやテスト経由のものを分けて確認します。
4. 作業コピーでネイティブ構成を再生成し、権限、起動、保存、通知を確認します。端末内の古いデータを読み出せることも確かめます。
5. Web版は[Pagesと同じパス](../architecture/41_web_platform_notes.md)で開きます。初回案内、履歴、設定、認証からの戻り先を直接開けるか確認します。

[配信の起動条件](../11_release_eas.md)を確認し、検証中のビルドを外部に配信しないようにしてください。
