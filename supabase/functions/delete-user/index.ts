import { createClient } from 'npm:@supabase/supabase-js@2.120.1';
import { handleDelete } from './handler.ts';

const client = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

Deno.serve((request) => handleDelete(request, client.auth));
