'use client';

import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import styles from './card.module.css';

interface CardProps {
  title?: string;
  icon?: ReactNode;
  /** Shown at the end of the title row. */
  aside?: ReactNode;
  /** Makes the card foldable on phones. Larger screens always show everything. */
  onPhones?: 'open' | 'folded';
  className?: string;
  children: ReactNode;
}

export function Card({ title, icon, aside, onPhones, className, children }: CardProps) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const isOpen = chosen ?? onPhones !== 'folded';

  return (
    <section className={`${styles.card} ${className ?? ''}`} data-folded={!isOpen || undefined}>
      {title && (
        <div className={styles.header}>
          {icon}
          <h2>{title}</h2>
          {aside && <div className={styles.aside}>{aside}</div>}
          {onPhones && (
            <button
              type="button"
              className={styles.toggle}
              aria-label={title}
              aria-expanded={isOpen}
              onClick={() => setChosen(!isOpen)}
            >
              <ChevronDown size={20} />
            </button>
          )}
        </div>
      )}
      <div className={styles.body}>{children}</div>
    </section>
  );
}
