import english from '../../content/explore/questions.en.json';
import japanese from '../../content/explore/questions.ja.json';
import type { ContentLang } from './lang';

export type ExploreSource = {
  title: string;
  url: string;
  section: string;
  supports: string;
  accessed: string;
};

export type ExploreLesson = {
  id: string;
  question: string;
  shortQuestion: string;
  bookmarkHint: string;
  nextId: string;
  lead: string;
  paragraphs: string[];
  connection: string;
  reflection: string;
  observationLink?: { title: string; url: string };
  sources: ExploreSource[];
  related: { packId: string; cardId: string; label: string };
};

const lessons: Record<ContentLang, ExploreLesson[]> = { ja: japanese, en: english };

export function getExploreLessons(lang: ContentLang): ExploreLesson[] {
  return lessons[lang];
}
