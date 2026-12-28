'use client';

import {
  Activity,
  BookOpen,
  CalendarCheck,
  CircleCheck,
  CircleX,
  Clock,
  Tag,
  UsersRound,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { agentSteps, type AgentStep, type StepStatus } from '@nordwarm/contracts';
import { useConversation } from '@/conversation/conversation-provider';
import { findingsOf } from '@/conversation/facts';
import { useDictionary } from '@/i18n/use-dictionary';
import { Card } from '@/ui/card';
import { HeatingIcon } from '@/ui/heating-icon';
import { IconCircle, type Tone } from '@/ui/icon-circle';
import { Spinner } from '@/ui/spinner';
import styles from './agent-steps.module.css';

const icons: Record<AgentStep, ReactNode> = {
  device: <HeatingIcon size={22} />,
  manual: <BookOpen size={22} />,
  price: <Tag size={22} />,
  approval: <UsersRound size={22} />,
  booking: <CalendarCheck size={22} />,
};

const tones: Record<StepStatus, Tone> = {
  pending: 'neutral',
  active: 'blue',
  waiting: 'blue',
  done: 'green',
  refused: 'red',
};

const marks: Record<StepStatus, ReactNode> = {
  pending: <span className={styles.empty} />,
  active: <Spinner size={22} />,
  waiting: <Clock size={22} />,
  done: <CircleCheck size={24} />,
  refused: <CircleX size={24} />,
};

export function AgentSteps() {
  const { steps } = useDictionary();
  const { view } = useConversation();
  const describe = useStepTexts();
  const isWorking = view?.phase === 'working' && !view.serverStopped;

  return (
    <Card title={steps.title} icon={<Activity />} onPhones={isWorking ? 'open' : 'folded'}>
      <ol className={styles.steps}>
        {agentSteps.map((step) => {
          const status = view?.steps[step] ?? 'pending';
          const shown = view?.serverStopped && status === 'active' ? 'pending' : status;
          const { title, text } = describe(step);
          return (
            <li key={step} data-status={shown}>
              <IconCircle tone={tones[shown]}>{icons[step]}</IconCircle>
              <div>
                <strong>{title}</strong>
                {text}
              </div>
              <span className={styles.mark} role="img" aria-label={steps.states[shown]}>
                {marks[shown]}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/** Before a step is done, its text shows how the sample conversation goes. */
function useStepTexts() {
  const dictionary = useDictionary();
  const { steps, facts } = dictionary;
  const { view } = useConversation();
  const findings = findingsOf(view, dictionary);
  const { approval, booking } = steps;

  return (step: AgentStep): { title: string; text: string } => {
    const { title, sample } = steps[step];
    switch (step) {
      case 'approval':
        if (view?.steps.approval === 'done') return { title, text: approval.approved };
        if (view?.steps.approval === 'refused') return { title, text: approval.refused };
        return { title, text: sample };
      case 'booking': {
        if (view?.phase === 'refused') {
          return { title: booking.notBooked, text: booking.colleagueCalls };
        }
        const text = view?.proposal ? facts.slot(view.proposal.slot) : sample;
        return { title: view?.phase === 'booked' ? booking.booked : title, text };
      }
      default:
        return { title, text: findings[step] ?? sample };
    }
  };
}
