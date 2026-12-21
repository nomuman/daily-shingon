import type { ContentLang } from './lang';

type Change = { title: string; body: string };
type Release = { date: string; changes: Change[] };

const releases: Record<ContentLang, Release[]> = {
  ja: [
    {
      date: '2026-12-22',
      changes: [
        {
          title: '朝から夜までの記録',
          body: '起動するとホームが開きます。説明は「使い方」から読めます。朝は行いを一つ選ぶだけで、夜はひとこと書くだけでも保存できます。',
        },
      ],
    },
    {
      date: '2026-12-20',
      changes: [
        {
          title: '夜のメモの保存先',
          body: '新しいメモは端末に保存します。サインイン中は、日ごとに本文も同期するか選べます。以前の版の記録はこの端末のゲスト欄に残り、自動では移りません。',
        },
        {
          title: '用語から用語へ',
          body: '用語集で関連する言葉をタップすると、その解説を開けます。カードと学びの出典は資料名から開けます。',
        },
        {
          title: '朝と夜の通知',
          body: 'アプリで通知を設定できなかったときは、設定画面にエラーが出ます。Web版は通知に対応していません。',
        },
      ],
    },
  ],
  en: [
    {
      date: '2026-12-22',
      changes: [
        {
          title: 'Morning and evening entries',
          body: 'The app opens on the home screen. You can save just one action in the morning or a short note in the evening.',
        },
      ],
    },
    {
      date: '2026-12-20',
      changes: [
        {
          title: 'Where your notes are stored',
          body: 'Night notes stay on this device by default. When signed in, you can opt in to syncing the text for each date. Earlier local entries stay in guest storage on this device.',
        },
        {
          title: 'Follow related terms',
          body: 'Tap a related word to read its definition. Lessons and cards now show the titles of their sources.',
        },
        {
          title: 'Morning and evening reminders',
          body: 'Settings shows an error if your device cannot schedule a reminder. Reminders are unavailable on the web.',
        },
      ],
    },
  ],
};

export function getUpdatesContent(lang: ContentLang) {
  return releases[lang];
}
