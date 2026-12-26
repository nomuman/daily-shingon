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
    let face: FontFace | undefined;
    const timeout = setTimeout(() => {
      active = false;
      setStatus([false, new Error('Font request timed out')]);
    }, 12000);
    Promise.resolve()
      .then(() => {
        const url = Asset.fromModule(source).uri;
        face = new FontFace(family, 'url(' + JSON.stringify(url) + ')');
        return face.load();
      })
      .then(
        (loadedFace) => {
          if (!active) return;
          clearTimeout(timeout);
          document.fonts.add(loadedFace);
          setStatus([true, null]);
        },
        (error) => {
          if (!active) return;
          clearTimeout(timeout);
          setStatus([false, error instanceof Error ? error : new Error(String(error))]);
        },
      );
    return () => {
      active = false;
      clearTimeout(timeout);
      if (face) document.fonts.delete(face);
    };
  }, [family, source]);
  return status;
}

export function useAppFonts() {
  const regular = useFace(regularFace, regularSource);
  const bold = useFace(boldFace, boldSource);
  return resolveAppFonts(regular, bold);
}
