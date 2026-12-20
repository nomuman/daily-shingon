# テーブルと更新日時

[初期定義](../../../supabase/migrations/0001_init.sql)でテーブルと外部キーを作り、[権限と更新処理](../../../supabase/migrations/20260101_policies_and_triggers.sql)で本人の行に操作を限定します。新しい環境では両方が必要です。

アプリから実践記録を同期するテーブルは `entries` です。`user_id`、`entry_date`、`slot` の組に一意制約があります。

| 列                                      | 用途                                           |
| --------------------------------------- | ---------------------------------------------- |
| `body_done`、`speech_done`、`mind_done` | 朝と夜それぞれの3項目の実施状況                |
| `action_pick`                           | 朝に選んだ行い                                 |
| `sange`、`hatsugan`、`eko`              | 夜の選択                                       |
| `note_ciphertext`                       | 同期を許可した本文。列名にかかわらず現状は平文 |
| `client_updated_at`                     | 編集時刻。送信中の再編集を識別                 |
| `server_updated_at`                     | 追加・更新時にDB側で記録し、差分取得に使用     |
| `deleted_at`                            | 1件ずつ消した記録の削除時刻                    |

`profiles`、`devices`、`user_settings`、`bookmarks`、`progress` も定義されています。アプリの記録同期は、これら5テーブルに設定や学習履歴を書き込みません。6テーブルとも `auth.users` の行の削除に連動します。
