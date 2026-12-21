import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';
import { act } from 'react-test-renderer';
import ReminderTime from '../src/components/ReminderTime';
import { renderWithProviders, unmountWithAct } from '../test-utils';

jest.mock('@react-native-community/datetimepicker', () => 'Picker');
jest.mock('../src/lib/notificationClient', () => null);

async function form() {
  const save = jest.fn();
  const tree = await renderWithProviders(
    <ReminderTime label="朝の通知" time="07:30" onConfirm={save} disabled={false} />,
  );
  const press = async (label: string) => {
    const [button] = tree.root.findAll(
      (node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function',
    );
    expect(button).toBeDefined();
    await act(async () => button.props.onPress());
  };
  const picker = () => tree.root.findByType(DateTimePicker);
  const move = async () =>
    act(async () => picker().props.onValueChange({}, new Date(2026, 4, 3, 6, 5)));
  return { tree, save, press, picker, move };
}

test('iOSの時刻変更は取り消せて、完了した値だけを保存する', async () => {
  const { tree, save, press, picker, move } = await form();
  try {
    await press('朝の通知');
    await move();
    expect(save).not.toHaveBeenCalled();
    await press('キャンセル');
    expect(tree.root.findAllByType(DateTimePicker)).toHaveLength(0);
    await press('朝の通知');
    expect(picker().props.value.getHours()).toBe(7);
    expect(picker().props.value.getMinutes()).toBe(30);
    await move();
    await press('完了');
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('06:05');
    expect(tree.root.findAllByType(DateTimePicker)).toHaveLength(0);
  } finally {
    await unmountWithAct(tree);
  }
});

test('Androidの時刻ダイアログを閉じても設定は変わらない', async () => {
  const previous = Platform.OS;
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  const { tree, save, press, picker, move } = await form();
  try {
    await press('朝の通知');
    await act(async () => picker().props.onDismiss());
    expect(save).not.toHaveBeenCalled();
    await press('朝の通知');
    await move();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('06:05');
  } finally {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: previous });
    await unmountWithAct(tree);
  }
});
