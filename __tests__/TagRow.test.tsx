import { Text } from 'react-native';
import { act } from 'react-test-renderer';
import TagRow from '../src/components/TagRow';
import { renderWithProviders, unmountWithAct } from '../test-utils';

describe('TagRow', () => {
  it('shows just the count when tags are empty', async () => {
    const tree = await renderWithProviders(
      <TagRow count="2件" tags={[]} activeTag={null} onSelect={() => {}} />,
    );
    expect(tree.root.findByType(Text).props.children).toBe('2件');
    expect(tree.root.findAll((node) => typeof node.props.onPress === 'function')).toHaveLength(0);
    await unmountWithAct(tree);
  });

  it('renders unique tags and the all label', async () => {
    const tree = await renderWithProviders(
      <TagRow count="2件" tags={['b', 'a', 'b']} activeTag={null} onSelect={() => {}} />,
    );
    const toggle = tree.root.find(
      (node) => node.props['aria-expanded'] === false && typeof node.props.onPress === 'function',
    );
    expect(toggle.props['aria-expanded']).toBe(false);
    await act(async () => toggle.props.onPress());
    expect(toggle.props['aria-expanded']).toBe(true);
    const texts = tree.root.findAllByType(Text).map((node) => node.props.children);
    const flat = texts.flat().filter(Boolean);
    expect(flat).toContain('すべて');
    expect(flat).toContain('a');
    expect(flat).toContain('b');
    expect(flat.filter((t) => t === 'b')).toHaveLength(1);
    await unmountWithAct(tree);
  });
});
