# 教材の出典を確認する

資料へのリンクは教材の近くに置いています。参照先の追加や差し替えは、その資料を使う日や項目と一緒に行います。

| 教材                                  | 対応を確認する場所                                                   |
| ------------------------------------- | -------------------------------------------------------------------- |
| [30日分の学び](../content/curriculum) | 各日の `sources` と `sourceIndex`、翻訳ファイルの `learn.references` |
| [学びカード](../content/cards)        | 各カードの `sources` と同じテーマの `bibliography`                   |
| [用語集](../content/glossary)         | 各語の `sources`、`see_also`、`bibliography`                         |

## 参照先の例

- [高野山真言宗 総本山金剛峯寺](https://www.koyasan.or.jp/shingonshu/)で、真言宗の教えと用語の説明を確認します。
- [仁和寺の法話](https://ninnaji.jp/news/sermonsep/)で、日常五心の言葉を原文と照合します。
- [東寺の立体曼荼羅](https://toji.or.jp/smp/mandala/)と[金剛院の解説](https://www.kongohin.or.jp/mandara.html)で、図像や構成について参照している箇所を確認します。

[出典のテスト](../__tests__/content.integrity.test.ts)はキーの対応とURLの形を確認します。リンク先が現在も開けるか、説明を裏付ける段落があるかは、公開前に実際のページを開いて確認します。
