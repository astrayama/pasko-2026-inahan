"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Envelope from "./Envelope";
import MerryCard from "./MerryCard";
import { OrnamentDefs } from "./Ornaments";
import SnowCanvas from "./SnowCanvas";
import VinylFab from "./VinylFab";
import { useYouTubeAudio } from "@/lib/useYouTubeAudio";

// https://youtu.be/-tJtsKngXJU
const SONG_ID = "-tJtsKngXJU";
const SONG_URL = `https://www.youtube.com/watch?v=${SONG_ID}`;

// The cutout of the two of us. Update the size here when the image changes.
const SUBJECTS = { src: "/subjects.webp", width: 1392, height: 1100 };

type Phase = "sealed" | "opening" | "open";

export default function Greeting() {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<Phase>("sealed");
  const [plowed, setPlowed] = useState(false);
  const [hintReady, setHintReady] = useState(false);
  const [everPlayed, setEverPlayed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [showTitle, setShowTitle] = useState(false);

  const music = useYouTubeAudio(SONG_ID, playerRef);
  const playing = music.state === "playing" || music.state === "buffering";
  const failed = music.state === "error";

  const open = useCallback(() => {
    if (phase !== "sealed") return;
    music.play(); // called inside the tap so the browser allows sound
    setPhase("opening");
    window.setTimeout(() => setPhase("open"), 1100);
  }, [phase, music]);

  const toggle = useCallback(() => {
    setBlocked(false);
    if (playing) music.pause();
    else music.play();
  }, [playing, music]);

  // Point out the snow a few seconds after the card appears, until it gets touched.
  useEffect(() => {
    if (phase !== "open") return;
    const t = window.setTimeout(() => setHintReady(true), 3800);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Show the song title for a moment when the music first starts.
  useEffect(() => {
    if (music.state !== "playing") return;
    setEverPlayed(true);
    setBlocked(false);
    setShowTitle(true);
    const t = window.setTimeout(() => setShowTitle(false), 5200);
    return () => window.clearTimeout(t);
  }, [music.state]);

  // Some phones still hold the sound back after the first tap. Nudge toward the record.
  useEffect(() => {
    if (phase === "sealed" || everPlayed || failed) return;
    const t = window.setTimeout(() => setBlocked(true), 3600);
    return () => window.clearTimeout(t);
  }, [phase, everPlayed, failed]);

  let chip: React.ReactNode = null;
  if (phase !== "sealed") {
    if (failed) {
      chip = (
        <a className="chip chip-link" data-show href={SONG_URL} target="_blank" rel="noreferrer">
          The song didn&rsquo;t load. Play it on YouTube
        </a>
      );
    } else if (blocked && !playing) {
      chip = (
        <span className="chip" data-show>
          Tap the record for music
        </span>
      );
    } else {
      chip = (
        <span className="chip" data-show={(showTitle && music.title) || undefined}>
          {music.title ? `\u266A ${music.title}` : ""}
        </span>
      );
    }
  }

  return (
    <main className="frame">
      <OrnamentDefs />
      <div className="stage" ref={stageRef} data-phase={phase}>
        <img className="bg" src="/market.webp" alt="" draggable={false} />
        <div className="shade" aria-hidden="true" />
        <img
          className="subjects"
          src={SUBJECTS.src}
          width={SUBJECTS.width}
          height={SUBJECTS.height}
          style={{ "--sa": SUBJECTS.width / SUBJECTS.height } as React.CSSProperties}
          alt="A holiday selfie, all dressed up for Christmas"
          draggable={false}
        />

        <div className="sky">
          <div className="card-wrap">
            <MerryCard ref={cardRef} />
            <p className="hint" data-show={(hintReady && !plowed) || undefined} aria-hidden="true">
              Brush the snow off the top
            </p>
          </div>
        </div>

        <SnowCanvas stageRef={stageRef} ledgeRef={cardRef} active={phase !== "sealed"} onPlow={() => setPlowed(true)} />

        <div className="yt" ref={playerRef} aria-hidden="true" />

        {chip}
        <VinylFab playing={playing} onToggle={toggle} />

        {phase !== "open" && <Envelope opening={phase === "opening"} onOpen={open} />}
      </div>
    </main>
  );
}
