import type { ContentLang } from './lang';

export type RoadmapStatus = 'wip' | 'beta' | 'idea' | 'done';

export type RoadmapItem = {
  id: string;
  title: string;
  status?: RoadmapStatus;
  detail: string;
};

export type ChangelogItem = {
  id: string;
  dateLabel: string;
  title: string;
  body: string;
  tag?: string;
  badges?: string[];
};

export type UpdatesContent = {
  roadmap: RoadmapItem[];
  changelog: ChangelogItem[];
};

const UPDATES_CONTENT: Record<ContentLang, UpdatesContent> = {
  ja: {
    roadmap: [
      {
        id: 'sync-hardening',
        title: '同期できなかった日の一覧',
        status: 'idea',
        detail: '未送信の記録を日付で選び、内容を確かめてから再送できる画面を検討しています。',
      },
      {
        id: 'accessibility-pass',
        title: '文字を拡大したときの表示',
        status: 'idea',
        detail:
          '朝と夜の記録で、文字を大きくしても選択肢と保存ボタンを見つけやすい配置を検討しています。',
      },
    ],
    changelog: [
      {
        id: 'note-sharing',
        dateLabel: '2026-12-20',
        title: '夜のメモの保存先',
        body: 'メモは最初は端末だけに保存します。サインイン中は、日ごとに本文も同期するか選べます。以前の版の記録はこの端末のゲスト欄に残り、自動では移りません。',
      },
      {
        id: 'related-terms',
        dateLabel: '2026-12-20',
        title: '用語から用語へ',
        body: '用語集で関連する言葉をタップすると、その解説を開けます。カードと学びの出典は資料名から開けます。',
      },
      {
        id: 'reminders',
        dateLabel: '2026-12-20',
        title: '朝と夜の通知',
        body: 'アプリで通知を設定できなかったときは、設定画面にエラーが出ます。Web版は通知に対応していません。',
      },
    ],
  },
  en: {
    roadmap: [
      {
        id: 'sync-hardening',
        title: 'Review unsent entries',
        status: 'idea',
        detail: 'Choose an unsent entry by date, review its contents and try sending it again.',
      },
      {
        id: 'accessibility-pass',
        title: 'Larger text',
        status: 'idea',
        detail:
          'Keep the choices and Save button easy to find when the text size increases on the morning and evening screens.',
      },
    ],
    changelog: [
      {
        id: 'note-sharing',
        dateLabel: '2026-12-20',
        title: 'Where your notes are stored',
        body: 'Night notes stay on this device by default. When signed in, you can opt in to syncing the text for each date. Earlier local entries stay in guest storage on this device.',
      },
      {
        id: 'related-terms',
        dateLabel: '2026-12-20',
        title: 'Follow related terms',
        body: 'Tap a related word to read its definition. Lessons and cards now show the titles of their sources.',
      },
      {
        id: 'reminders',
        dateLabel: '2026-12-20',
        title: 'Morning and evening reminders',
        body: 'Settings shows an error if your device cannot schedule a reminder. Reminders are unavailable on the web.',
      },
    ],
  },
};

export function getUpdatesContent(lang: ContentLang): UpdatesContent {
  return UPDATES_CONTENT[lang] ?? UPDATES_CONTENT.ja;
}
