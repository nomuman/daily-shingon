# アカウントを削除する

[delete-user](../../supabase/functions/delete-user/handler.ts) は、リクエストの認証情報から本人を確認します。アプリが送るリクエスト本文に削除対象のIDを指定する必要はありません。

1. Webからの `OPTIONS` に応答し、`POST` 以外での削除を拒否します。
2. `auth.getUser` が確認した本人のIDを使って `auth.admin.deleteUser` を呼びます。管理用キーは [Edge Function](../../supabase/functions/delete-user/index.ts) の実行環境で読みます。
3. `auth.users` に対する6本の外部キーの `ON DELETE CASCADE` により、本人のデータが削除されます。導入前に[初期スキーマ](../../supabase/migrations/0001_init.sql)との一致を確認してください。
4. [クライアント](../../src/lib/auth/deleteAccount.ts)は成功応答を受けてから、この端末の対象アカウントの進捗を消し、ローカルセッションを終了します。

ネットワークが応答の途中で切れた場合は、サーバーで削除が成功していても画面に失敗が表示されることがあります。他の端末に保存済みのデータは残る場合があります。

`npm run test:database` は、関数の応答とローカルのPostgreSQLでの連鎖削除をそれぞれ検証します。実際のプロジェクトで有効な認証設定やキーは検証対象外です。
