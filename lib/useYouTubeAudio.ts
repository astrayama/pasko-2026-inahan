"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export type MusicState = "loading" | "ready" | "playing" | "buffering" | "paused" | "error";

type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead?: boolean): void;
  setVolume(volume: number): void;
  getVideoData?: () => { title?: string };
  destroy(): void;
};

type YTEvent = { data: number; target: YTPlayer };

type YTNamespace = {
  Player: new (el: HTMLElement, options: Record<string, unknown>) => YTPlayer;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number; CUED: number };
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const API_SRC = "https://www.youtube.com/iframe_api";

/**
 * Plays one YouTube video as background music through YouTube's own embedded
 * player, looped. Browsers only allow sound after a tap, so call play() from
 * inside a click handler.
 */
export function useYouTubeAudio(videoId: string, mountRef: RefObject<HTMLDivElement | null>) {
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const wantRef = useRef(false);
  const [state, setState] = useState<MusicState>("loading");
  const [title, setTitle] = useState("");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let cancelled = false;

    function create() {
      if (cancelled || playerRef.current || !window.YT || !mount) return;
      const el = document.createElement("div");
      mount.appendChild(el);
      playerRef.current = new window.YT.Player(el, {
        width: 200,
        height: 200,
        videoId,
        playerVars: {
          playsinline: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          loop: 1,
          playlist: videoId,
          origin: window.location.origin,
        },
        events: {
          onReady: (e: YTEvent) => {
            if (cancelled) return;
            readyRef.current = true;
            try {
              e.target.setVolume(80);
            } catch {}
            setState((s) => (s === "loading" ? "ready" : s));
            if (wantRef.current) e.target.playVideo();
          },
          onStateChange: (e: YTEvent) => {
            if (cancelled || !window.YT) return;
            const S = window.YT.PlayerState;
            if (e.data === S.PLAYING) {
              setState("playing");
              const t = e.target.getVideoData?.().title;
              if (t) setTitle(t);
            } else if (e.data === S.BUFFERING) {
              setState("buffering");
            } else if (e.data === S.PAUSED) {
              setState("paused");
            } else if (e.data === S.ENDED) {
              e.target.seekTo(0, true);
              e.target.playVideo();
            }
          },
          onError: () => {
            if (!cancelled) setState("error");
          },
        },
      });
    }

    if (window.YT && window.YT.Player) {
      create();
    } else {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        create();
      };
      if (!document.querySelector(`script[src="${API_SRC}"]`)) {
        const s = document.createElement("script");
        s.src = API_SRC;
        s.async = true;
        s.onerror = () => {
          if (!cancelled) setState("error");
        };
        document.head.appendChild(s);
      }
    }

    return () => {
      cancelled = true;
      readyRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {}
      playerRef.current = null;
      mount.replaceChildren();
    };
  }, [videoId, mountRef]);

  const play = useCallback(() => {
    wantRef.current = true;
    if (readyRef.current) playerRef.current?.playVideo();
  }, []);

  const pause = useCallback(() => {
    wantRef.current = false;
    if (readyRef.current) playerRef.current?.pauseVideo();
  }, []);

  return { state, title, play, pause };
}
