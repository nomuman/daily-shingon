import { getGlossary, getGlossaryEntry, nextRelatedTerm } from '../src/content/glossary';

describe('glossary content', () => {
  it('returns glossary metadata and entries', () => {
    const glossary = getGlossary();
    expect(glossary.meta.language).toBe('ja');
    expect(glossary.entries.length).toBeGreaterThan(0);
  });

  it('finds entry by id', () => {
    const entry = getGlossaryEntry('core.shingon');
    expect(entry?.id).toBe('core.shingon');
    expect(entry?.term).toContain('真言');
  });
});

it('pairs meanings and names by stable id, not by row position', () => {
  for (const lang of ['ja', 'en'] as const) {
    const other = lang === 'ja' ? 'en' : 'ja';
    for (const entry of getGlossary(lang).entries) {
      const counterpart = getGlossaryEntry(other, entry.id);
      expect(counterpart?.term.trim()).toBeTruthy();
      const name = entry.term.split(/[(（]/)[0].trim();
      expect(entry.short.toLowerCase()).not.toContain(name.toLowerCase());
    }
  }
});

it('follows a related clue without looping back or changing the trail', () => {
  for (const lang of ['ja', 'en'] as const) {
    const start = 'doctrine.sanmitsu';
    const trail = [start];
    const seen = new Set(trail);
    while (true) {
      const previous = trail[trail.length - 1];
      const next = nextRelatedTerm(lang, trail);
      if (!next) break;
      expect(getGlossaryEntry(lang, previous)?.see_also).toContain(next.id);
      expect(seen.has(next.id)).toBe(false);
      seen.add(next.id);
      trail.push(next.id);
    }
    expect(trail.length).toBeGreaterThan(1);
    expect(nextRelatedTerm(lang, [start])?.id).toBe(trail[1]);
    expect(nextRelatedTerm(lang, ['missing'])).toBeUndefined();
    expect(nextRelatedTerm(lang, [])).toBeUndefined();
  }
});
