import { Platform } from 'react-native';
import { handleAuthCallbackUrl, signUpWithEmailPassword } from '../src/auth/signInWithEmail';
import { supabase } from '../src/lib/supabase';

jest.mock('expo-linking', () => ({
  createURL: (path: string) =>
    path.startsWith('/') ? 'https://example.invalid' + path : 'dailyshingon://' + path,
}));
jest.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: { signUp: jest.fn(), exchangeCodeForSession: jest.fn(), setSession: jest.fn() },
  },
}));

const exchange = supabase!.auth.exchangeCodeForSession as jest.Mock;
const originalOS = Platform.OS;
const originalBase = process.env.EXPO_BASE_URL;
beforeEach(() => {
  jest.clearAllMocks();
  exchange.mockResolvedValue({ error: null });
  (supabase!.auth.signUp as jest.Mock).mockResolvedValue({ error: null });
});
afterEach(() => {
  Platform.OS = originalOS;
  if (originalBase === undefined) delete process.env.EXPO_BASE_URL;
  else process.env.EXPO_BASE_URL = originalBase;
});

it('uses the website deployment path when creating and accepting email links', async () => {
  Platform.OS = 'web';
  process.env.EXPO_BASE_URL = '/daily-shingon/app';
  await signUpWithEmailPassword('test@example.invalid', 'sample');
  const callback = 'https://example.invalid/daily-shingon/app/auth/callback';
  expect(supabase!.auth.signUp).toHaveBeenCalledWith(
    expect.objectContaining({
      options: { emailRedirectTo: callback },
    }),
  );
  expect(await handleAuthCallbackUrl(callback + '?code=sample')).toBe(true);
  expect(exchange).toHaveBeenCalledWith('sample');
  expect(
    await handleAuthCallbackUrl(
      'https://other.invalid/daily-shingon/app/auth/callback?code=sample',
    ),
  ).toBe(false);
  expect(await handleAuthCallbackUrl('https://example.invalid/auth/callback?code=sample')).toBe(
    false,
  );
  expect(exchange).toHaveBeenCalledTimes(1);
});

it('accepts one PKCE code on the app callback and ignores unrelated paths and unrequested sessions', async () => {
  Platform.OS = 'ios';
  const callback = 'dailyshingon://auth/callback';
  for (const value of [
    'invalid',
    'dailyshingon://night?code=sample',
    callback + '?code=first&code=second',
    callback + '#access_token=sample&refresh_token=sample',
    callback + '?code=',
  ]) {
    expect(await handleAuthCallbackUrl(value)).toBe(false);
  }
  expect(exchange).not.toHaveBeenCalled();
  expect(supabase!.auth.setSession).not.toHaveBeenCalled();
  const link = callback + '?code=sample';
  expect(await Promise.all([handleAuthCallbackUrl(link), handleAuthCallbackUrl(link)])).toEqual([
    true,
    true,
  ]);
  expect(exchange).toHaveBeenCalledTimes(1);
});
