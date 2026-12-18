import { useEffect, useRef } from 'react';
import { ta } from '@/constants/tamil';
import { embedUrl, type PlayerProps } from './player-config';

export function Player({ id, autoplay = false, onReady, onFailed }: PlayerProps) {
  const player = useRef<HTMLIFrameElement>(null);
  const url = embedUrl(id, undefined, autoplay);
  useEffect(() => {
    const frame = player.current;
    if (!frame) return;
    frame.addEventListener('error', onFailed);
    return () => frame.removeEventListener('error', onFailed);
  }, [onFailed]);
  if (!url) return null;
  return <iframe ref={player} title={ta.video} src={url} onLoad={onReady}
    allow={`${autoplay ? 'autoplay; ' : ''}encrypted-media; picture-in-picture; fullscreen`} allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin"
    style={{ display: 'block', width: '100%', height: '100%', border: 0 }} />;
}
