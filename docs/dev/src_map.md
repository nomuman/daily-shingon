# 画面と処理の対応表

操作の入口は `src/app/`、保存や読み込みは `src/lib/`、アカウント別の記録は `src/storage/` にあります。

## 1. 画面・ルーティング（Expo Router）

- `src/app/index.tsx`: ホームへの入口
- `src/app/_layout.tsx`: アプリ全体レイアウト
- `src/app/+html.tsx` と `src/components/WebPageTitle.tsx`: Web版の初期HTML、ページ名と表示言語
- `src/app/+not-found.tsx`: 404
- `src/app/onboarding.tsx`: 「使い方」で読める一日の流れと身・口・意の例
- `src/app/explore.tsx`: 入門一覧と解説。出典、日常例、次の問い、しおり、関連カード
- `src/app/(tabs)/_layout.tsx`: ホームと各画面のスタック
- `src/app/(tabs)/index.tsx`: ホーム。三つの問い、しおり、今日の行いと記録、目次
- `src/app/(tabs)/morning.tsx`: 朝の記録
- `src/app/(tabs)/night.tsx`: 夜の記録
- `src/app/(tabs)/settings.tsx`: 設定
- `src/app/(tabs)/learn/_layout.tsx`: 学習領域レイアウト
- `src/app/(tabs)/learn/index.tsx`: 学習トップ
- `src/app/(tabs)/learn/cards/index.tsx`: カード一覧
- `src/app/(tabs)/learn/cards/[packId].tsx`: パック詳細
- `src/app/(tabs)/learn/cards/[packId]/[cardId].tsx`: カード詳細
- `src/app/(tabs)/learn/glossary/index.tsx`: 用語集一覧
- `src/app/(tabs)/learn/glossary/[termId].tsx`: 用語詳細
- `src/app/day/[date].tsx`: 日付別詳細
- `src/app/history.tsx`: 履歴
- `src/app/updates.tsx`: 更新履歴
- `src/app/licenses.tsx`: OSS ライセンス
- `src/app/auth/callback.tsx`: 認証コールバック

## 2. UI レイヤ（再利用部品 / デザイン基盤 / アセット）

- `src/components/AppIcon.tsx`: アプリアイコン表示
- `src/components/AppButton.tsx`: 統一ボタン
- `src/components/CheckedOption.tsx` と `src/components/CheckedOption.web.tsx`: 朝のチェック項目と設定の選択肢。Webでは標準のチェックボックスとラジオボタンを使用
- `src/components/BackButton.tsx`: 戻るボタン
- `src/components/ErrorState.tsx`: エラー表示
- `src/components/SourceLink.tsx`: 教材の出典名とリンク先の表示
- `src/components/ReminderTime.tsx`: 端末の時刻選択と確定前の取消
- `src/components/Screen.tsx`: 画面とセーフエリア
- `src/components/EntrySaveBar.tsx`: 朝、学び、夜の保存ボタンと書き込みエラー
- `src/components/ActionPicker.tsx`: 朝と学びで使う行いの単一選択
- `src/components/Dawn.tsx`: ホームの挿絵
- `src/components/DeleteEntryButton.tsx`: 朝・夜の削除確認
- `src/components/SearchInput.tsx`: 検索入力、条件変更時の先頭への移動、検索結果がない場合の案内
- `src/components/SurfaceCard.tsx`: 統一カード面
- `src/components/TagRow.tsx`: タグ表示
- `src/components/InlineTerm.tsx`: インライン用語解説（タップで展開）
- `src/ui/theme.tsx`: 色、余白、書体
- `src/ui/useAppFonts.ts` / `src/ui/useAppFonts.web.ts`: アプリとWebで同梱のLINE Seed JPを読み込む。片方が使えない場合はもう一方の太さに揃える
- `src/ui/responsive.tsx`: レスポンシブ補助
- `src/assets/icons/icon-arrow-forward.svg`: アイコン
- `src/assets/icons/icon-arrow-ne.svg`: アイコン
- `src/assets/icons/icon-bookmark.svg` と `src/assets/icons/icon-bookmark-outline.svg`: しおりの有無
- `src/assets/icons/icon-check.svg`: アイコン
- `src/assets/icons/icon-home.svg`: アイコン
- `src/assets/icons/icon-learn.svg`: アイコン
- `src/assets/icons/icon-memo.svg`: アイコン
- `src/assets/icons/icon-morning.svg`: アイコン
- `src/assets/icons/icon-night.svg`: アイコン
- `src/assets/icons/icon-settings.svg`: アイコン
- `src/assets/icons/icon-uncheck.svg`: アイコン

## 3. ドメイン機能（ユースケース単位）

- `src/features/entries/saveEntry.ts`: 記録の保存

## 4. データ・コンテンツ層（教材 / 文言 / 型）

- `src/content/cards.ts`: カード定義
- `src/content/explore.ts`: `content/explore/` にある日英の入門の問い・出典・関連カード
- `src/content/curriculum30.ts`: カリキュラム基盤
- `src/content/curriculum30.normalize.ts`: 不足した日と範囲外の日数を補正
- `src/content/curriculum30.en.ts`: 英語カリキュラム
- `src/content/curriculum30.ja.ts`: 日本語カリキュラム
- `src/content/glossary.ts`: 用語集データ
- `src/content/lang.ts`: コンテンツ言語定義
- `src/content/oss-licenses.ts`: OSS ライセンスデータ
- `src/content/updates.ts`: 更新履歴データ
- `src/content/types.ts`: コンテンツ型
- `src/content/useContentLang.ts`: コンテンツ言語フック
- `src/locales/en/common.json`: 英語 UI 文言
- `src/locales/ja/common.json`: 日本語 UI 文言

## 5. 永続化・同期・認証

- `src/storage/account.ts` でアカウント別の保存先を選択
- `src/storage/entryStore.ts`: ストア共通定義
- `src/storage/entryStore.types.ts`: ストア型
- `src/storage/entryStore.native.ts`: ネイティブ実装
- `src/storage/entryStore.web.ts`: Web 実装
- `src/sync/syncNow.ts`: 同期の順序、実行、未送信データの確認
- `src/components/SyncNotice.tsx`: 通信が戻るまで残る変更と削除の確認待ち
- `src/auth/signInWithEmail.ts`: メール認証
- `src/lib/auth/deleteAccount.ts`: アカウント削除（Edge Function呼び出し＋ローカル消去）

## 6. 共通ライブラリ / 型定義

- `src/lib/date.ts`: 日付ユーティリティ
- `src/lib/engagement.ts`: 継続度合いの算出
- `src/lib/heatmap365.ts`: 年間ヒートマップ
- `src/lib/history.ts`: 履歴ロジック
- `src/lib/learningSearch.ts`: 用語とカードの検索（かな・全角半角の揺れと複数語に対応）
- `src/lib/learnLog.ts`: 学び完了ログ
- `src/lib/morningLog.ts`: 朝ログ
- `src/lib/nightLog.ts`: 夜ログ
- `src/lib/notificationClient.ts` / `src/lib/notificationClient.web.ts`: ネイティブ版だけで通知ライブラリを読み込む
- `src/lib/notifications.ts`: 通知の権限、予約、時刻の変更
- `src/lib/useEntryWriter.ts`: 記録の二重送信とアカウント切り替え時の誤更新を防ぐ
- `src/lib/useBackOrHome.ts`: 前の画面に戻る。直接開いたときはホームへ移動
- `src/lib/programDay.ts`: 学習日程ロジック
- `src/components/BookmarkError.tsx`: しおりの読込・更新失敗と操作の再試行
- `src/lib/exploreBookmark.ts`: 利用者ごとに端末だけに残す入門のしおり。開始日や実践記録は変更しない
- `src/lib/reset.ts`: リセット処理
- `src/lib/settings.ts`: 設定ロジック
- `src/lib/storage.ts`: ストレージ共通
- `src/lib/supabase.ts`: Supabase 連携
- `src/lib/themePreference.ts`: テーマ設定
- `src/lib/actionChoices.ts`: 教材が更新された後も、選んだ当時の文を表示する
- `src/lib/todayLog.ts`: 今日のログ
- `src/lib/i18n/index.ts`: i18n 入口
- `src/lib/i18n/detectLocale.ts`: ロケール検出
- `src/lib/i18n/storage.ts`: i18n 設定保存
- `src/types/fonts.d.ts`: Web用フォントの読み込み型
- `src/types/curriculum.ts`: カリキュラム型
- `src/types/formatjs-intl-pluralrules.d.ts`: 型定義補助
- `src/types/svg.d.ts`: SVG 型定義

## 7. Supabase Edge Functions

- `supabase/config.toml`: Edge Functions 設定
- `supabase/functions/delete-user/index.ts` / `supabase/functions/delete-user/handler.ts`: セッションを検証して本人のアカウントを削除し、関連する6テーブルは外部キーで削除
