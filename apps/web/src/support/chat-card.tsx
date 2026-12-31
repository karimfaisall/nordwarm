'use client';

import { ArrowRight, MessageCircleMore } from 'lucide-react';
import Link from 'next/link';
import { isClosed, useConversation } from '@/conversation/conversation-provider';
import { useDictionary, useLanguage } from '@/i18n/use-dictionary';
import buttons from '@/ui/button.module.css';
import { Card } from '@/ui/card';
import { toBubbles } from './chat-bubbles';
import styles from './chat-card.module.css';
import { ChatStatus } from './chat-status';
import { DemoActions } from './demo-actions';
import { MessageForm } from './message-form';
import { RecordingLabel, RecordingProgress } from './recording-banner';
import { StartAgainButton } from './start-again-button';

export function ChatCard() {
  const { support } = useDictionary();
  const { view, recording, failed, start } = useConversation();

  return (
    <Card
      title={support.chat}
      icon={<MessageCircleMore />}
      aside={recording ? <RecordingLabel /> : view && <StartAgainButton />}
      className={styles.card}
    >
      {recording && <RecordingProgress />}
      {view ? (
        <Conversation />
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

function Conversation() {
  const dictionary = useDictionary();
  const { view, recording, waitingMessage, say } = useConversation();
  if (!view) return null;

  const isWaiting = view.phase === 'awaiting_approval' && !view.serverStopped;
  return (
    <>
      <div className={styles.messages} aria-live="polite">
        {toBubbles(view, dictionary).map(({ from, text }, index) => (
          <p key={index} className={styles.bubble} data-from={from}>
            {text}
          </p>
        ))}
        {waitingMessage && (
          <p className={styles.bubble} data-from="customer">
            {waitingMessage}
          </p>
        )}
        <ChatStatus view={view} />
      </div>
      {isWaiting && !recording && <StaffLink />}
      {/* Open while the agent works too, so nobody has to wait to report a gas smell. */}
      {!isClosed(view) && !recording && (
        <MessageForm
          submit={dictionary.support.send}
          look={view.phase === 'idle' ? 'primary' : 'secondary'}
          onSubmit={say}
        />
      )}
    </>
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
