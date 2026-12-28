'use client';

import type { Language } from '@nordwarm/contracts';
import { ChartColumn, ChevronDown, Globe, MessageCircleMore, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useConversation } from '@/conversation/conversation-provider';
import { dictionaries, languages } from '@/i18n';
import { useDictionary, useLanguage } from '@/i18n/use-dictionary';
import styles from './header.module.css';

export function Header() {
  const language = useLanguage();
  const { nav } = useDictionary();
  const { view, recording } = useConversation();
  const pathname = usePathname();

  const waiting = view?.phase === 'awaiting_approval' && !recording ? 1 : 0;
  const pages = [
    { href: `/${language}`, label: nav.support, icon: MessageCircleMore, badge: 0 },
    { href: `/${language}/staff`, label: nav.staff, icon: UsersRound, badge: waiting },
    { href: `/${language}/results`, label: nav.results, icon: ChartColumn, badge: 0 },
  ];

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href={`/${language}`} className={styles.wordmark}>
          Nordwarm
        </Link>
        <nav className={styles.nav}>
          {pages.map(({ href, label, icon: Icon, badge }) => (
            <Link
              key={href}
              href={href}
              className={styles.link}
              aria-current={pathname === href ? 'page' : undefined}
            >
              <Icon size={20} />
              {label}
              {badge > 0 && <span className={styles.badge}>{badge}</span>}
            </Link>
          ))}
        </nav>
        <LanguageSelect />
      </div>
    </header>
  );
}

function LanguageSelect() {
  const language = useLanguage();
  const { language: label } = useDictionary();
  const pathname = usePathname();
  const router = useRouter();

  const switchTo = (next: Language) => router.push(pathname.replace(`/${language}`, `/${next}`));

  return (
    <label className={styles.language}>
      <Globe size={19} />
      <select
        aria-label={label}
        value={language}
        onChange={(event) => switchTo(event.target.value as Language)}
      >
        {languages.map((option) => (
          <option key={option} value={option}>
            {dictionaries[option].languageName}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}
