'use client';

import type { ConversationView } from '@nordwarm/contracts';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useDictionary, useLanguage } from '@/i18n/use-dictionary';
import { api, ApiFailure } from './api';
import { recordings } from './recordings';

const STORAGE_KEY = 'nordwarm-conversation';

/** Steps are often instant. The pause gives people time to follow them. */
const STEP_PAUSE_MS = 900;
const RECORDING_PAUSE_MS = 1_800;

/** What the visitor asked for before the conversation was ready for it. */
type Plan = 'trick' | 'crash';

interface Recording {
  reason: 'limit_reached' | 'unavailable';
  position: number;
}

interface ConversationContext {
  view: ConversationView | null;
  recording: (Recording & { progress: number }) | null;
  failed: boolean;
  start(message: string): void;
  say(message: string): void;
  trick(): void;
  crash(): void;
  decide(approved: boolean): void;
  startAgain(): void;
}

const Context = createContext<ConversationContext | null>(null);

export function useConversation(): ConversationContext {
  return useContext(Context)!;
}

/**
 * Holds the visitor's conversation for all pages and keeps the agent going.
 * The server does one step per request, so without this the agent would stand still.
 */
export function ConversationProvider({ children }: { children: ReactNode }) {
  const language = useLanguage();
  const { support } = useDictionary();
  const [live, setLive] = useState<ConversationView | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [failed, setFailed] = useState(false);

  const show = useCallback((view: ConversationView) => {
    sessionStorage.setItem(STORAGE_KEY, view.id);
    setLive(view);
    setFailed(false);
  }, []);

  const startAgain = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setLive(null);
    setPlan(null);
    setRecording(null);
    setFailed(false);
  }, []);

  const handleFailure = useCallback(
    (error: unknown) => {
      const code = error instanceof ApiFailure ? error.code : 'unreachable';
      if (code === 'not_found') return startAgain();
      if (code === 'daily_limit_reached') {
        return setRecording({ reason: 'limit_reached', position: 0 });
      }
      if (code === 'model_unavailable' || code === 'unreachable') {
        return setRecording({ reason: 'unavailable', position: 0 });
      }
      setFailed(true);
    },
    [startAgain],
  );

  const send = useCallback(
    (request: Promise<ConversationView>) => void request.then(show, handleFailure),
    [show, handleFailure],
  );

  useEffect(() => {
    const id = sessionStorage.getItem(STORAGE_KEY);
    if (id) api.get(id).then(show, startAgain);
  }, [show, startAgain]);

  useEffect(() => {
    if (!live || recording) return;
    const isReadyFor: Record<Plan, boolean> = {
      trick: !live.needsAdvance,
      crash: live.needsAdvance && live.steps.device === 'done',
    };
    if (!live.needsAdvance && !plan) return;

    let isCurrent = true;
    const timer = setTimeout(() => {
      let request: Promise<ConversationView>;
      if (plan && isReadyFor[plan]) {
        setPlan(null);
        request =
          plan === 'trick'
            ? api.say(live.id, { message: support.trick.message })
            : api.crash(live.id);
        return send(request);
      }
      // A newer view, such as the one after a crash, makes this answer worthless.
      api.advance(live.id).then(
        (view) => isCurrent && show(view),
        (error) => isCurrent && handleFailure(error),
      );
    }, STEP_PAUSE_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [live, plan, recording, support, send, show, handleFailure]);

  const frames = recordings[language];
  const isPlaying = recording !== null && recording.position < frames.length - 1;
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(
      () => setRecording((current) => current && { ...current, position: current.position + 1 }),
      RECORDING_PAUSE_MS,
    );
    return () => clearInterval(timer);
  }, [isPlaying]);

  const value = useMemo<ConversationContext>(() => {
    const start = (message: string) => send(api.start({ language, message }));
    const isOpen = live !== null && !isClosed(live);

    return {
      view: recording ? frames[recording.position]! : live,
      recording: recording && {
        ...recording,
        progress: recording.position / (frames.length - 1),
      },
      failed,
      start,
      say: (message) => live && send(api.say(live.id, { message })),
      trick: () => {
        setPlan('trick');
        if (!isOpen) start(support.sampleMessage);
      },
      crash: () => {
        if (isOpen) return send(api.crash(live.id));
        setPlan('crash');
        start(support.sampleMessage);
      },
      decide: (approved) => live && send(api.decide(live.id, { approved })),
      startAgain,
    };
  }, [live, recording, frames, failed, language, support, send, startAgain]);

  return <Context value={value}>{children}</Context>;
}

function isClosed({ phase }: ConversationView): boolean {
  return ['booked', 'refused', 'handed_over', 'emergency'].includes(phase);
}
