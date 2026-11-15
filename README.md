# まいにち真言

三密（身・口・意）の学びと実践を、毎日の短い習慣として記録するアプリです。朝のチェックイン、学びカード、夜の振り返りを中心に、続けた日を見返せるようにしています。

## 実装している機能

- 朝の三密チェックインと夜の懺悔・発願・回向の記録
- 学びカード、用語集、30日間のカリキュラム
- 日別の記録、履歴、継続状況の表示
- 通知時刻、テーマ、言語の設定
- Supabaseを設定した場合のアカウント機能と記録の同期

Expo 54、React Native、TypeScript、Expo Routerを使っています。記録や設定の端末内保存に加え、同期用データの保存処理とSupabaseとの送受信処理があります。

## 起動する

CIではNode.js 20.19.4を指定しています。

```sh
npm ci
npx expo start
```

Web向けの起動は `npm run web`、ネイティブ向けのビルド・起動は `npm run ios` または `npm run android` です。ネイティブビルドには各プラットフォームの開発環境が必要です。

## 保存とクラウド同期

学習・実践の記録と設定は端末内に保存します。Supabaseの接続先を設定してサインインした場合は、記録をサーバーへ送受信する処理が動きます。そのため「すべてのデータが常に端末内だけに残る」構成ではありません。

接続設定は `EXPO_PUBLIC_SUPABASE_URL` と `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` です。公開用キーを使い、サービス権限の秘密キーをアプリへ入れないでください。設定がない場合、同期とアカウント機能は利用できません。

サーバー側の定義は [supabase](supabase)、送受信の実装は [syncNow.ts](src/sync/syncNow.ts) にあります。公開用キーの設定だけで、テーブル・認証・アクセス制御の設定が完了するわけではありません。

## 検証

```sh
npm run lint
npm run typecheck
npm test -- --runInBand
```

[__tests__](__tests__) に記録、日付、通知、カリキュラムなどのテストがあります。テストファイルがあることと、実機やクラウド同期の動作を確認したことは区別しています。

今回のREADME更新ではコードと設定を照合しました。ビルド・テストの再実行、実機通知、Supabaseとの同期、ストアの配信状態は確認していません。

## コードと資料

| 場所 | 内容 |
|---|---|
| [src/app](src/app) | Expo Routerの画面 |
| [src/components](src/components) | 画面で共通に使う部品 |
| [src/lib](src/lib) | 記録、設定、通知、日付などの処理 |
| [src/storage](src/storage) / [src/sync](src/sync) | 同期用記録の保存と送受信 |
| [content](content) | 学習コンテンツ |
| [docs/00_summary.md](docs/00_summary.md) | 製品の概要 |

## ライセンス

コード全体のライセンスは未設定です。学習コンテンツの扱いは [コンテンツ方針](docs/05_content_policy.md) を参照してください。
