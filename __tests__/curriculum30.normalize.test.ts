import { buildCurriculum30 } from '../src/content/curriculum30.normalize';

const mockRaw = {
  schemaVersion: '',
  locale: '',
  program: '',
  generatedAt: '',
  sourceIndex: { SRC: 'https://example.com' },
  days: [
    {
      day: 1,
      id: 'day-1',
      title: 'day1',
      learn: 'learn',
      nightQuestion: 'night',
      recommendedActionKey: 'body',
      actionOptions: [{ key: 'body', text: 'a' }],
    },
  ],
};

describe('curriculum normalization', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(['ja', 'en'] as const)('keeps valid lessons and fills gaps in %s', (lang) => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const curriculum = buildCurriculum30(mockRaw, lang);
    expect(curriculum.days).toHaveLength(30);
    expect(curriculum.days[0].id).toBe('day-1');
    expect(curriculum.days[1].id).toBe('fallback-day-2');
    expect(curriculum.days[1].title).toBe(lang === 'ja' ? '今日の学び' : "Today's lesson");
    expect(curriculum.schemaVersion).toBe('unknown');
    expect(curriculum.locale).toBe(lang);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('invalid data'),
      expect.objectContaining({
        errors: expect.arrayContaining(['day 2 is missing']),
      }),
    );
  });
});
