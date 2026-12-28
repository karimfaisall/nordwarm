'use client';

import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  MessageCircleMore,
  Pause,
  Pencil,
  UserRound,
  VenetianMask,
  X,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { agentSteps, type ConversationView } from '@nordwarm/contracts';
import { useConversation } from '@/conversation/conversation-provider';
import { useDictionary, useLanguage } from '@/i18n/use-dictionary';
import buttons from '@/ui/button.module.css';
import { Card } from '@/ui/card';
import { IconCircle } from '@/ui/icon-circle';
import { Spinner } from '@/ui/spinner';
import styles from './chat-card.module.css';
import { toBubbles } from './chat-bubbles';

export function ChatCard() {
  const dictionary = useDictionary();
  const { support } = dictionary;
  const { view, recording, failed, start, say, startAgain } = useConversation();

  return (
    <Card
      title={support.chat}
      icon={<MessageCircleMore />}
      aside={
        recording ? (
          <RecordingLabel />
        ) : (
          view && (
            <button type="button" className={buttons.quiet} onClick={startAgain}>
              {support.startAgain}
            </button>
          )
        )
      }
      className={styles.card}
    >
      {recording && <RecordingProgress />}
      {view ? (
        <>
          <div className={styles.messages} aria-live="polite">
            {toBubbles(view, dictionary).map(({ from, text }, index) => (
              <p key={index} className={styles.bubble} data-from={from}>
                {text}
              </p>
            ))}
            <Status view={view} />
          </div>
          {view.phase === 'idle' && !view.needsAdvance && (
            <MessageForm key={view.timeline.length} submit={support.send} onSubmit={say} />
          )}
          {view.phase === 'awaiting_approval' && !recording && !view.serverStopped && <StaffLink />}
        </>
      ) : (
        <MessageForm
          key={support.sampleMessage}
          initial={support.sampleMessage}
          submit={support.start}
          onSubmit={start}
        />
      )}
      {failed && <p className={styles.failed}>{support.failed}</p>}
      {!recording && !view?.serverStopped && <DemoActions />}
    </Card>
  );
}

function MessageForm(props: {
  initial?: string;
  submit: string;
  onSubmit: (message: string) => void;
}) {
  const { support } = useDictionary();
  const [message, setMessage] = useState(props.initial ?? '');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    props.onSubmit(message);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.input}>
        <textarea
          rows={1}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={sendOnEnter}
          aria-label={support.yourMessage}
          placeholder={support.yourMessage}
          maxLength={500}
          required
          autoComplete="off"
        />
        <Pencil size={19} />
      </label>
      <button className={buttons.primary}>
        {props.submit}
        <ArrowRight size={21} />
      </button>
    </form>
  );
}

function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

function Status({ view }: { view: ConversationView }) {
  const { status } = useDictionary();

  if (view.serverStopped) return <StatusLine tone="rust" icon={<Zap />} text={status.stopped} />;
  switch (view.phase) {
    case 'working': {
      const step = agentSteps.find((name) => view.steps[name] === 'active');
      return <StatusLine tone="blue" icon={<Spinner />} text={status[step ?? 'answering']} />;
    }
    case 'awaiting_approval':
      return <StatusLine tone="blue" icon={<Clock />} text={status.waiting} />;
    case 'booked':
      return <StatusLine tone="green" icon={<Check />} text={status.booked} />;
    case 'refused':
      return <StatusLine tone="red" icon={<X />} text={status.refused} />;
    case 'handed_over':
      return <StatusLine tone="blue" icon={<UserRound />} text={status.handedOver} />;
    default:
      return null;
  }
}

function StatusLine({ tone, icon, text }: { tone: string; icon: ReactNode; text: string }) {
  return (
    <p className={styles.status} data-tone={tone}>
      {icon}
      {text}
    </p>
  );
}

function StaffLink() {
  const { nav } = useDictionary();
  return (
    <Link href={`/${useLanguage()}/staff`} className={buttons.primary}>
      {nav.staff}
      <ArrowRight size={21} />
    </Link>
  );
}

function DemoActions() {
  const { support } = useDictionary();
  const { view, trick, crash } = useConversation();

  return (
    <>
      <div className={styles.actions} data-started={view ? true : undefined}>
        <button type="button" onClick={trick}>
          <IconCircle tone="purple">
            <VenetianMask size={22} />
          </IconCircle>
          <span>
            <strong>{support.trick.title}</strong>
            {support.trick.text}
          </span>
          <ChevronRight size={18} />
        </button>
        <button type="button" onClick={crash}>
          <IconCircle tone="orange">
            <Zap size={22} />
          </IconCircle>
          <span>
            <strong>{support.crash.title}</strong>
            {support.crash.text}
          </span>
          <ChevronRight size={18} />
        </button>
      </div>
      {view?.phase === 'working' && (
        <button
          type="button"
          className={`${buttons.secondary} ${styles.crashOnPhones}`}
          onClick={crash}
        >
          {support.crash.title}
        </button>
      )}
    </>
  );
}

function RecordingLabel() {
  const { recording } = useDictionary();
  return (
    <span className={styles.recordingLabel}>
      <Pause size={15} strokeWidth={3} />
      {recording.label}
    </span>
  );
}

function RecordingProgress() {
  const dictionary = useDictionary();
  const { reason, progress } = useConversation().recording!;
  return (
    <div className={styles.recording}>
      {reason === 'limit_reached'
        ? dictionary.recording.limitReached
        : dictionary.recording.unavailable}
      <div className={styles.track}>
        <div style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}
