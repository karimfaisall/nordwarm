import type { ReactNode } from 'react';
import styles from './icon-circle.module.css';

export type Tone = 'neutral' | 'blue' | 'green' | 'red' | 'orange' | 'purple';

export function IconCircle({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={styles.circle} data-tone={tone}>
      {children}
    </span>
  );
}
