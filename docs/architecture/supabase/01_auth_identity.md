# サインインと確認メール

[認証処理](../../../src/auth/signInWithEmail.ts)ではメールアドレスとパスワードを使います。確認メールから戻ると、登録時と同じブラウザまたは端末で [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) のコードをセッションと交換します。

| 環境                 | 戻り先                                                                    |
| -------------------- | ------------------------------------------------------------------------- |
| iOS / Android ビルド | `dailyshingon://auth/callback`                                            |
| GitHub Pages         | `https://nomuman.github.io/daily-shingon/app/auth/callback`               |
| ローカルのWeb版      | 開発サーバーのオリジンと、実際のベースパスに `/auth/callback` を付けたURL |

[登録されているリダイレクト先](https://supabase.com/docs/guides/auth/redirect-urls)と照合します。Web版では処理開始時にアドレスバーからクエリとフラグメントを除きます。確認メールのリンクやセッション情報をIssueやログへ貼らないでください。

[ルート画面](../../../src/app/_layout.tsx)は認証状態の初回通知を待ちます。ユーザーが変わると各画面の入力状態を初期化します。
