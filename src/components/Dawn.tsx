import { Image, StyleSheet, View } from 'react-native';

import { useThemedStyles } from '../ui/theme';

const illustration = require('../../docs/assets/kii-dawn.jpg');

export default function Dawn({ expanded = false }: { expanded?: boolean }) {
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      frame: {
        width: '100%',
        aspectRatio: expanded ? 1.57 : 2.5,
        borderRadius: theme.radius.lg,
        overflow: 'hidden',
        backgroundColor: theme.colors.surfaceMuted,
      },
      image: { width: '100%', height: '100%' },
    }),
  );
  return (
    <View style={styles.frame}>
      <Image source={illustration} accessible={false} resizeMode="cover" style={styles.image} />
    </View>
  );
}
