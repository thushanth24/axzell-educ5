import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Icon, ui } from '@/components/ui/primitives';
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
        const { data, error } = await (preview ? query.limit(3, { referencedTable: 'class_recordings' }) : query);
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
function Cover({ item, featured, tile }: { item: RecordingSelection; featured: boolean; tile: boolean }) {
  const title = item.className + ' ' + item.recording.title;
  const math = /கணித|math/i.test(title);
  const nature = /சுற்றாட|environment/i.test(title);
  const language = /தமிழ்|tamil/i.test(title);
  const color = nature ? colors.mint : language ? colors.cream : colors.sky;
  return <View accessible={false} style={[styles.cover, tile && styles.tile, featured && styles.hero, { backgroundColor: color }]}>
    <View style={styles.orbit} />
    {math ? <Image source={require('../../../assets/images/mathematics-art.webp')} accessible={false}
      resizeMode="contain" style={[styles.math, featured && styles.featureMath]} />
      : language ? <AppText variant={featured || tile ? 'hero' : 'label'} color={colors.yellowText}>{ta.tamilCover}</AppText>
      : <Icon name={nature ? 'leaf-outline' : 'paper-plane-outline'}
      color={nature ? colors.green : colors.blue} size={featured ? 88 : tile ? 52 : 30} />}
    <View style={[styles.play, featured && styles.bigPlay]}>
      <Icon name="play" size={featured ? 24 : 13} color={colors.white} />
    </View>
  </View>;
}

function RecordingLink({ item, featured = false, tile = false, select }: {
  item: RecordingSelection; featured?: boolean; tile?: boolean; select: (value: RecordingSelection) => void;
}) {
  const { recording, className } = item;
  return <Pressable accessibilityRole="button"
    accessibilityLabel={`${ta.watch} · ${recording.title} · ${className} · ${recordingDate(recording)}`}
    onPress={() => select(item)} style={({ pressed }) => [
      styles.link, !featured && !tile && styles.row, featured && styles.featured, pressed && styles.pressed,
    ]}>
    <Cover item={item} featured={featured} tile={tile} />
    <View style={[ui.row, !tile && !featured && ui.grow, featured && styles.caption]}>
      <View style={ui.grow}>
        <AppText variant={featured ? 'heading' : 'label'} color={featured ? colors.white : colors.textStrong}>{recording.title}</AppText>
        <AppText variant="small" color={featured ? colors.onForest : colors.muted}>
          {featured ? className + ' · ' : ''}{recordingDate(recording)}
        </AppText>
      </View>
      <Icon name={featured ? 'play-circle-outline' : 'chevron-forward'} size={featured ? 32 : 17}
        color={featured ? colors.gold : colors.muted} />
    </View>
  </Pressable>;
}

function Collection({ items, select }: { items: RecordingSelection[]; select: (value: RecordingSelection) => void }) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useResponsiveLayout();
  const columns = Math.min(3, Math.max(1, Math.floor(width / (268 * Math.max(1, fontScale)))));
  return <View style={styles.collection} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    {items.map(item => <View key={item.recording.id} style={{ width: columns === 1 ? '100%' : (width - space.lg * (columns - 1)) / columns }}>
      <RecordingLink item={item} select={select} tile={columns > 1} />
    </View>)}
  </View>;
}

export function RecordingShelf({ grade, browse }: { grade: GradeLevel; browse: () => void }) {
  const { state, classes, setSelected, player } = useRecordings(grade, true);
  const { compact } = useResponsiveLayout();
  const latest = classes.flatMap(group => group.class_recordings.map(recording => ({ recording, className: group.name })))
    .sort((a, b) => b.recording.recorded_on.localeCompare(a.recording.recorded_on)).slice(0, compact ? 2 : 3);
  return <View style={ui.stackSmall}>
    <View style={ui.wrap}>
      <AppText accessibilityRole="header" variant="label" style={{ flexGrow: 1, flexShrink: 1 }}>{ta.classRecordings}</AppText>
      <Button label={ta.browse} accessibilityLabel={ta.allRecordings} style={{ paddingHorizontal: space.xs, maxWidth: '100%' }} variant="plain" onPress={browse} />
    </View>
    {state.status === 'loading' ? <LoadingState /> : latest.length ? <Collection items={latest} select={setSelected} />
      : <AppText color={colors.muted}>{state.status === 'error' ? ta.classRecordingsError : ta.noClassRecordings}</AppText>}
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
        {newest && <View style={ui.stackSmall}>
          <AppText variant="label" accessibilityRole="header" color={colors.primary}>{ta.latestRecording}</AppText>
          <RecordingLink item={newest} featured select={setSelected} />
        </View>}
        {classes.map(({ id, name, class_recordings: recordings }) => {
          const remaining = recordings.filter(({ id }) => id !== newest?.recording.id);
          if (recordings.length && !remaining.length) return null;
          return <View key={id} style={ui.stack}>
            <AppText variant="heading" accessibilityRole="header">{name}</AppText>
            {remaining.length ? <Collection items={remaining.map(recording => ({ recording, className: name }))} select={setSelected} />
              : <AppText color={colors.muted}>{ta.noClassRecordings}</AppText>}
          </View>;
        })}
      </>}
    {player}
  </ScreenContainer>;
}

const styles = StyleSheet.create({
  collection: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  link: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  featured: { backgroundColor: colors.forest, overflow: 'hidden', borderRadius: radius.card, gap: 0 },
  caption: { padding: space.lg },
  cover: { width: 88, height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: radius.icon, overflow: 'hidden' },
  math: { width: '84%', height: '88%' },
  featureMath: { marginLeft: '18%', width: '60%' },
  tile: { width: '100%', height: 128 },
  hero: { width: '100%', height: 184, borderRadius: 0 },
  orbit: { position: 'absolute', top: '-30%', left: '-8%', height: '100%', aspectRatio: 1, borderRadius: radius.pill, backgroundColor: colors.white, opacity: 0.42 },
  play: { position: 'absolute', bottom: 4, left: 4, borderRadius: radius.pill, padding: 5, backgroundColor: colors.forest },
  bigPlay: { bottom: '35%', left: '12%', padding: space.lg },
  pressed: { opacity: 0.75 },
});
