"use client";

import { ParolStar } from "./Ornaments";

type Props = {
  opening: boolean;
  onOpen: () => void;
};

/**
 * The sealed envelope that covers the scene at first. Phones only let a page
 * play sound after a tap, so opening the envelope is also what starts the song.
 *
 * Drawn as a plain 7:5 card envelope seen from the back: one rectangle, one
 * pointed flap that ends at the exact centre, and a wax seal on the tip.
 */
export default function Envelope({ opening, onOpen }: Props) {
  return (
    <div className="gate" data-opening={opening || undefined} onClick={onOpen}>
      <button type="button" className="envelope" disabled={opening} aria-label="Open your Christmas greeting">
        <span className="env-body" aria-hidden="true" />
        <span className="env-to" aria-hidden="true">
          Para sa akong inahan
        </span>
        <span className="env-flap" aria-hidden="true">
          <svg viewBox="0 0 280 100" preserveAspectRatio="none" focusable="false">
            <path d="M0 0H280L140 100Z" fill="url(#env-flap-fill)" />
            <path
              d="M0 0L140 100L280 0"
              fill="none"
              stroke="#d6c39a"
              strokeWidth="1.5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </span>
        <span className="seal" aria-hidden="true">
          <ParolStar />
        </span>
      </button>
      <p className="gate-cta" aria-hidden="true">
        Tap to open
      </p>
    </div>
  );
}
