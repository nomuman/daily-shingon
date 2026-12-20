import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const pages = [
  'index.html',
  'en/index.html',
  'privacy/index.html',
  'privacy/en/index.html',
  'contact/index.html',
  'contact/en/index.html',
  'assets/favicon.png',
  'assets/kii-dawn.jpg',
  'assets/ogp.png',
  'assets/site.css',
  'assets/theme.js',
];

mkdirSync('page-dist');
for (const file of pages) {
  const destination = join('page-dist', file);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(join('docs', file), destination);
}
writeFileSync('page-dist/.nojekyll', '');
