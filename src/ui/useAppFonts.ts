import { useFonts } from 'expo-font';
import { ZenOldMincho_400Regular } from '@expo-google-fonts/zen-old-mincho/400Regular';
import { ZenOldMincho_700Bold } from '@expo-google-fonts/zen-old-mincho/700Bold';
import { ZenKakuGothicNew_400Regular } from '@expo-google-fonts/zen-kaku-gothic-new/400Regular';
import { ZenKakuGothicNew_500Medium } from '@expo-google-fonts/zen-kaku-gothic-new/500Medium';
import { ZenKakuGothicNew_700Bold } from '@expo-google-fonts/zen-kaku-gothic-new/700Bold';
import { systemFont, type AppFonts } from './theme';

const fonts: AppFonts = {
  display: { fontFamily: 'ZenOldMincho_400Regular' },
  displayBold: { fontFamily: 'ZenOldMincho_700Bold' },
  body: { fontFamily: 'ZenKakuGothicNew_400Regular' },
  bodyMedium: { fontFamily: 'ZenKakuGothicNew_500Medium' },
  bodyBold: { fontFamily: 'ZenKakuGothicNew_700Bold' },
};

export function useAppFonts(): AppFonts | null {
  const [ready, error] = useFonts({
    ZenOldMincho_400Regular,
    ZenOldMincho_700Bold,
    ZenKakuGothicNew_400Regular,
    ZenKakuGothicNew_500Medium,
    ZenKakuGothicNew_700Bold,
  });
  if (error) return systemFont;
  return ready ? fonts : null;
}
