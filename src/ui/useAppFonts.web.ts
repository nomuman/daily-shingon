import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';
import regularSource from '../../docs/assets/LINESeedJP-Regular.woff2';
import boldSource from '../../docs/assets/LINESeedJP-Bold.woff2';
import { boldFace, regularFace, resolveAppFonts } from './theme';

// A stylesheet can be present before the browser has actually decoded the font.
// Add each face only after loading so a failed request cannot select a device font.
function useFace(family: string, source: number | string): [boolean, Error | null] {
  const [status, setStatus] = useState<[boolean, Error | null]>([false, null]);

  useEffect(() => {
    let active = true;
    const url = Asset.fromModule(source).uri;
    const face = new FontFace(family, 'url(' + JSON.stringify(url) + ')');
    const timeout = setTimeout(() => {
      active = false;
      setStatus([false, new Error('Font request timed out')]);
    }, 12000);
    face.load().then(
      () => {
        if (!active) return;
        clearTimeout(timeout);
        document.fonts.add(face);
        setStatus([true, null]);
      },
      (error) => {
        if (!active) return;
        clearTimeout(timeout);
        setStatus([false, error]);
      },
    );
    return () => {
      active = false;
      clearTimeout(timeout);
      document.fonts.delete(face);
    };
  }, [family, source]);
  return status;
}

export function useAppFonts() {
  const regular = useFace(regularFace, regularSource);
  const bold = useFace(boldFace, boldSource);
  return resolveAppFonts(regular, bold);
}
