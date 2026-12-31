'use client';

import type { ConversationView } from '@nordwarm/contracts';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useDictionary, useLanguage } from '@/i18n/use-dictionary';
import { api, ApiFailure } from './api';
import { useRecording, type RecordingReason } from './use-recording';

const STORAGE_KEY = 'nordwarm-conversation';

/** Steps are often instant. The pause gives people time to follow them. */
const STEP_PAUSE_MS = 900;

/** What the visitor asked for before the conversation was ready for it. */
type Plan = { type: 'say'; message: string } | { type: 'crash' };

interface ConversationContext {
  view: ConversationView | null;
  /** Set while a saved conversation is shown instead of a live one. */
  recording: { reason: RecordingReason; progress: number } | null;
  failed: boolean;
  /** A message that waits until the agent has finished its work. */
  waitingMessage: string | null;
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
  const { recording, play, stop } = useRecording();
  const [live, setLive] = useState<ConversationView | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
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
    setFailed(false);
    stop();
  }, [stop]);

  const handleFailure = useCallback(
    (error: unknown) => {
      switch (error instanceof ApiFailure ? error.code : 'unreachable') {
        case 'not_found':
          return startAgain();
        case 'daily_limit_reached':
          return play('limit_reached');
        case 'visitor_limit_reached':
          return play('visitor_limit_reached');
        case 'model_unavailable':
        case 'unreachable':
          return play('unavailable');
        default:
          return setFailed(true);
      }
    },
    [startAgain, play],
  );

  const send = useCallback(
    (request: Promise<ConversationView>) => void request.then(show, handleFailure),
    [show, handleFailure],
  );

  useEffect(() => {
    const id = sessionStorage.getItem(STORAGE_KEY);
    if (id) api.get(id).then(show, startAgain);
  }, [show, startAgain]);

  const isRecording = recording !== null;
  useEffect(() => {
    if (!live || isRecording) return;
    if (!live.needsAdvance && !plan) return;

    let isCurrent = true;
    const timer = setTimeout(() => {
      if (plan && isReadyFor(plan, live)) {
        setPlan(null);
        send(
          plan.type === 'say' ? api.say(live.id, { message: plan.message }) : api.crash(live.id),
        );
        return;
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
  }, [live, plan, isRecording, send, show, handleFailure]);

  const isOpen = live !== null && !isClosed(live);
  const start = (message: string) => send(api.start({ language, message }));

  /** Sent at once even while the agent works, because it could be a gas alarm. */
  const say = (message: string) => {
    if (!live) return;
    api.say(live.id, { message }).then(show, (error: unknown) => {
      const isTooEarly = error instanceof ApiFailure && error.code === 'not_possible_now';
      if (isTooEarly && live.needsAdvance) setPlan({ type: 'say', message });
      else handleFailure(error);
    });
  };

  const value: ConversationContext = {
    view: recording?.view ?? live,
    recording,
    failed,
    start,
    waitingMessage: plan?.type === 'say' ? plan.message : null,
    say,
    trick: () => {
      setPlan({ type: 'say', message: support.trick.message });
      if (!isOpen) start(support.sampleMessage);
    },
    crash: () => {
      if (isOpen) return send(api.crash(live.id));
      setPlan({ type: 'crash' });
      start(support.sampleMessage);
    },
    decide: (approved) => live && send(api.decide(live.id, { approved })),
    startAgain,
  };

  return <Context value={value}>{children}</Context>;
}

function isReadyFor(plan: Plan, { needsAdvance, steps }: ConversationView): boolean {
  return plan.type === 'say' ? !needsAdvance : needsAdvance && steps.device === 'done';
}

export function isClosed({ phase }: ConversationView): boolean {
  return ['booked', 'refused', 'handed_over', 'emergency'].includes(phase);
}
