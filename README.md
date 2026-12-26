# まいにち真言

「真言密教は何を目指すの？」「なぜ声や身体を使うの？」「曼荼羅は何を表すの？」。ホームで気になる問いを一つ選ぶと、教えと日常の例を読めます。続きはそのまま読むか、次の問いにしおりを挟んで、また今度。読むだけでも、しおりを挟んでも、30日間の学びは始まりません。

[ブラウザで開く](https://nomuman.github.io/daily-shingon/app/) · [記録の保存先](#記録の保存先)

日常で試したくなったら、朝は「玄関で靴をそろえる」などの行いを一つ選べます。夜はメモだけでも、3つの問いに答えても記録できます。

真言密教の三密（身・口・意）を手がかりに、30日分の教材、36枚の学びカード、43項目の用語集を日本語と英語で収録しています。用語から関連語や寺院の解説へ進めます。

<p>
  <img src="docs/screens/home.png" width="30%" alt="三つの問いと朝の記録に進めるホーム" />
  <img src="docs/screens/entry.png" width="30%" alt="選んだ行いと朝・学び・夜の記録を並べた日付別の詳細" />
  <img src="docs/screens/evening.png" width="30%" alt="一日を終えたあとのダークモード表示" />
</p>

用語集では「三密」を「さんみつ」や「ｻﾝﾐﾂ」で探せます。英語版では「Kukai」と「Kūkai」で同じ項目が見つかります。学びカードは「密教 顕教」のように言葉を組み合わせて探せます。

「説明から用語を思い出す」を選ぶと、名前が伏せられます。一枚を開くと日本語と英語が並びます。別の一枚を開くと、前の答えはまた隠れます。「つながる言葉を当てる」を押すと、検索条件はそのままで関連語の説明に進めます。ひとつ前の言葉に戻ることもできます。

**Can you name it in two languages?** Search the glossary for 三密 or Three Mysteries in either language. Choose “Recall a term from its meaning” to cover the names, then tap one description to see both names together. Choose “Guess a related term” to follow clues beyond the search results. Go back one term at a time. Nothing is graded or saved.

## 手元で動かす

Node.jsのバージョンを[.nvmrc](.nvmrc)に合わせます。ゲストで使う場合はSupabaseの設定を省けます。

```sh
npm ci
npm run web
```

iOSは `npm run ios`、Androidは `npm run android` で開発ビルドを作ります。対応する開発環境が必要です。朝と夜の通知はiOSとAndroidで設定できます。

## 記録の保存先

| 使い方       | 保存先                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| ゲスト       | 端末またはブラウザ内。サインインしてもゲスト記録を自動送信しません。                                     |
| サインイン中 | 朝と夜の選択をアカウント別に保存し、Supabaseと同期します。                                               |
| 入門のしおり | 端末またはブラウザに、ゲストと各アカウントで別々に一つずつ保存します。同期はしません。ホームで外せます。 |
| 夜のメモ     | 新しいメモは端末のみ。その日の「このメモを同期する」をオンにして保存すると本文も送ります。               |

同期をオフに戻して保存すると、次の同期でサーバーの本文を消し、この端末の本文は残します。サインアウトしても端末のデータは残ります。旧版でアカウントを区別せずに保存した記録は、共用端末のゲスト画面に表示される場合があります。端末やブラウザのバックアップは、OSやブラウザの設定に従います。

同期を試す場合は[接続前の手順](docs/architecture/supabase/00_overview.md)で認証とテーブル権限を確認し、`.env.example` を参考に公開用の設定を用意します。`EXPO_PUBLIC_` の値は配布されるアプリから読めます。管理用の秘密鍵は置かないでください。

## コードを読む

Expo SDK 58、React Native、Expo Router、TypeScriptを使用しています。

- [画面](src/app)から[保存](src/features/entries/saveEntry.ts)、[端末ストレージ](src/storage)、[同期処理](src/sync/syncNow.ts)の順に追えます。[保存先の図](docs/architecture/README.md)も参照してください。
- [通知の予約](src/lib/notifications.ts)と[設定画面](src/app/%28tabs%29/settings.tsx)で、設定画面を開いたときと端末の設定から戻ったときに、許可と朝・夜の予約を確認します。通知を再開するには端末で許可してから、アプリでもオンにします。
- [30日の教材](docs/10_curriculum_30days.md)、[日英のデータ](content)、[編集方針](docs/05_content_policy.md)をまとめています。

## 変更を確認する

```sh
npm run format:check
npm run lint
npm run typecheck
npm test -- --runInBand
npm run test:database
npm run test:pages
npm run licenses:check
npm run doctor
npm audit --audit-level=moderate
```

`package.json` の `overrides` で、SVGの解析やテスト、Expoの変更検出に使う依存パッケージのバージョンを指定しています。更新時は `npm ci` からやり直し、`npm run licenses` でアプリ内のライセンス一覧も更新してください。

ブラウザテストは外部への通信を遮断し、`page-dist/app` で初回の保存、再読み込み、言語・配色の変更を確かめます。

```sh
npx playwright install chromium --only-shell
npm run build:pages
npm run test:web
```

すでに `page-dist` がある場合は、そのまま `npm run test:web` で前回のビルドを確認できます。作り直す場合は、前回の出力を別の場所に移してから `npm run build:pages` を実行します。

データベーステストはPGliteで2人分のアクセス権と削除を確認します。実際のSupabaseプロジェクトには接続しません。通知の表示や別端末との同期は[端末での確認項目](docs/checklists/implementation_checklist.md)で扱います。

[Pagesのビルド](docs/architecture/41_web_platform_notes.md)と[配信が始まる条件](docs/11_release_eas.md)は別にまとめています。

## 利用条件

リポジトリ全体を対象とするライセンスは未設定です。依存パッケージとフォントの表示は[ライセンス画面](src/app/licenses.tsx)にあります。
