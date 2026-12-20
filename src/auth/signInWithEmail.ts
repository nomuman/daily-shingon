import * as LinkingExpo from 'expo-linking';
import { Platform } from 'react-native';

import { supabase } from '../lib/supabase';

function callbackUrl() {
  const base = (process.env.EXPO_BASE_URL ?? '').replace(/^\/+|\/+$/g, '');
  const path =
    Platform.OS === 'web' ? (base ? `/${base}/auth/callback` : '/auth/callback') : 'auth/callback';
  return LinkingExpo.createURL(path);
}

export async function signInWithEmailPassword(email: string, password: string) {
  if (!supabase) throw new Error('Sync is unavailable');
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
}

export async function signUpWithEmailPassword(email: string, password: string) {
  if (!supabase) throw new Error('Sync is unavailable');
  const redirectTo = callbackUrl();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectTo,
    },
  });

  if (error) throw error;
}

const exchanges = new Map<string, Promise<boolean>>();

export async function handleAuthCallbackUrl(url: string) {
  if (!supabase || url.split(/[?#]/, 1)[0] !== callbackUrl()) return false;
  const params = new URL(url).searchParams;
  const codes = params.getAll('code');
  if (params.has('error') || codes.length !== 1 || !codes[0]) return false;

  const code = codes[0];
  const pending = exchanges.get(code);
  if (pending) return pending;
  const result = supabase.auth
    .exchangeCodeForSession(code)
    .then(({ error }) => !error)
    .finally(() => exchanges.delete(code));
  exchanges.set(code, result);
  return result;
}
