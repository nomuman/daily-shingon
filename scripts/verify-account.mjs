import assert from 'node:assert/strict';
import { test } from 'node:test';

import { handleDelete } from '../supabase/functions/delete-user/handler.ts';

function request(method, authorization) {
  return new Request('https://example.invalid/functions/v1/delete-user', {
    method,
    headers: authorization ? { Authorization: authorization } : {},
    body: method === 'POST' ? JSON.stringify({ user_id: 'someone-else' }) : undefined,
  });
}

test('web preflight permits POST with the session header and changes no data', async () => {
  const res = await handleDelete(request('OPTIONS'), {});
  assert.equal(res.status, 204);
  assert.match(res.headers.get('Access-Control-Allow-Headers'), /authorization/i);
  assert.match(res.headers.get('Access-Control-Allow-Methods'), /POST/);
  assert.equal((await handleDelete(request('GET'), {})).status, 405);
});

test('requires a validated bearer session, including on failure responses', async () => {
  for (const header of [undefined, 'Basic value', 'Bearer']) {
    assert.equal((await handleDelete(request('POST', header), {})).status, 401);
  }
  const result = await handleDelete(request('POST', 'Bearer sample'), {
    getUser: async () => ({ data: { user: null }, error: new Error('expired') }),
  });
  assert.equal(result.status, 401);
  assert.equal(result.headers.get('Access-Control-Allow-Origin'), '*');
});

test('only deletes the caller and reports failure without revealing backend details', async () => {
  const deleted = [];
  const auth = {
    getUser: async (jwt) => {
      assert.equal(jwt, 'sample');
      return { data: { user: { id: 'signed-in' } }, error: null };
    },
    admin: {
      deleteUser: async (id) => {
        deleted.push(id);
        return { error: deleted.length === 1 ? new Error('private detail') : null };
      },
    },
  };
  const failed = await handleDelete(request('POST', 'Bearer sample'), auth);
  assert.equal(failed.status, 500);
  assert.doesNotMatch(await failed.text(), /private detail/);
  const ok = await handleDelete(request('POST', 'Bearer sample'), auth);
  assert.deepEqual(await ok.json(), { success: true });
  assert.deepEqual(deleted, ['signed-in', 'signed-in']);
});
