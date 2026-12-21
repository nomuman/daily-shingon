# まいにち真言

朝に一つ、今日やってみたいことを選びます。たとえば「返事の前に一呼吸おく」。夜はその場面を振り返り、カレンダーから日ごとの記録を読み返せます。

真言密教の三密（身・口・意）を手がかりに、30日分の教材、36枚の学びカード、43項目の用語集を日本語と英語で収録しています。用語から関連語や寺院の解説へ進めます。

<p>
  <img src="docs/screens/home.png" width="30%" alt="朝の記録に進めるホーム" />
  <img src="docs/screens/entry.png" width="30%" alt="選んだ行いと朝・学び・夜の記録を並べた日付別の詳細" />
  <img src="docs/screens/evening.png" width="30%" alt="一日を終えたあとのダークモード表示" />
</p>

用語集では「三密」を「さんみつ」や「ｻﾝﾐﾂ」でも探せます。学びカードでは「密教 顕教」のように、空白で区切って複数の言葉を指定できます。

## Webで試す

Node.jsのバージョンを[.nvmrc](.nvmrc)に合わせます。サーバーを用意せずゲストで試せます。

```sh
npm ci
npm run web
```

1. 初回の案内を読み、朝の画面で行いを選んで保存します。
2. 学びの画面で、その日の問いと参考資料を開きます。
3. 夜にひとこと書いて保存し、ページを再読み込みして履歴から今日の記録を開きます。

iOSは `npm run ios`、Androidは `npm run android` で開発ビルドを作ります。対応する開発環境が必要です。朝と夜の通知はiOSとAndroidで設定できます。

## 記録の保存先

| 使い方       | 保存先                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------ |
| ゲスト       | 端末またはブラウザ内。サインインしてもゲスト記録を自動送信しません。                       |
| サインイン中 | 朝と夜の選択をアカウント別に保存し、Supabaseと同期します。                                 |
| 夜のメモ     | 新しいメモは端末のみ。その日の「このメモを同期する」をオンにして保存すると本文も送ります。 |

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

Web版はブラウザで初回案内、言語・配色の変更、記録の保存と再読み込みを試せます。テストは `page-dist/app` のファイルを読み、外部への通信を遮断します。最初に以下を実行してください。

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
