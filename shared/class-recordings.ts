const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com']);
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;

export function parseRecordingYouTubeUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;

  let id: string | null = null;
  if (url.hostname === 'youtu.be') {
    id = url.pathname.match(/^\/([^/]+)\/?$/)?.[1] ?? null;
  } else if (youtubeHosts.has(url.hostname)) {
    id = url.pathname === '/watch'
      ? url.searchParams.get('v')
      : url.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)\/?$/)?.[1] ?? null;
  }
  return id && videoIdPattern.test(id) ? id : null;
}

export function formatRecordingDate(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date));
}

export const classRecordingsSelect = 'id, grade, name, class_recordings(id, title, recorded_on, youtube_video_id)';

export type ClassRecording = {
  id: string;
  title: string;
  recorded_on: string;
  youtube_video_id: string;
};

export type RecordingClass = {
  id: string;
  grade: number;
  name: string;
  class_recordings: ClassRecording[];
};
