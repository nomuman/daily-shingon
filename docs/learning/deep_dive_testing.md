# 変更した動作に合わせてテストを選ぶ

| 変更箇所           | 実行例                                                   | 確かめられること                                       |
| ------------------ | -------------------------------------------------------- | ------------------------------------------------------ |
| 日付とカレンダー   | `npm test -- --runInBand date history heatmap365`        | うるう日、日付の境界、途中の保存と完了の扱い           |
| 同期とアカウント   | `npm test -- --runInBand sync.test entryStore reset`     | 別アカウントの記録、メモの送信条件、通信失敗時の再試行 |
| 通知               | `npm test -- --runInBand notifications`                  | 権限を拒否したときや予約に失敗したときの後処理         |
| 教材               | `npm test -- --runInBand content.integrity curriculum30` | 出典と参照キー、日英の対応、想定外の入力               |
| 公開ページ         | `npm run test:pages`                                     | 公開対象と生成先に残ったファイルの扱い                 |
| データベースと削除 | `npm run test:database`                                  | テスト用のデータでアクセス権とアカウント削除を確認     |

テストで通信や通知を置き換える場合も、画面から見える結果を確認します。OSの通知が届く時刻や、別端末に同期した実際の表示は、[端末での項目](../checklists/implementation_checklist.md)を使います。
