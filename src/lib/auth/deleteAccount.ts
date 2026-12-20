import { activeAccount, requireActive } from '../../storage/account';
import { serializeSync } from '../../sync/syncNow';
import { clearLocalProgress } from '../reset';
import { supabase } from '../supabase';

const envSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '') ?? '';

export function deleteAccount(account = activeAccount()) {
  return serializeSync(account, async () => {
    if (!account.userId || !supabase) throw new Error('Sign in before deleting an account');
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    requireActive(account);
    if (error || session?.user.id !== account.userId) throw new Error('Please sign in again');

    const response = await fetch(`${envSupabaseUrl}/functions/v1/delete-user`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
    });
    if (!response.ok || (await response.json()).success !== true) {
      throw new Error('Account deletion failed');
    }

    await clearLocalProgress(account);
    if (account === activeAccount()) {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      if (signOutError) throw signOutError;
    }
  });
}
