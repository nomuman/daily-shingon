import { useWindowDimensions } from 'react-native';

const BREAKPOINT_MD = 768;
const BREAKPOINT_LG = 1024;
const BREAKPOINT_XL = 1280;

const resolveMaxWidth = (width: number) => {
  if (width >= BREAKPOINT_XL) return 1040;
  if (width >= BREAKPOINT_LG) return 920;
  if (width >= BREAKPOINT_MD) return 820;
  return undefined;
};

export const responsiveBreakpoints = {
  md: BREAKPOINT_MD,
  lg: BREAKPOINT_LG,
  xl: BREAKPOINT_XL,
};

export function useResponsiveLayout() {
  const { width } = useWindowDimensions();
  const maxWidth = resolveMaxWidth(width);

  return {
    width,
    maxWidth,
    isWide: width >= BREAKPOINT_LG,
    contentStyle: {
      width: '100%' as const,
      maxWidth,
      alignSelf: 'center' as const,
    },
  };
}
