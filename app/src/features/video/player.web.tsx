import { useEffect, useRef } from 'react';
import { ta } from '@/constants/tamil';
import { embedUrl, playerEvent, type PlayerProps } from './player-config';

export function Player({ id, autoplay = false, onReady, onFailed, onBuffer, onPosition, start }: PlayerProps) {
  const player = useRef<HTMLIFrameElement>(null);
  const url = embedUrl(id, typeof window === 'undefined' ? undefined : window.location.origin, autoplay, start);
  useEffect(() => {
    const frame = player.current;
    if (!frame || !url) return;
    const origin = new URL(url).origin;
    // Cross-origin iframe load also fires on failed navigation. Wait for the player.
    const listen = () => frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), origin);
    let subscribed = false;
    let count = 0;
    const handshake = window.setInterval(() => {
      if (++count >= 12) window.clearInterval(handshake);
      listen();
    }, 500);
    function receive(message: MessageEvent) {
      if (message.origin !== origin || message.source !== frame?.contentWindow) return;
      const event = playerEvent(message.data);
      if (!event) return;
      if (event.state) window.clearInterval(handshake);
      if (!subscribed && event.state === 'ready') {
        subscribed = true;
        frame?.contentWindow?.postMessage(JSON.stringify({
          event: 'command', func: 'addEventListener', args: ['onError'],
        }), origin);
      }
      if (event.seconds !== undefined) onPosition(event.seconds);
      if (event.state === 'failed') onFailed();
      if (event.state === 'buffering') onBuffer();
      if (event.state === 'ready') onReady();
    }
    window.addEventListener('message', receive);
    window.addEventListener('offline', onFailed);
    frame.addEventListener('load', listen);
    frame.addEventListener('error', onFailed);
    return () => {
      window.clearInterval(handshake);
      window.removeEventListener('message', receive);
      window.removeEventListener('offline', onFailed);
      frame.removeEventListener('load', listen);
      frame.removeEventListener('error', onFailed);
    };
  }, [url, onFailed, onReady, onPosition, onBuffer]);
  if (!url) return null;
  return <iframe ref={player} title={ta.video} src={url}
    allow={`${autoplay ? 'autoplay; ' : ''}encrypted-media; picture-in-picture; fullscreen`} allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin"
    style={{ display: 'block', width: '100%', height: '100%', border: 0 }} />;
}
