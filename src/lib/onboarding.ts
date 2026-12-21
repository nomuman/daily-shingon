import { getString, setString } from './storage';

export const KEY_ONBOARDING_COMPLETED = 'app:onboardingCompleted';

export async function hasCompletedOnboarding(): Promise<boolean> {
  return (await getString(KEY_ONBOARDING_COMPLETED)) === '1';
}

export async function completeOnboarding(): Promise<void> {
  await setString(KEY_ONBOARDING_COMPLETED, '1');
}
