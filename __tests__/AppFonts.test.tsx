import { useFonts } from 'expo-font';
import { Text } from 'react-native';
import { useAppFonts } from '../src/ui/useAppFonts';
import { resolveAppFonts } from '../src/ui/theme';
import { renderWithProviders, unmountWithAct } from '../test-utils';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));

function Title() {
  const fonts = useAppFonts();
  if (!fonts || fonts === 'retry') return null;
  return (
    <>
      <Text style={fonts.displayBold}>まいにち真言</Text>
      <Text style={fonts.body}>朝の一歩</Text>
    </>
  );
}

test('見出しと本文に同梱のLINE Seed JPを使う', async () => {
  jest.mocked(useFonts).mockReturnValue([true, null]);
  const tree = await renderWithProviders(<Title />);
  try {
    const labels = tree.root.findAllByType(Text);
    expect(labels.map((label) => label.props.style.fontFamily)).toEqual([
      'LINESeedJP-Bold',
      'LINESeedJP-Regular',
    ]);
  } finally {
    await unmountWithAct(tree);
  }
});

test('片方に失敗してもLINE Seed JPだけを使い、両方に失敗したら再試行できる', () => {
  const error = new Error('font unavailable');
  expect(resolveAppFonts([false, null], [false, null])).toBeNull();
  expect(resolveAppFonts([false, null], [true, null])).toMatchObject({
    body: { fontFamily: 'LINESeedJP-Bold' },
  });
  expect(resolveAppFonts([true, null], [false, null])).toMatchObject({
    displayBold: { fontFamily: 'LINESeedJP-Regular' },
  });
  expect(resolveAppFonts([false, error], [false, error])).toBe('retry');
  expect(resolveAppFonts([true, null], [false, error])).toMatchObject({
    displayBold: { fontFamily: 'LINESeedJP-Regular' },
  });
  expect(resolveAppFonts([false, error], [true, null])).toMatchObject({
    body: { fontFamily: 'LINESeedJP-Bold' },
  });
});
