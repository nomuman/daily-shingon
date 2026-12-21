# 画面を組み立てる部品

色・余白・角丸・フォントは[テーマ](../../src/ui/theme.tsx)で管理します。見出しにはZen Old Mincho、本文にはZen Kaku Gothic Newを使っています。明暗どちらの配色でも文字と操作の状態を確認します。

| 部品                                                            | 使う場所と確認点                                                           |
| --------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Screen](../../src/components/Screen.tsx)                       | 画面の背景と端末の安全領域。画面下の操作が隠れないか確認する               |
| [Dawn](../../src/components/Dawn.tsx)                           | ホームの挿絵。端末の幅に応じて表示範囲を変える                             |
| [AppButton](../../src/components/AppButton.tsx)                 | ラベルのある操作。保存中に重ねて実行できないようにする                     |
| [DeleteEntryButton](../../src/components/DeleteEntryButton.tsx) | 一日分の朝または夜の記録を消す操作。確定と取り消しの両方を試す             |
| [InlineTerm](../../src/components/InlineTerm.tsx)               | 用語の短い説明。選択肢を押す操作と説明を開く操作を分ける                   |
| [SourceLink](../../src/components/SourceLink.tsx)               | 出典の表示。読み手に分かる資料名を使う                                     |
| [SyncNotice](../../src/components/SyncNotice.tsx)               | 未送信の変更とメモの削除待ち。再同期した後に表示が更新されることを確かめる |

[幅の判定](../../src/ui/responsive.tsx)を使う画面では、狭いスマートフォン、タブレット、横長のブラウザで折り返しを見ます。文字の拡大、キーボード、画面読み上げでも操作名と選択状態を確認します。
