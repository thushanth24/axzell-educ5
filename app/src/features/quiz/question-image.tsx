import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Icon, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius, size, space } from '@/constants/theme';
import type { Question } from '@/types/education';

export function QuestionImage({ question }: { question: Question }) {
  if (!question.imageUrl) return null;
  return <ZoomableImage key={question.imageUrl} url={question.imageUrl} alt={question.imageAlt ?? ta.optionalImage} />;
}

function ZoomableImage({ url, alt }: { url: string; alt: string }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  return <>
    {failed ? <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite">{ta.imageError}</AppText> :
      <Pressable accessibilityRole="button" accessibilityLabel={`${alt} · ${ta.viewImage}`}
        onPress={() => setOpen(true)} style={styles.container}>
        <Image resizeMode="contain" accessible={false} source={{ uri: url }} style={styles.preview} onError={() => setFailed(true)} />
        <View style={[ui.row, styles.action]}><Icon name="expand-outline" size={16} />
          <AppText variant="small" color={colors.primaryDark}>{ta.viewImage}</AppText></View>
      </Pressable>}
    {open && <Overlay title={alt} close={() => setOpen(false)} wide>
      <Image resizeMode="contain" accessibilityLabel={alt} source={{ uri: url }} style={styles.full}
        onError={() => { setOpen(false); setFailed(true); }} />
    </Overlay>}
  </>;
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.input, borderRadius: radius.control, padding: space.sm, gap: space.xs },
  preview: { width: '100%', height: 150 },
  full: { width: '100%', aspectRatio: 1, maxHeight: 530, backgroundColor: colors.page },
  action: { minHeight: size.touch, padding: space.xs, justifyContent: 'center' },
});
