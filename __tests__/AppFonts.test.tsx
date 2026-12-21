import { useFonts } from 'expo-font';
import { Text } from 'react-native';
import { useAppFonts } from '../src/ui/useAppFonts';
import { systemFont } from '../src/ui/theme';
import { renderWithProviders, unmountWithAct } from '../test-utils';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));

function Title() {
  const fonts = useAppFonts();
  return fonts ? <Text style={fonts.displayBold}>まいにち真言</Text> : null;
}

test('書体を読み込めないときも端末の書体で表示できる', async () => {
  jest.mocked(useFonts).mockReturnValue([false, new Error('font unavailable')]);
  const tree = await renderWithProviders(<Title />);
  try {
    expect(tree.root.findByType(Text).props.style).toEqual(systemFont.displayBold);
  } finally {
    await unmountWithAct(tree);
  }
});

test('読み込み後は見出しに明朝体を使う', async () => {
  jest.mocked(useFonts).mockReturnValue([true, null]);
  const tree = await renderWithProviders(<Title />);
  try {
    expect(tree.root.findByType(Text).props.style.fontFamily).toBe('ZenOldMincho_700Bold');
  } finally {
    await unmountWithAct(tree);
  }
});
