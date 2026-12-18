import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Icon, IconTile, Panel, ui } from '@/components/ui/primitives';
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

export function ClassRecordingsScreen({ grade }: { grade: GradeLevel }) {
  const [state, setState] = useState<RecordingState>({ status: 'loading' });
  const [selected, setSelected] = useState<ClassRecording | null>(null);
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

  return (
    <ScreenContainer tab title={ta.classRecordings} subtitle={ta.grade(grade)}>
      {state.status === 'loading' ? <LoadingState />
        : state.status === 'error' ? <ErrorState message={ta.classRecordingsError} retry={retry} />
        : !state.classes.length ? <EmptyState message={ta.noRecordingClasses} icon="videocam-outline" />
        : state.classes.map(({ id, name, class_recordings: recordings }) => (
          <View key={id} style={ui.stackSmall}>
            <AppText variant="heading" color={colors.textStrong} accessibilityRole="header">{name}</AppText>
            <Panel style={styles.list}>
              {recordings.length ? recordings.map((recording, index) => {
                const date = formatRecordingDate(recording.recorded_on, 'ta-LK');
                return (
                  <Pressable key={recording.id} accessibilityRole="button"
                    accessibilityLabel={`${ta.watch} · ${recording.title} · ${date}`}
                    onPress={() => setSelected(recording)} style={({ pressed }) => [
                      styles.row, index > 0 && styles.divider, pressed && styles.pressed,
                    ]}>
                    <IconTile name="play-outline" />
                    <View style={ui.grow}>
                      <AppText variant="label" color={colors.textStrong}>{recording.title}</AppText>
                      <AppText variant="small" color={colors.muted}>{date}</AppText>
                    </View>
                    <Icon name="chevron-forward" size={size.iconSmall} color={colors.muted} />
                  </Pressable>
                );
              }) : <AppText color={colors.muted} style={styles.empty}>{ta.noClassRecordings}</AppText>}
            </Panel>
          </View>
        ))}
      {selected && <VideoModal key={selected.id} id={selected.youtube_video_id} title={selected.title} close={() => setSelected(null)} />}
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
