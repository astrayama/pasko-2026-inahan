"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createSnow, type SnowHandle } from "@/lib/snow";

type Props = {
  stageRef: RefObject<HTMLDivElement | null>;
  ledgeRef: RefObject<HTMLDivElement | null>;
  /** Snow starts piling on the ledge once this turns true. */
  active: boolean;
  onPlow?: () => void;
};

export default function SnowCanvas({ stageRef, ledgeRef, active, onPlow }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<SnowHandle | null>(null);
  const onPlowRef = useRef(onPlow);
  const activeRef = useRef(active);

  useEffect(() => {
    onPlowRef.current = onPlow;
  }, [onPlow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const handle = createSnow({
      canvas,
      stage,
      getLedgeEl: () => ledgeRef.current,
      onPlow: () => onPlowRef.current?.(),
    });
    handle.setActive(activeRef.current);
    handleRef.current = handle;
    return () => {
      handle.destroy();
      handleRef.current = null;
    };
  }, [stageRef, ledgeRef]);

  useEffect(() => {
    activeRef.current = active;
    handleRef.current?.setActive(active);
  }, [active]);

  return <canvas ref={canvasRef} className="snow" aria-hidden="true" />;
}
