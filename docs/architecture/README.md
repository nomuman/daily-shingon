# 記録を保存する仕組み

朝の画面で選んだ行いと、夜の画面で書いたひとことは、送信する条件が違います。設定のサインイン状態を確認してから、夜の画面でメモごとの同期を選びます。

| データ                                       | ゲスト     | サインイン中                                     |
| -------------------------------------------- | ---------- | ------------------------------------------------ |
| 朝と夜の選択、実践の有無                     | この端末   | この端末と Supabase                              |
| 新しい夜のメモ                               | この端末   | 「このメモを同期する」を選んだ場合だけ本文を送信 |
| 学習の開始日、学習済みの印、学び画面での選択 | この端末   | この端末でアカウントごとに保存                   |
| 言語、配色、通知時刻                         | 端末で共通 | 端末で共通                                       |

```mermaid
flowchart LR
  Input[朝と夜の画面] --> Owner{サインイン中}
  Owner -->|いいえ| Guest[端末のゲスト記録]
  Owner -->|はい| Store[アカウント別の SQLite / IndexedDB]
  Store -->|未送信の変更| Sync[本人と送信項目を確認]
  Sync -->|選択と許可された本文| Entries[(Supabase entries)]
  Entries -->|本人の変更分| Store
```

## 読み進め方

- [保存の単位](../04_data_model.md)と[端末側の実装](supabase/05_client_storage.md)で、日付・アカウントの境界を追えます。
- [接続前の手順](supabase/00_overview.md)と[認証](supabase/01_auth_identity.md)、[テーブル](supabase/02_database_schema.md)、[行単位の権限](supabase/03_rls_policies.md)に接続前の確認事項をまとめました。
- [同期手順](supabase/04_sync_strategy.md)は送信と再試行、[旧版の記録](supabase/06_migration_plan.md)は所有者を識別できないデータを扱います。
- [アカウント削除](50_edge_functions.md)と[プライバシー](supabase/07_security_privacy.md)には、サーバーから消えるデータと端末に残るデータを記載しています。
- [Web版](41_web_platform_notes.md)には、GitHub Pagesに載せるファイルと認証リンクの扱いがあります。
