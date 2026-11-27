interface YouTubePlayer {
  destroy(): void;
}

interface YouTubeApi {
  Player: new (iframe: HTMLIFrameElement, config: { events: { onReady: () => void; onError: () => void } }) => YouTubePlayer;
}

type YouTubeWindow = Window & { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void };

let apiPromise: Promise<YouTubeApi> | undefined;

function loadApi(): Promise<YouTubeApi> {
  const host = window as YouTubeWindow;
  if (host.YT?.Player) return Promise.resolve(host.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const script = document.createElement("script");
    const original = host.onYouTubeIframeAPIReady;

    function clean() {
      window.clearTimeout(timeout);
      host.onYouTubeIframeAPIReady = original;
    }

    function fail() {
      clean();
      script.remove();
      reject(new Error("Video API unavailable"));
    }

    const timeout = window.setTimeout(fail, 12000);
    host.onYouTubeIframeAPIReady = () => {
      if (!host.YT?.Player) return fail();
      clean();
      resolve(host.YT);
      original?.();
    };
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  }).catch((error) => {
    apiPromise = undefined;
    throw error;
  });

  return apiPromise;
}

export const videoHost = {
  accepts(id: string) {
    return /^[A-Za-z0-9_-]{11}$/.test(id);
  },
  watchUrl(id: string) {
    return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&hl=ta`;
  },
  mount(container: HTMLDivElement, id: string, title: string, ready: () => void, failed: () => void) {
    let active = true;
    let player: YouTubePlayer | undefined;
    const frame = document.createElement("iframe");
    const timeout = window.setTimeout(onFailure, 20000);

    function onFailure() {
      window.clearTimeout(timeout);
      if (active) failed();
    }

    void loadApi().then((api) => {
      if (!active) return;
      const params = new URLSearchParams({
        origin: window.location.origin, enablejsapi: "1", autoplay: "0",
        playsinline: "1", hl: "ta", cc_lang_pref: "ta", rel: "0",
      });
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params}`;
      frame.title = title;
      frame.allow = "encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.onerror = onFailure;
      container.append(frame);

      player = new api.Player(frame, {
        events: {
          onReady: () => {
            window.clearTimeout(timeout);
            if (active) ready();
          },
          onError: onFailure,
        },
      });
    }).catch(onFailure);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      player?.destroy();
      frame.remove();
    };
  },
};
