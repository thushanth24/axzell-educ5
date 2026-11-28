import { StyleSheet, View } from 'react-native';

export function MintWaves({ edge = 'top', tall = false }: { edge?: 'top' | 'bottom'; tall?: boolean }) {
  const bottom = edge === 'bottom';
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.strip, bottom ? styles.bottom : styles.top, tall && styles.tall]}>
      <View style={[styles.wave, styles.pale, bottom ? styles.paleBottom : styles.paleTop]} />
      <View style={[styles.wave, styles.mint, bottom ? styles.mintBottom : styles.mintTop]} />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { position: 'absolute', left: 0, right: 0, height: 79, overflow: 'hidden' },
  top: { top: 0 },
  bottom: { bottom: 0 },
  tall: { height: 144 },
  wave: { position: 'absolute', width: '117%', height: 210, borderRadius: 1200 },
  pale: { backgroundColor: '#e7f3eb' },
  mint: { backgroundColor: '#d5ebde' },
  paleTop: { top: -166, left: '-43%', transform: [{ rotate: '-12deg' }] },
  mintTop: { top: -166, right: '-43%', transform: [{ rotate: '13deg' }] },
  paleBottom: { bottom: -137, left: '-46%', transform: [{ rotate: '12deg' }] },
  mintBottom: { bottom: -137, right: '-36%', transform: [{ rotate: '-18deg' }] },
});
