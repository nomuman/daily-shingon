import type {
  Curriculum30,
  CurriculumActionOption,
  CurriculumDay,
  SanmitsuKey,
} from '../types/curriculum';

import type { ContentLang } from './lang';

const SANMITSU_KEYS: SanmitsuKey[] = ['body', 'speech', 'mind'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSanmitsuKey(value: unknown): value is SanmitsuKey {
  return typeof value === 'string' && SANMITSU_KEYS.includes(value as SanmitsuKey);
}

function toStringOrEmpty(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.filter((v) => typeof v === 'string') as string[];
  return items.length ? items : undefined;
}

function buildFallbackDay(day: number, lang: ContentLang): CurriculumDay {
  const ja = lang === 'ja';
  return {
    id: `fallback-day-${day}`,
    day,
    title: ja ? '今日の学び' : "Today's lesson",
    learn: ja
      ? '今日の教材を読み込めませんでした。次の三つから一つ選べます。'
      : "Today's lesson could not be loaded. You can still choose an action below.",
    recommendedActionKey: 'body',
    actionOptions: [
      { key: 'body', text: ja ? '姿勢を整えて一呼吸おく。' : 'Pause and adjust your posture.' },
      {
        key: 'speech',
        text: ja ? 'ひと言、ねぎらいの言葉をかける。' : 'Thank someone for their work.',
      },
      { key: 'mind', text: ja ? '今の気持ちを言葉にする。' : 'Name what you are feeling.' },
    ],
    nightQuestion: ja
      ? '今日選んだことをいつ思い出しましたか。'
      : 'When did you remember the action you chose?',
  };
}

function normalizeActionOptions(
  value: unknown,
  errors: string[],
  dayLabel: string,
): CurriculumActionOption[] | null {
  if (!Array.isArray(value)) {
    errors.push(`${dayLabel}: actionOptions is not an array`);
    return null;
  }

  const options = value
    .map((item) => {
      if (!isRecord(item)) return null;
      if (!isSanmitsuKey(item.key)) return null;
      const text = toStringOrEmpty(item.text);
      if (!text) return null;
      return { key: item.key, text };
    })
    .filter((opt): opt is CurriculumActionOption => !!opt);

  if (!options.length) {
    errors.push(`${dayLabel}: actionOptions is empty or invalid`);
    return null;
  }

  return options;
}

function normalizeDay(value: unknown, errors: string[], index: number): CurriculumDay | null {
  if (!isRecord(value)) {
    errors.push(`days[${index}] is not an object`);
    return null;
  }

  const dayLabel = `days[${index}]`;
  const dayNumber = typeof value.day === 'number' ? value.day : Number.NaN;
  if (!Number.isInteger(dayNumber)) {
    errors.push(`${dayLabel}: day must be an integer`);
    return null;
  }

  const actionOptions = normalizeActionOptions(value.actionOptions, errors, dayLabel);
  if (!actionOptions) {
    return null;
  }

  let recommendedActionKey: SanmitsuKey = actionOptions[0].key;
  if (isSanmitsuKey(value.recommendedActionKey)) {
    recommendedActionKey = value.recommendedActionKey;
  } else {
    errors.push(`${dayLabel}: recommendedActionKey is invalid`);
  }

  if (!actionOptions.some((opt) => opt.key === recommendedActionKey)) {
    errors.push(`${dayLabel}: recommendedActionKey not found in actionOptions`);
    recommendedActionKey = actionOptions[0].key;
  }

  const title = toStringOrEmpty(value.title);
  const learn = toStringOrEmpty(value.learn);
  const nightQuestion = toStringOrEmpty(value.nightQuestion);

  if (!title || !learn || !nightQuestion) {
    errors.push(`${dayLabel}: missing required title/learn/nightQuestion`);
    return null;
  }

  return {
    id: toStringOrEmpty(value.id) || `day-${dayNumber}`,
    day: dayNumber,
    title,
    learn,
    example: toStringOrEmpty(value.example) || undefined,
    recommendedActionKey,
    actionOptions,
    nightQuestion,
    tags: toStringArray(value.tags),
    sources: toStringArray(value.sources),
  };
}

function normalizeSourceIndex(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(value)) {
    if (typeof val === 'string') {
      result[key] = val;
    }
  }
  return result;
}

export function buildCurriculum30(input: unknown, lang: ContentLang): Curriculum30 {
  const errors: string[] = [];
  if (!isRecord(input)) {
    errors.push('root is not an object');
    const fallbackDays = Array.from({ length: 30 }, (_, i) => buildFallbackDay(i + 1, lang));
    console.warn('[curriculum] invalid data; using fallback', { errors });
    return {
      schemaVersion: 'unknown',
      locale: lang,
      program: '30days',
      generatedAt: 'unknown',
      sourceIndex: {},
      days: fallbackDays,
    };
  }

  const daysInput = Array.isArray(input.days) ? input.days : [];
  if (!Array.isArray(input.days)) {
    errors.push('days is not an array');
  }

  const dayMap = new Map<number, CurriculumDay>();
  daysInput.forEach((entry, index) => {
    const normalized = normalizeDay(entry, errors, index);
    if (!normalized) return;
    if (normalized.day < 1 || normalized.day > 30) {
      errors.push(`days[${index}]: day is outside 1..30 (${normalized.day})`);
      return;
    }
    if (dayMap.has(normalized.day)) {
      errors.push(`day ${normalized.day} is duplicated`);
      return;
    }
    dayMap.set(normalized.day, normalized);
  });

  const days: CurriculumDay[] = [];
  for (let day = 1; day <= 30; day += 1) {
    const found = dayMap.get(day);
    if (found) {
      days.push(found);
    } else {
      errors.push(`day ${day} is missing`);
      days.push(buildFallbackDay(day, lang));
    }
  }

  const schemaVersion = toStringOrEmpty(input.schemaVersion) || 'unknown';
  const locale = toStringOrEmpty(input.locale) || lang;
  const program = toStringOrEmpty(input.program) || '30days';
  const generatedAt = toStringOrEmpty(input.generatedAt) || 'unknown';
  const sourceIndex = normalizeSourceIndex(input.sourceIndex);

  if (!toStringOrEmpty(input.schemaVersion)) errors.push('schemaVersion is missing');
  if (!toStringOrEmpty(input.locale)) errors.push('locale is missing');
  if (!toStringOrEmpty(input.program)) errors.push('program is missing');
  if (!toStringOrEmpty(input.generatedAt)) errors.push('generatedAt is missing');

  if (errors.length) {
    console.warn('[curriculum] invalid data; using sanitized fallback', { errors });
  }

  return {
    schemaVersion,
    locale,
    program,
    generatedAt,
    sourceIndex,
    days,
  };
}

export function dayFrom(curriculum: Curriculum30, day: number): CurriculumDay {
  const index = Math.max(1, Math.min(30, Math.trunc(day) || 1)) - 1;
  return curriculum.days[index];
}
