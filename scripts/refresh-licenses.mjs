import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';

const target = 'src/content/oss-licenses.ts';
const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const catalog = new Map();
for (const [path, metadata] of Object.entries(packages)) {
  if (!path || metadata.dev) continue;
  const name = metadata.name ?? path.split('node_modules/').at(-1);
  const { version, license } = metadata;
  assert(name && version && license, 'Missing attribution for ' + name);
  catalog.set(name + '@' + version, { name, version, license });
}
const items = [...catalog.keys()].sort().map((key) => catalog.get(key));
const notices = ['zen-kaku-gothic-new', 'zen-old-mincho'].map((family) =>
  readFileSync('node_modules/@expo-google-fonts/' + family + '/LICENSE_FONT', 'utf8')
    .trim()
    .split('\n'),
);
const terms = notices[0].slice(1).join('\n');
assert.equal(terms, notices[1].slice(1).join('\n'));
const fonts = [notices[0][0], notices[1][0], terms].join('\n');
const code = await format(
  'export const FONT_LICENSE = ' +
    JSON.stringify(fonts) +
    ';\n\n' +
    'export const OSS_LICENSES = ' +
    JSON.stringify(items) +
    ';\n',
  { ...(await resolveConfig(target)), filepath: target },
);
if (process.argv.includes('--check')) {
  if (code !== readFileSync(target, 'utf8')) {
    console.error('The license list has changed. Run npm run licenses.');
    process.exitCode = 1;
  }
} else {
  writeFileSync(target, code);
}
console.log(items.length, 'packages and versions');
