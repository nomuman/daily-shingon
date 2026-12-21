# 一日分の教材を書く

[初日のデータ](../content/curriculum/30days.ja.json)を例にします。

| 項目                   | 編集する内容                                                             |
| ---------------------- | ------------------------------------------------------------------------ |
| `id`、`day`            | 日英で同じ識別子と日数。1日目から30日目まで各一つ                        |
| `title`                | 一日を通して取り上げる場面。初日は「玄関での身・口・意」                 |
| `learn`、`example`     | 意味を短く説明し、会話や動作の例を添える                                 |
| `actionOptions`        | `body`、`speech`、`mind` の順に、自分で試せる行いを一つずつ              |
| `recommendedActionKey` | 迷ったときに選べる最初の候補                                             |
| `nightQuestion`        | 朝の行いを思い出すきっかけになる問い                                     |
| `sources`              | `sourceIndex` 内の参照キー。表示名は日英の `learn.references` に追加する |

[教材一覧](10_curriculum_30days.md)と[英語版](../content/curriculum/30days.en.json)にも同じ変更を反映します。過去の選択肢が残ることは [actionChoices.test.ts](../__tests__/actionChoices.test.ts) で確かめられます。

```sh
npm test -- --runInBand curriculum30 content.integrity actionChoices
```
