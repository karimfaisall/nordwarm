import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '@/i18n/use-dictionary';
import { recordings } from './recordings';

const FRAME_MS = 1_800;

export type RecordingReason = 'limit_reached' | 'visitor_limit_reached' | 'unavailable';

/** Plays a saved conversation for visitors who can't have a live one. */
export function useRecording() {
  const frames = recordings[useLanguage()];
  const lastFrame = frames.length - 1;
  const [reason, setReason] = useState<RecordingReason | null>(null);
  const [frame, setFrame] = useState(0);

  const isPlaying = reason !== null && frame < lastFrame;
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => setFrame((current) => current + 1), FRAME_MS);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const play = useCallback((why: RecordingReason) => {
    setReason(why);
    setFrame(0);
  }, []);
  const stop = useCallback(() => setReason(null), []);

  return {
    recording: reason && { reason, view: frames[frame]!, progress: frame / lastFrame },
    play,
    stop,
  };
}
