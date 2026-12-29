'use client';

import { TriangleAlert } from 'lucide-react';
import { useConversation } from '@/conversation/conversation-provider';
import { useDictionary } from '@/i18n/use-dictionary';
import { IconCircle } from '@/ui/icon-circle';
import { Page } from '@/ui/page';
import { AgentSteps } from './agent-steps';
import { ChatCard } from './chat-card';
import { HeatingCard } from './heating-card';
import { StartAgainButton } from './start-again-button';
import styles from './support-page.module.css';

export function SupportPage() {
  const { support } = useDictionary();
  const { view } = useConversation();

  if (view?.phase === 'emergency') return <GasAlarm />;

  return (
    <Page
      title={support.title}
      picture={view ? 'not-on-phones' : 'always'}
      intro={
        <div className={styles.intro}>
          <p>{support.intro}</p>
          <p>{support.introShort}</p>
        </div>
      }
    >
      <div className={styles.columns}>
        <ChatCard />
        <AgentSteps />
        <HeatingCard />
      </div>
    </Page>
  );
}

function GasAlarm() {
  const { gas } = useDictionary();

  return (
    <Page picture="not-on-phones">
      <div className={styles.alarm} role="alert">
        <IconCircle tone="red">
          <TriangleAlert size={30} />
        </IconCircle>
        <p className={styles.alarmTitle}>{gas.title}</p>
        <h1>{gas.leave}</h1>
        <p className={styles.alarmCall}>{gas.call}</p>
      </div>
      <div className={styles.back}>
        <StartAgainButton />
      </div>
    </Page>
  );
}
