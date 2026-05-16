"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { SupernovaVisualizerHandle } from "./SupernovaVisualizer";

interface Props {
  /** Returns the canvas to capture (and an optional handle for high-res mode). */
  getCanvas: () => HTMLCanvasElement | null;
  getHandle?: () => SupernovaVisualizerHandle | null;
  /** Called to start the simulation from age=0 before recording. */
  onStartSim?: () => void;
}

const DURATION_SEC = 8;
const HIGH_RES_RATIO = 2.5; // 2.5× backing-store while recording
const FPS = 60;
const VIDEO_BITRATE = 12_000_000; // 12 Mbps — near-lossless

export default function RecorderPanel({
  getCanvas,
  getHandle,
  onStartSim,
}: Props) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [supportError, setSupportError] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const intervalRef = useRef<number | null>(null);
  const wasHighResRef = useRef(false);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      try {
        recRef.current?.stop();
      } catch {}
      if (wasHighResRef.current) {
        getHandle?.()?.setHighRes(null);
        wasHighResRef.current = false;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restoreRes = () => {
    if (wasHighResRef.current) {
      try {
        getHandle?.()?.setHighRes(null);
      } catch {}
      wasHighResRef.current = false;
    }
  };

  const start = () => {
    const canvas = getCanvas();
    if (!canvas) {
      setSupportError("Visualizer not ready");
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setSupportError("MediaRecorder unsupported in this browser");
      return;
    }

    // Boost backing-store resolution BEFORE capturing the stream so the
    // captured frames are high-res from frame zero.
    try {
      getHandle?.()?.setHighRes(HIGH_RES_RATIO);
      wasHighResRef.current = true;
    } catch {}

    let stream: MediaStream;
    try {
      // @ts-ignore captureStream is widely supported on canvases
      stream = canvas.captureStream(FPS);
    } catch (e) {
      restoreRes();
      setSupportError("Cannot capture canvas stream");
      return;
    }

    // Pick the best codec the browser supports
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    const mime =
      candidates.find((c) => MediaRecorder.isTypeSupported(c)) ??
      "video/webm";

    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: VIDEO_BITRATE,
      });
    } catch (e) {
      restoreRes();
      setSupportError("Recorder init failed");
      return;
    }

    chunksRef.current = [];
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `novanet-x-evolution-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      restoreRes();
      setRecording(false);
      setElapsed(0);
    };

    recRef.current = rec;
    setSupportError(null);
    setRecording(true);
    setElapsed(0);
    onStartSim?.();
    rec.start();
    const startTime = performance.now();
    intervalRef.current = window.setInterval(() => {
      const e = (performance.now() - startTime) / 1000;
      setElapsed(e);
      if (e >= DURATION_SEC) {
        try {
          rec.stop();
        } catch {}
      }
    }, 100) as unknown as number;
  };

  const stop = () => {
    try {
      recRef.current?.stop();
    } catch {}
  };

  return (
    <div className="flex items-center gap-2">
      {!recording ? (
        <button
          onClick={start}
          className="px-2.5 py-1 rounded-md text-[10px] uppercase tracking-[0.18em] text-[rgba(207,226,255,0.65)] hover:text-white hover:bg-white/5 transition"
          title={`Record an ${DURATION_SEC}s, ${HIGH_RES_RATIO}× resolution, ${FPS} fps clip`}
        >
          ⏺ Rec
        </button>
      ) : (
        <button
          onClick={stop}
          className="px-2.5 py-1 rounded-md text-[10px] uppercase tracking-[0.18em] text-nova-ember border border-nova-ember/40 bg-nova-ember/8"
        >
          ◼ {Math.max(0, DURATION_SEC - elapsed).toFixed(1)}s
        </button>
      )}

      <AnimatePresence>
        {recording && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="fixed top-4 right-4 z-50 glass-strong px-4 py-2 flex items-center gap-3"
          >
            <span className="w-2 h-2 rounded-full bg-nova-ember animate-pulse" />
            <div className="flex flex-col">
              <span className="font-display text-[10px] uppercase tracking-[0.25em] text-nova-ember">
                REC · {elapsed.toFixed(1)}s / {DURATION_SEC}s
              </span>
              <span className="text-[8px] uppercase tracking-[0.22em] text-[rgba(207,226,255,0.5)] mt-0.5">
                {HIGH_RES_RATIO}× · {FPS} fps · {(VIDEO_BITRATE / 1e6).toFixed(0)} Mbps
              </span>
            </div>
            <div className="w-32 h-1 rounded-full bg-[rgba(120,180,255,0.15)] overflow-hidden">
              <div
                className="h-full bg-nova-ember"
                style={{ width: `${(elapsed / DURATION_SEC) * 100}%` }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {supportError && (
        <span className="text-[10px] text-nova-ember">{supportError}</span>
      )}
    </div>
  );
}
