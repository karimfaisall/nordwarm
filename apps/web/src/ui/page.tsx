import type { ReactNode } from 'react';
import styles from './page.module.css';

interface PageProps {
  title?: string;
  intro?: ReactNode;
  /** Phones are small, so some pages do without the picture. */
  picture?: 'always' | 'not-on-phones';
  children: ReactNode;
}

/** The winter picture with the title, and cards that overlap its lower edge. */
export function Page({ title, intro, picture = 'always', children }: PageProps) {
  return (
    <main className={styles.page} data-picture={picture} data-untitled={!title || undefined}>
      <div className={styles.picture} />
      <div className={styles.inner}>
        {title && (
          <div className={styles.heading} data-intro={intro ? true : undefined}>
            <h1>{title}</h1>
            {intro}
          </div>
        )}
        {children}
      </div>
    </main>
  );
}
