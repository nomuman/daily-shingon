import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const owner = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';
const tables = ['profiles', 'devices', 'user_settings', 'entries', 'bookmarks', 'progress'];

async function database(t) {
  const db = new PGlite({ extensions: { pgcrypto } });
  t.after(() => db.close());
  await db.exec(`
    create role authenticated;
    create role anon;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;
  `);
  const directory = 'supabase/migrations';
  for (const file of readdirSync(directory)
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    await db.exec(readFileSync(directory + '/' + file, 'utf8'));
  }
  await db.exec(
    'grant select, insert, update, delete on all tables in schema public to authenticated, anon',
  );
  for (const id of [owner, other]) {
    await db.query('insert into auth.users values ($1)', [id]);
    await db.query('insert into profiles (user_id) values ($1)', [id]);
    await db.query("insert into devices (user_id, platform) values ($1, 'web')", [id]);
    await db.query('insert into user_settings (user_id) values ($1)', [id]);
    await db.query(
      "insert into entries (user_id, entry_date, slot, client_updated_at) values ($1, '2026-01-01', 'night', now())",
      [id],
    );
    for (const table of ['bookmarks', 'progress']) {
      await db.query(`insert into ${table} (user_id, card_id) values ($1, 'sample')`, [id]);
    }
  }
  return db;
}

test('guest access, account separation and deletion across all six tables', async (t) => {
  const db = await database(t);
  await db.exec('set role anon');
  for (const table of tables) {
    assert.deepEqual((await db.query(`select * from ${table}`)).rows, [], table);
  }
  await db.exec('reset role; set role authenticated');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [owner]);
  for (const table of tables) {
    assert.deepEqual(
      (await db.query(`select user_id from ${table}`)).rows,
      [{ user_id: owner }],
      table,
    );
    assert.equal(
      (await db.query(`delete from ${table} where user_id = $1`, [other])).affectedRows,
      0,
      table,
    );
    assert.equal(
      (await db.query(`update ${table} set user_id = $1 where user_id = $1`, [other])).affectedRows,
      0,
      table,
    );
  }
  await assert.rejects(
    db.query(
      "insert into entries (user_id, entry_date, slot, client_updated_at) values ($1, '2026-01-02', 'night', now())",
      [other],
    ),
    { code: '42501' },
  );
  await assert.rejects(db.query('update entries set user_id = $1', [other]), { code: '42501' });
  const result = await db.query(
    "update entries set note_ciphertext = $1, server_updated_at = '1970-01-01' returning user_id, server_updated_at > '1970-01-01' as stamped",
    ['sample'],
  );
  assert.deepEqual(result.rows, [{ user_id: owner, stamped: true }]);
  await db.exec('reset role');
  await db.query('delete from auth.users where id = $1', [owner]);
  for (const table of tables) {
    assert.deepEqual(
      (await db.query(`select user_id from ${table}`)).rows,
      [{ user_id: other }],
      table,
    );
  }
});
