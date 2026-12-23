import { Image, StyleSheet, View } from 'react-native';

import { useThemedStyles } from '../ui/theme';

const illustration = require('../../docs/assets/kii-dawn.jpg');

type DawnProps = { expanded?: boolean; diameter?: number };

export default function Dawn({ expanded = false, diameter }: DawnProps) {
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
      centered: { alignSelf: 'center' },
      // Keep the rising sun inside the round window of the 5:2 illustration.
      crop: { position: 'absolute', width: '250%', left: '-110%' },
    }),
  );
  const circle = diameter ? { width: diameter, aspectRatio: 1, borderRadius: diameter / 2 } : null;
  return (
    <View style={[styles.frame, circle, circle && styles.centered]}>
      <Image
        source={illustration}
        accessible={false}
        resizeMode="cover"
        style={[styles.image, circle && styles.crop]}
      />
    </View>
  );
}
