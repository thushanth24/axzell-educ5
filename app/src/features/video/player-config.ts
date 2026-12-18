import { videoIdPattern } from '../../utils/validation';
import { ta } from '../../constants/tamil';
import { colors } from '../../constants/theme';

const embedOrigin = 'https://www.youtube-nocookie.com';
export function isVideoId(id: string | null): id is string {
  return !!id && videoIdPattern.test(id);
}

export function embedUrl(id: string, origin?: string, autoplay = false) {
  if (!isVideoId(id)) return null;
  const params = `autoplay=${autoplay ? '1' : '0'}&playsinline=1&hl=ta&cc_lang_pref=ta&rel=0`;
  const api = origin ? `&enablejsapi=1&origin=${encodeURIComponent(origin)}` : '';
  return `${embedOrigin}/embed/${id}?${params}${api}`;
}

export function canNavigate(url: string, origin: string, id: string, autoplay = false) {
  if (url === 'about:blank' || url === origin || url === `${origin}/`) return true;
  if (!isVideoId(id)) return false;
  try {
    const target = new URL(url);
    return target.origin === embedOrigin && target.pathname === `/embed/${id}` &&
      !target.username && !target.password && (autoplay || !target.searchParams.getAll('autoplay').includes('1'));
  } catch {
    return false;
  }
}

export function playerPage(id: string, origin: string, autoplay = false) {
  const url = embedUrl(id, origin, autoplay);
  if (!url) return '';
  return `<!doctype html><html lang="ta"><head><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://www.youtube.com https://s.ytimg.com; frame-src https://www.youtube-nocookie.com; style-src 'unsafe-inline'">
    <style>html,body,iframe{width:100%;height:100%;margin:0;background:${colors.forest};border:0;display:block}</style>
    </head><body>
    <iframe id="video" title="${ta.video}" src="${url.replaceAll('&', '&amp;')}" allow="${autoplay ? 'autoplay; ' : ''}encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
    <script>
      function send(message) { window.ReactNativeWebView?.postMessage(message); }
      window.onYouTubeIframeAPIReady = function () {
        new YT.Player('video', {events: {onReady: () => send('ready'), onError: () => send('error')}});
      };
    </script>
    <script src="https://www.youtube.com/iframe_api" async onerror="send('error')"></script>
    </body></html>`;
}

export type PlayerProps = { id: string; autoplay?: boolean; onReady: () => void; onFailed: () => void };
