import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Panel, ui } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { studentClient } from '@/features/auth/student-auth-client';
import { VideoModal } from '@/features/video/video-explanation';
import type { GradeLevel } from '@/types/education';
import { useBack } from '@/utils/routes';
import {
  classRecordingsSelect, formatRecordingDate, type ClassRecording, type RecordingClass,
} from '../../../../shared/class-recordings';

type RecordingState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; classes: RecordingClass[] };

export function ClassRecordingsScreen({ grade }: { grade: GradeLevel }) {
  const back = useBack('/');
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
    };
  }, [grade]));

  function retry() {
    setState({ status: 'loading' });
    void reload.current?.();
  }

  return (
    <ScreenContainer title={ta.classRecordings} subtitle={ta.grade(grade)} back={back}>
      {state.status === 'loading' ? <LoadingState />
        : state.status === 'error' ? <ErrorState message={ta.classRecordingsError} retry={retry} />
        : !state.classes.length ? <EmptyState message={ta.noRecordingClasses} />
        : state.classes.map(({ id, name, class_recordings: recordings }) => (
          <Panel key={id}>
            <AppText variant="heading" accessibilityRole="header">{name}</AppText>
            {recordings.length ? recordings.map((recording) => (
              <View key={recording.id} style={ui.stackSmall}>
                <AppText variant="label">{recording.title}</AppText>
                <AppText variant="small" color={colors.muted}>{formatRecordingDate(recording.recorded_on, 'ta-LK')}</AppText>
                <Button label={ta.watch} accessibilityLabel={`${ta.watch} · ${recording.title}`}
                  icon="play-circle-outline" variant="secondary" onPress={() => setSelected(recording)} />
              </View>
            )) : <AppText color={colors.muted}>{ta.noClassRecordings}</AppText>}
          </Panel>
        ))}
      {selected && <VideoModal key={selected.id} id={selected.youtube_video_id} title={selected.title} close={() => setSelected(null)} />}
    </ScreenContainer>
  );
}
