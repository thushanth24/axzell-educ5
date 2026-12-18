"use client";

import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ta } from "@/constants/tamil";
import { videoHost } from "@/lib/quiz/video-host";

export function VideoExplanation({ id, title = ta.video }: { id: string | null; title?: string }) {
  if (!id || !videoHost.accepts(id)) return null;
  return <VideoPlayer key={id} id={id} title={title} />;
}

function VideoPlayer({ id, title }: { id: string; title: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const active = state === "loading" || state === "playing";

  useEffect(() => {
    if (!active || !container.current) return;
    return videoHost.mount(container.current, id, title, () => setState("playing"), () => setState("error"));
  }, [active, id, title]);

  return <div className="video-explanation">
    <h3 dir="auto">{title}</h3>
    {state === "idle" && <button className="button secondary" onClick={() => setState("loading")}><Play size={17} aria-hidden="true" />{ta.watch}</button>}
    {state === "loading" && <p role="status">{ta.loading}</p>}
    {active && <div ref={container} className="video-frame" />}
    {state === "error" && <p className="inline-error" role="alert">{ta.videoError}</p>}
    {state !== "idle" && <a className="text-link" href={videoHost.watchUrl(id)} target="_blank" rel="noopener noreferrer">{ta.videoFallback}</a>}
  </div>;
}
