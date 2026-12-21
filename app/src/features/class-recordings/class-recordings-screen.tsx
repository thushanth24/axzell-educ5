import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Icon, IconTile, ui } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import { studentClient } from '@/features/auth/student-auth-client';
import { VideoModal } from '@/features/video/video-explanation';
import type { GradeLevel } from '@/types/education';
import {
  classRecordingsSelect, formatRecordingDate, type ClassRecording, type RecordingClass,
} from '../../../../shared/class-recordings';

type RecordingState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; classes: RecordingClass[] };
type RecordingSelection = { recording: ClassRecording; className: string };

function newestRecording(classes: RecordingClass[]) {
  let newest: RecordingSelection | undefined;
  for (const { name, class_recordings: [recording] } of classes) {
    if (recording && (!newest || recording.recorded_on > newest.recording.recorded_on)) {
      newest = { recording, className: name };
    }
  }
  return newest;
}

function recordingDate(recording: ClassRecording) {
  return formatRecordingDate(recording.recorded_on, 'ta-LK');
}

function useRecordings(grade: GradeLevel, preview = false) {
  const [state, setState] = useState<RecordingState>({ status: 'loading' });
  const [selected, setSelected] = useState<RecordingSelection | null>(null);
  const reload = useRef<(() => Promise<void>) | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    async function load() {
      try {
        const query = studentClient().from('scholarship_classes')
          .select(classRecordingsSelect)
          .eq('grade', grade)
          .order('name')
          .order('recorded_on', { referencedTable: 'class_recordings', ascending: false })
          .order('created_at', { referencedTable: 'class_recordings', ascending: false });
        const { data, error } = await (preview ? query.limit(1, { referencedTable: 'class_recordings' }) : query);
        if (error) throw error;
        if (active) setState({ status: 'ready', classes: data });
      } catch {
        if (active) setState({ status: 'error' });
      }
    }

    reload.current = load;
    void load();
    return () => {
      active = false;
      reload.current = null;
      setSelected(null);
    };
  }, [grade, preview]));

  function retry() {
    setState({ status: 'loading' });
    void reload.current?.();
  }

  const classes = state.status === 'ready' ? state.classes : [];
  const player = selected && <VideoModal key={selected.recording.id} id={selected.recording.youtube_video_id}
    title={selected.recording.title} subtitle={`${selected.className} · ${recordingDate(selected.recording)}`}
    close={() => setSelected(null)} />;
  return { state, classes, retry, setSelected, player };
}

// Use the supplied title only to choose a local motif. Never infer a catalog field.
function Cover({ item, featured = false, tile = false, style }: {
  item: RecordingSelection; featured?: boolean; tile?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const title = item.className + ' ' + item.recording.title;
  const math = /கணித|math/i.test(title);
  const nature = /சுற்றாட|environment/i.test(title);
  const language = /தமிழ்|tamil/i.test(title);
  const color = nature ? colors.mint : language ? colors.cream : colors.sky;
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[styles.cover, tile && styles.tile, { backgroundColor: color }, style]}>
    <View style={styles.orbit} />
    {math ? <Image source={require('../../../assets/images/mathematics-art.webp')} accessible={false}
      resizeMode="contain" style={[styles.math, featured && styles.featureMath]} />
      : language ? <AppText variant={featured || tile ? 'hero' : 'label'} color={colors.yellowText}>{ta.tamilCover}</AppText>
      : <Icon name={nature ? 'leaf-outline' : 'paper-plane-outline'}
      color={nature ? colors.green : colors.blue} size={featured ? 52 : tile ? 52 : 30} />}
    {!featured && <View style={styles.play}>
      <Icon name="play" size={13} color={colors.white} />
    </View>}
  </View>;
}

function FeaturedRecording({ item, select }: { item: RecordingSelection; select: (value: RecordingSelection) => void }) {
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  const { fontScale, short } = useResponsiveLayout();
  const wide = width >= 560 * Math.max(1, fontScale);
  const showArtwork = wide || (!short && width >= 320 * Math.max(1, fontScale));
  const { recording, className } = item;
  const action = (
    <View style={[styles.featureAction, wide && styles.wideFeatureAction]}>
      <Icon name="play-circle" size={22} color={colors.primaryDark} />
      <AppText variant="label" color={colors.primaryDark} style={styles.actionLabel}>{ta.watch}</AppText>
    </View>
  );

  return <Pressable accessibilityRole="button"
    accessibilityLabel={`${ta.latestRecording} · ${ta.watch} · ${recording.title} · ${className} · ${recordingDate(recording)}`}
    onLayout={event => setWidth(event.nativeEvent.layout.width)}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    onPress={() => select(item)} style={({ pressed }) => [
      styles.featured, short && styles.shortFeatured, focused && styles.focused, pressed && styles.pressed,
    ]}>
    <View style={styles.featureBody}>
      <View style={styles.featureCopy}>
        <View style={styles.featureEyebrow}>
          <Icon name="videocam-outline" size={18} color={colors.gold} />
          <AppText variant="label" color={colors.gold} style={ui.grow}>{ta.latestRecording}</AppText>
        </View>
        <AppText variant={wide ? 'title' : 'heading'} color={colors.white}>{recording.title}</AppText>
        <AppText variant="small" color={colors.onForest}>{className} · {recordingDate(recording)}</AppText>
        {wide && action}
      </View>
      {showArtwork && <Cover item={item} featured style={wide ? styles.wideFeatureArt : styles.featureArt} />}
    </View>
    {!wide && action}
  </Pressable>;
}

function RecordingLink({ item, tile = false, library = false, select }: {
  item: RecordingSelection; tile?: boolean; library?: boolean; select: (value: RecordingSelection) => void;
}) {
  const { recording, className } = item;
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button"
    accessibilityLabel={`${ta.watch} · ${recording.title} · ${className} · ${recordingDate(recording)}`}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    onPress={() => select(item)} style={({ pressed }) => [
      styles.link, !tile && styles.row, library && styles.libraryLink, library && focused && styles.focused, pressed && styles.pressed,
    ]}>
    <Cover item={item} tile={tile} />
    <View style={[ui.row, !tile && ui.grow]}>
      <View style={[ui.grow, library && styles.recordingCopy]}>
        <AppText variant="label" color={colors.textStrong}>{recording.title}</AppText>
        {library ? <View style={styles.recordingDate}>
          <Icon name="calendar-outline" size={14} color={colors.muted} />
          <AppText variant="small" color={colors.muted} style={ui.grow}>{recordingDate(recording)}</AppText>
        </View> : <AppText variant="small" color={colors.muted}>{recordingDate(recording)}</AppText>}
      </View>
      <Icon name="chevron-forward" size={17} color={colors.muted} />
    </View>
  </Pressable>;
}

function Collection({ items, select, library = false }: {
  items: RecordingSelection[]; select: (value: RecordingSelection) => void; library?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useResponsiveLayout();
  const maxColumns = library ? Math.min(3, items.length) : 3;
  const columns = Math.max(1, Math.min(maxColumns, Math.floor(width / (268 * Math.max(1, fontScale)))));
  return <View style={styles.collection} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    {items.map(item => <View key={item.recording.id} style={{ width: columns === 1 ? '100%' : (width - space.lg * (columns - 1)) / columns }}>
      <RecordingLink item={item} select={select} tile={columns > 1} library={library} />
    </View>)}
  </View>;
}

export function RecordingShelf({ grade, browse }: { grade: GradeLevel; browse: () => void }) {
  const { classes, setSelected, player } = useRecordings(grade, true);
  const latest = newestRecording(classes);
  if (!latest) return null;

  return <View style={ui.stackSmall}>
    <View style={ui.wrap}>
      <AppText accessibilityRole="header" variant="heading" style={{ flexGrow: 1, flexShrink: 1 }}>{ta.latestRecording}</AppText>
      <Button label={ta.browse} accessibilityLabel={ta.allRecordings} style={{ paddingHorizontal: space.xs, maxWidth: '100%' }} variant="plain" onPress={browse} />
    </View>
    <RecordingLink item={latest} select={setSelected} library />
    {player}
  </View>;
}

export function ClassRecordingsScreen({ grade }: { grade: GradeLevel }) {
  const { state, classes, retry, setSelected, player } = useRecordings(grade);
  const newest = newestRecording(classes);
  return <ScreenContainer tab layout="workspace" title={ta.classRecordings} subtitle={ta.grade(grade)}>
    {state.status === 'loading' ? <LoadingState />
      : state.status === 'error' ? <ErrorState message={ta.classRecordingsError} retry={retry} />
      : !classes.length ? <EmptyState message={ta.noRecordingClasses} icon="videocam-outline" />
      : <>
        {newest && <FeaturedRecording item={newest} select={setSelected} />}
        {classes.map(({ id, name, class_recordings: recordings }) => {
          const remaining = recordings.filter(({ id }) => id !== newest?.recording.id);
          if (recordings.length && !remaining.length) return null;
          return <View key={id} style={styles.classSection}>
            <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>{name}</AppText>
            {remaining.length ? <Collection items={remaining.map(recording => ({ recording, className: name }))} select={setSelected} library />
              : <View style={styles.emptyClass}>
                <IconTile name="videocam-outline" tone="neutral" />
                <AppText variant="small" color={colors.muted} style={ui.grow}>{ta.noClassRecordings}</AppText>
              </View>}
          </View>;
        })}
      </>}
    {player}
  </ScreenContainer>;
}

const styles = StyleSheet.create({
  collection: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  classSection: { gap: space.sm },
  link: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  featured: {
    backgroundColor: colors.forest, borderRadius: radius.hero, overflow: 'hidden',
    padding: space.lg, gap: space.lg, borderWidth: 2, borderColor: 'transparent',
  },
  shortFeatured: { padding: space.md, gap: space.md },
  featureBody: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  featureCopy: { flex: 1, minWidth: 0, gap: space.sm },
  featureEyebrow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  featureArt: { width: 104, height: 112, borderRadius: radius.card },
  wideFeatureArt: { width: '35%', height: 156, borderRadius: radius.card },
  featureAction: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
    minHeight: 48, paddingHorizontal: space.lg, paddingVertical: space.sm,
    borderRadius: radius.control, backgroundColor: colors.gold,
  },
  wideFeatureAction: { alignSelf: 'flex-start', marginTop: space.xs },
  actionLabel: { flexShrink: 1, textAlign: 'center' },
  libraryLink: {
    flex: 1, backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1,
    borderRadius: radius.card, padding: space.md, gap: space.md,
  },
  recordingCopy: { gap: space.xs },
  recordingDate: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  emptyClass: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.paper,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, padding: space.md,
  },
  focused: { borderColor: colors.focus },
  cover: { width: 88, height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: radius.icon, overflow: 'hidden' },
  math: { width: '84%', height: '88%' },
  featureMath: { width: '92%', height: '90%' },
  tile: { width: '100%', height: 128 },
  orbit: { position: 'absolute', top: '-30%', left: '-8%', height: '100%', aspectRatio: 1, borderRadius: radius.pill, backgroundColor: colors.white, opacity: 0.42 },
  play: { position: 'absolute', bottom: 4, left: 4, borderRadius: radius.pill, padding: 5, backgroundColor: colors.forest },
  pressed: { opacity: 0.75 },
});
