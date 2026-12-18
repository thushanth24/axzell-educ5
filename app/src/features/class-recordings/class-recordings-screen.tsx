import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Icon, IconTile, Panel, ui } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, size, space } from '@/constants/theme';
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

export function ClassRecordingsScreen({ grade }: { grade: GradeLevel }) {
  const [state, setState] = useState<RecordingState>({ status: 'loading' });
  const [selected, setSelected] = useState<RecordingSelection | null>(null);
  const reload = useRef<(() => Promise<void>) | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    async function load() {
      try {
        const { data, error } = await studentClient().from('scholarship_classes')
          .select(classRecordingsSelect)
          .eq('grade', grade)
          .order('name')
          .order('recorded_on', { referencedTable: 'class_recordings', ascending: false })
          .order('created_at', { referencedTable: 'class_recordings', ascending: false });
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
  }, [grade]));

  function retry() {
    setState({ status: 'loading' });
    void reload.current?.();
  }

  const classes = state.status === 'ready' ? state.classes : [];
  const newest = newestRecording(classes);

  return (
    <ScreenContainer tab title={ta.classRecordings} subtitle={ta.grade(grade)}>
      {state.status === 'loading' ? <LoadingState />
        : state.status === 'error' ? <ErrorState message={ta.classRecordingsError} retry={retry} />
        : !classes.length ? <EmptyState message={ta.noRecordingClasses} icon="videocam-outline" />
        : <>
          {newest && <BrandSurface>
            <View style={ui.stackSmall}>
              <AppText variant="small" color={colors.goldLight}>{ta.latestRecording}</AppText>
              <AppText variant="title" color={colors.white} accessibilityRole="header">{newest.recording.title}</AppText>
              <AppText variant="small" color={colors.onForest}>{newest.className} · {recordingDate(newest.recording)}</AppText>
            </View>
            <Button label={ta.watch} accessibilityLabel={`${ta.watch} · ${newest.recording.title}`}
              icon="play-circle-outline" variant="inverse" onPress={() => setSelected(newest)} />
          </BrandSurface>}
          {classes.map(({ id, name, class_recordings: recordings }) => {
            const remaining = recordings.filter(({ id }) => id !== newest?.recording.id);
            if (recordings.length > 0 && remaining.length === 0) return null;
            return <View key={id} style={ui.stackSmall}>
              <AppText variant="heading" color={colors.textStrong} accessibilityRole="header">{name}</AppText>
              <Panel style={styles.list}>
                {remaining.length ? remaining.map((recording, index) => (
                  <Pressable key={recording.id} accessibilityRole="button"
                    accessibilityLabel={`${ta.watch} · ${recording.title} · ${recordingDate(recording)}`}
                    onPress={() => setSelected({ recording, className: name })} style={({ pressed }) => [
                      styles.row, index > 0 && styles.divider, pressed && styles.pressed,
                    ]}>
                    <IconTile name="play-outline" />
                    <View style={ui.grow}>
                      <AppText variant="label" color={colors.textStrong}>{recording.title}</AppText>
                      <AppText variant="small" color={colors.muted}>{recordingDate(recording)}</AppText>
                    </View>
                    <Icon name="chevron-forward" size={size.iconSmall} color={colors.muted} />
                  </Pressable>
                )) : <AppText color={colors.muted} style={styles.empty}>{ta.noClassRecordings}</AppText>}
              </Panel>
            </View>;
          })}
        </>}
      {selected && <VideoModal key={selected.recording.id} id={selected.recording.youtube_video_id}
        title={selected.recording.title} subtitle={`${selected.className} · ${recordingDate(selected.recording)}`}
        close={() => setSelected(null)} />}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0, padding: 0, overflow: 'hidden' },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  pressed: { backgroundColor: colors.input },
  empty: { padding: space.lg },
});
