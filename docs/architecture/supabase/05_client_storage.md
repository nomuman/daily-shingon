# 端末の保存領域

- ゲストの朝と夜の記録は AsyncStorage に保存します。ユーザーを特定できない過去の記録は[旧版の扱い](06_migration_plan.md)を参照してください。
- サインイン中はアカウントごとに、[iOS・Android の SQLite](../../../src/storage/entryStore.native.ts) または [Web の IndexedDB](../../../src/storage/entryStore.web.ts) に保存します。未送信の印と最後の同期日時もこの中にあります。
- 学習の開始日や学習済みの印は[アカウント別のキー](../../../src/storage/account.ts)を使います。言語・配色・通知時刻は端末で共通です。
- `localNote` は端末にだけ残すメモです。同期対象の `noteText` と分けて保持します。同期していた本文を消す操作は `clearRemoteNote` に記録します。

サインアウト後も端末の記録は残ります。共有端末で保存先の違いだけをアクセス制限として使うことはできません。
