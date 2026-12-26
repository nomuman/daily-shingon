import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const titles: Record<string, string> = {
  explore: 'explore.title',
  onboarding: 'onboarding.kicker',
  morning: 'morning.title',
  night: 'night.title',
  learn: 'nav.learn',
  'learn/cards': 'learnCards.title',
  'learn/glossary': 'glossary.title',
  history: 'history.title',
  day: 'history.title',
  settings: 'nav.settings',
  updates: 'updates.title',
  licenses: 'licenses.title',
  '+not-found': 'notFound.title',
};

export default function WebPageTitle() {
  const pathname = usePathname();
  const { t, i18n } = useTranslation('common');
  const language = i18n.resolvedLanguage ?? i18n.language;

  useEffect(() => {
    const [area, section] = pathname.split('/').filter(Boolean);
    const page = area === 'learn' && section ? 'learn/' + section : area;
    const key = Object.prototype.hasOwnProperty.call(titles, page) ? titles[page] : null;

    document.documentElement.lang = language;
    document.title = key ? `${t(key)} · ${t('app.name')}` : t('app.name');
  }, [language, pathname, t]);

  return null;
}
