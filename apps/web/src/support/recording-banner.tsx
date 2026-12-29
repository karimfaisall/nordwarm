'use client';

import { Pause } from 'lucide-react';
import { useConversation } from '@/conversation/conversation-provider';
import { useDictionary } from '@/i18n/use-dictionary';
import styles from './recording-banner.module.css';

export function RecordingLabel() {
  const { recording } = useDictionary();
  return (
    <span className={styles.recordingLabel}>
      <Pause size={15} strokeWidth={3} />
      {recording.label}
    </span>
  );
}

export function RecordingProgress() {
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
