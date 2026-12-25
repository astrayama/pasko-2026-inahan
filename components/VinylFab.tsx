"use client";

import { ParolStar } from "./Ornaments";

type Props = {
  playing: boolean;
  onToggle: () => void;
};

/** Floating record that spins while the song plays. Tap it to pause or play. */
export default function VinylFab({ playing, onToggle }: Props) {
  return (
    <button
      type="button"
      className="vinyl"
      data-playing={playing || undefined}
      aria-pressed={playing}
      aria-label={playing ? "Pause the music" : "Play the music"}
      onClick={onToggle}
    >
      <span className="vinyl-disc" aria-hidden="true">
        <span className="vinyl-spin">
          <span className="vinyl-label">
            <ParolStar />
          </span>
        </span>
      </span>
      <span className="vinyl-badge" aria-hidden="true">
        {playing ? (
          <svg viewBox="0 0 24 24" focusable="false">
            <rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor" />
            <rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" focusable="false">
            <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" fill="currentColor" />
          </svg>
        )}
      </span>
    </button>
  );
}
