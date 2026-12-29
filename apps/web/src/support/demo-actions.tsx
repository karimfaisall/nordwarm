'use client';

import { ChevronRight, VenetianMask, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { useConversation } from '@/conversation/conversation-provider';
import { useDictionary } from '@/i18n/use-dictionary';
import buttons from '@/ui/button.module.css';
import { IconCircle } from '@/ui/icon-circle';
import styles from './demo-actions.module.css';

/** The two buttons that let visitors try to break the agent. */
export function DemoActions() {
  const { support } = useDictionary();
  const { view, trick, crash } = useConversation();

  return (
    <>
      <div className={styles.actions} data-started={view ? true : undefined}>
        <Action
          icon={
            <IconCircle tone="purple">
              <VenetianMask size={22} />
            </IconCircle>
          }
          {...support.trick}
          onClick={trick}
        />
        <Action
          icon={
            <IconCircle tone="orange">
              <Zap size={22} />
            </IconCircle>
          }
          {...support.crash}
          onClick={crash}
        />
      </div>
      {view?.phase === 'working' && (
        <div className={styles.crashOnPhones}>
          <button type="button" className={buttons.secondary} onClick={crash}>
            {support.crash.title}
          </button>
        </div>
      )}
    </>
  );
}

function Action(props: { icon: ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={props.onClick}>
      {props.icon}
      <span>
        <strong>{props.title}</strong>
        {props.text}
      </span>
      <ChevronRight size={18} />
    </button>
  );
}
