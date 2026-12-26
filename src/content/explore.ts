import english from '../../content/explore/questions.en.json';
import japanese from '../../content/explore/questions.ja.json';
import type { ContentLang } from './lang';

export type ExploreLesson = {
  id: string;
  question: string;
  lead: string;
  paragraphs: string[];
  connection: string;
  reflection: string;
  source: { title: string; url: string };
  related: { packId: string; cardId: string; label: string };
};

const lessons: Record<ContentLang, ExploreLesson[]> = { ja: japanese, en: english };

export function getExploreLessons(lang: ContentLang): ExploreLesson[] {
  return lessons[lang];
}
