import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// Serialize orientation changes so that closing and immediately reopening restores the right lock.
let orientationChange = Promise.resolve();

export function useLandscapePlayback(enabled: boolean) {
  const nativePlayback = enabled && (Platform.OS === 'ios' || Platform.OS === 'android');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!nativePlayback) return;

    let active = true;
    let previous: ScreenOrientation.PlatformOrientationInfo | undefined;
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

    return () => {
      active = false;
      orientationChange = orientationChange.then(async () => {
        if (!previous) return;
        if (previous.screenOrientationConstantAndroid === 0) {
          // The platform API treats Android's zero-valued landscape constant as missing.
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT);
        } else {
          await ScreenOrientation.lockPlatformAsync(previous);
        }
      }).catch(() => ScreenOrientation.unlockAsync().catch(() => {}));
    };
  }, [nativePlayback]);

  return !nativePlayback || ready;
}
