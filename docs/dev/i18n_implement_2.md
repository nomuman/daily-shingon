# 教材を二言語で読み込む

[useContentLang](../../src/content/useContentLang.ts)で画面の言語を取得し、選んだ言語とIDで教材を引きます。新しい語に既存の語と同じIDを付けると、過去のリンクが別の語を開いてしまいます。

- [30日分の学び](../../src/content/curriculum30.ts)は日数で選びます。[読み込み時の補正](../../src/content/curriculum30.normalize.ts)は、欠けた日や想定外の入力を扱います。
- [学びカード](../../src/content/cards.ts)はテーマとカードのIDで選びます。新しいテーマを追加するときは、日英のJSONを両方読み込むようにします。
- [用語集](../../src/content/glossary.ts)はIDで引きます。見出し、読み、関連語、出典を日英で開いて確認します。

```sh
npm test -- --runInBand cards glossary content.integrity curriculum30
```

語の意味や出典を直すときは[教材の編集方針](../05_content_policy.md)も確認してください。
