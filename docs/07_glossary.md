# 用語集を編集する

[日本語](../content/glossary/glossary.ja.json)と[英語](../content/glossary/glossary.en.json)で同じ語に同じ `id` を使います。画面のリンクにIDを使うので、表記を変えてもIDを維持します。

| 項目                | 役割                                           |
| ------------------- | ---------------------------------------------- |
| `term`、`reading`   | 見出しと読み。かなでも検索できるかを確認します |
| `short`             | 朝や夜の記録をしながら読める短い説明           |
| `definition`        | 用語の意味と、補足が必要な背景                 |
| `category`、`level` | 一覧に表示する分類や難易度                     |
| `see_also`          | 次に開くと理解が進む関連語のID                 |
| `sources`           | 同じファイルの `bibliography` にある資料のキー |

たとえば「懺悔」を編集したら、夜の画面で説明を開き、用語集でも検索します。関連語を一つたどり、元の画面に戻れること、参照資料を資料名から開けることを日英で確認します。

```sh
npm test -- --runInBand glossary content.integrity
```
