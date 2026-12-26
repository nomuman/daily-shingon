import { useFonts } from 'expo-font';
import { boldFace, regularFace, resolveAppFonts } from './theme';

export function useAppFonts() {
  const regular = useFonts({
    [regularFace]: require('../../assets/fonts/LINESeedJP-Regular.ttf'),
  });
  const bold = useFonts({
    [boldFace]: require('../../assets/fonts/LINESeedJP-Bold.ttf'),
  });
  return resolveAppFonts(regular, bold);
}
