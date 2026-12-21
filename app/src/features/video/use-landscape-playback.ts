import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

// Serialize orientation changes so that closing and immediately reopening restores the right lock.
let orientationChange = Promise.resolve();

export function useLandscapePlayback(enabled: boolean, presented: boolean) {
  const nativePlayback = enabled && (Platform.OS === 'ios' || Platform.OS === 'android');
  const [ready, setReady] = useState(false);
  const restoreRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const restore = useCallback(() => restoreRef.current(), []);

  useEffect(() => {
    if (!nativePlayback || !presented) return;

    let active = true;
    let previous: ScreenOrientation.PlatformOrientationInfo | undefined;
    let restoration: Promise<void> | undefined;
    orientationChange = orientationChange.then(async () => {
      if (!active) return;
      const lock = await ScreenOrientation.getPlatformOrientationLockAsync();
      if (!active) return;
      previous = lock;
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    }).catch(() => {
      // Continue playback in the current layout if the operating system declines the lock.
    }).then(() => {
      if (active) setReady(true);
    });

    function release() {
      active = false;
      if (restoration) return restoration;
      restoration = orientationChange.then(async () => {
        if (!previous) return;
        if (previous.screenOrientationConstantAndroid === 0) {
          // The platform API treats Android's zero-valued landscape constant as missing.
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT);
        } else {
          await ScreenOrientation.lockPlatformAsync(previous);
        }
      }).catch(() => ScreenOrientation.unlockAsync().catch(() => {}));
      orientationChange = restoration;
      return restoration;
    }

    restoreRef.current = release;
    return () => {
      void release();
    };
  }, [nativePlayback, presented]);

  return { ready: !nativePlayback || (presented && ready), restore };
}
