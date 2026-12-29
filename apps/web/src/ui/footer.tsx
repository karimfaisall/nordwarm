'use client';

import { useDictionary } from '@/i18n/use-dictionary';
import styles from './footer.module.css';

export function Footer() {
  const { footer } = useDictionary();
  return (
    <footer className={styles.footer}>
      {footer.invented}{' '}
      <a href="https://github.com/karimfaisall/nordwarm" target="_blank" rel="noreferrer">
        {footer.code}
      </a>
    </footer>
  );
}
