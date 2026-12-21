function normalize(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) - 0x60));
}

export function learningSearch(query: string) {
  const terms = normalize(query).trim().split(/\s+/);
  return (...fields: string[]) => {
    const text = normalize(fields.join(' '));
    return terms.every((term) => text.includes(term));
  };
}
