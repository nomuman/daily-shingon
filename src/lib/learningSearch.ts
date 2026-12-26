function normalize(value: string) {
  return value
    .normalize('NFKD')
    .toLowerCase()
    // Fold Latin diacritics in romanizations, keeping kana voicing marks intact.
    .replace(/([a-z])[\u0300-\u036f]+/g, '$1')
    .normalize('NFC')
    .replace(/[ァ-ヶ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) - 0x60));
}

export function learningSearch(query: string) {
  const terms = normalize(query).trim().split(/\s+/);
  return (...fields: string[]) => {
    const text = normalize(fields.join(' '));
    return terms.every((term) => text.includes(term));
  };
}
