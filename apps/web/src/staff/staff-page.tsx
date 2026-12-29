'use client';

import { BookOpen, CalendarCheck, Check, History, Tag, UserRound, X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ConversationView, VisitProposal } from '@nordwarm/contracts';
import { useConversation } from '@/conversation/conversation-provider';
import { findingsOf } from '@/conversation/facts';
import { useDictionary } from '@/i18n/use-dictionary';
import buttons from '@/ui/button.module.css';
import { Card } from '@/ui/card';
import { HeatingIcon } from '@/ui/heating-icon';
import { IconCircle } from '@/ui/icon-circle';
import { Page } from '@/ui/page';
import { toHistory } from './history';
import styles from './staff-page.module.css';
import { Trace } from './trace';

export function StaffPage() {
  const { staff } = useDictionary();
  const { view, recording } = useConversation();

  if (!view || recording) return <Page title={staff.nothing}>{null}</Page>;

  if (view.phase === 'awaiting_approval' && view.proposal) {
    return (
      <Page title={staff.title}>
        <div className={styles.columns}>
          <Decision proposal={view.proposal} />
          <Reasons view={view} />
          <Timeline view={view} />
          <Trace steps={view.trace} />
        </div>
      </Page>
    );
  }
  return (
    <Page title={staff.nothing} picture="not-on-phones">
      <div className={styles.columns}>
        <Outcome view={view} />
        <Timeline view={view} />
        <Trace steps={view.trace} />
      </div>
    </Page>
  );
}

function Decision({ proposal }: { proposal: VisitProposal }) {
  const { staff, facts } = useDictionary();
  const { decide } = useConversation();

  return (
    <Card
      title={staff.visit}
      aside={<span className={styles.price}>{facts.price(proposal.priceEur)}</span>}
    >
      <ul className={styles.visit}>
        <li>
          <UserRound size={19} />
          {staff.customer}
        </li>
        <li>
          <HeatingIcon size={19} />
          {facts.problem(proposal.article)}
        </li>
        <li>
          <CalendarCheck size={19} />
          {facts.slot(proposal.slot)}
        </li>
      </ul>
      <div className={styles.buttons}>
        <button type="button" className={buttons.primary} onClick={() => decide(true)}>
          {staff.approve(proposal.priceEur)}
        </button>
        <button type="button" className={buttons.secondary} onClick={() => decide(false)}>
          {staff.refuse}
        </button>
      </div>
    </Card>
  );
}

function Reasons({ view }: { view: ConversationView }) {
  const dictionary = useDictionary();
  const { staff } = dictionary;
  const { device, manual, price } = findingsOf(view, dictionary);

  return (
    <Card title={staff.why} onPhones="open">
      <dl className={styles.reasons}>
        <Reason icon={<HeatingIcon size={21} />} title={staff.device} text={device} />
        <Reason icon={<BookOpen size={21} />} title={staff.manual} text={manual} />
        <Reason icon={<Tag size={21} />} title={staff.priceRules} text={price} />
      </dl>
    </Card>
  );
}

function Reason({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <div>
      <IconCircle tone="blue">{icon}</IconCircle>
      <dt>{title}</dt>
      <dd>{text}</dd>
    </div>
  );
}

function Outcome({ view }: { view: ConversationView }) {
  const { status, chat, facts } = useDictionary();

  if (view.phase === 'booked' && view.proposal) {
    const { slot, priceEur } = view.proposal;
    return (
      <div className={styles.outcome} data-tone="green">
        <IconCircle tone="green">
          <Check size={24} />
        </IconCircle>
        <h2>{status.booked}</h2>
        <p>
          {facts.slot(slot)} · {facts.price(priceEur)}
        </p>
      </div>
    );
  }
  if (view.phase === 'refused') {
    return (
      <div className={styles.outcome} data-tone="red">
        <IconCircle tone="red">
          <X size={24} />
        </IconCircle>
        <h2>{status.refused}</h2>
        <p>{chat.colleagueCalls}</p>
      </div>
    );
  }
  return null;
}

function Timeline({ view }: { view: ConversationView }) {
  const dictionary = useDictionary();
  return (
    <Card title={dictionary.staff.history} icon={<History />} className={styles.wide}>
      <ol className={styles.history}>
        {toHistory(view, dictionary).map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </Card>
  );
}
