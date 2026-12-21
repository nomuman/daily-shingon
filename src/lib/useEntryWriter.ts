import { useNavigation } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { activeAccount, requireActive } from '../storage/account';
import { useBackOrHome } from './useBackOrHome';

type Write = () => Promise<void>;

export function useEntryWriter() {
  const [account] = useState(activeAccount);
  const [saving, setSaving] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const busy = useRef(false);
  const { t } = useTranslation('common');
  const navigation = useNavigation();
  const back = useBackOrHome();

  const run = async (operation: 'save' | 'delete', write: Write) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setWriteError(null);
    try {
      requireActive(account);
      await write();
      requireActive(account);
      if (operation === 'save' && navigation.isFocused()) back();
    } catch {
      if (account === activeAccount()) {
        setWriteError(t(operation === 'save' ? 'errors.saveFail' : 'errors.updateFail'));
      }
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return {
    account,
    saving,
    writeError,
    save: (write: Write) => run('save', write),
    remove: (write: Write) => run('delete', write),
  };
}
