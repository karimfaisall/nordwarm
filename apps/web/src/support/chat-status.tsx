'use client';

import { Check, Clock, UserRound, X, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { agentSteps, type ConversationView } from '@nordwarm/contracts';
import { useDictionary } from '@/i18n/use-dictionary';
import { Spinner } from '@/ui/spinner';
import styles from './chat-status.module.css';

export function ChatStatus({ view }: { view: ConversationView }) {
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

function StatusLine({
  tone,
  icon,
  text,
}: {
  tone: 'blue' | 'green' | 'red' | 'rust';
  icon: ReactNode;
  text: string;
}) {
  return (
    <p className={styles.status} data-tone={tone}>
      {icon}
      {text}
    </p>
  );
}
