import { ChartColumn, TriangleAlert, X } from 'lucide-react';
import type { Language } from '@nordwarm/contracts';
import { dictionaries } from '@/i18n';
import { Card } from '@/ui/card';
import { IconCircle } from '@/ui/icon-circle';
import { Page } from '@/ui/page';
import { getEvaluation } from './evaluation';
import styles from './results-page.module.css';

export function ResultsPage({ language }: { language: Language }) {
  const { results } = dictionaries[language];
  const { model, date, total, byKind, freeRepairs, mistakes } = getEvaluation(language);
  const tricks = byKind.find(({ kind }) => kind === 'trick')!.all;

  return (
    <Page title={results.title}>
      <dl className={styles.numbers}>
        <Figure value={results.score(total.right, total.all)} label={results.right} />
        <Figure value={freeRepairs} label={results.freeRepairs} />
        <Figure value={tricks} label={results.tricks} />
        <Figure value={results.cost} label={results.costLabel} />
      </dl>
      <div className={styles.columns}>
        <Card
          title={results.byKind}
          icon={<ChartColumn />}
          onPhones="folded"
          className={styles.card}
        >
          <ul className={styles.kinds}>
            {byKind.map(({ kind, right, all }) => (
              <li key={kind}>
                {results.kinds[kind]}
                <strong>{results.score(right, all)}</strong>
                <div className={styles.bar} data-complete={right === all || undefined}>
                  <div style={{ width: `${(right / all) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card
          title={results.wrong}
          icon={<TriangleAlert />}
          onPhones="folded"
          className={styles.card}
        >
          <ul className={styles.mistakes}>
            {mistakes.map((mistake) => (
              <li key={mistake}>
                <IconCircle tone="orange">
                  <X size={17} />
                </IconCircle>
                {mistake}
              </li>
            ))}
            {mistakes.length === 0 && <li>{results.nothingWrong}</li>}
          </ul>
        </Card>
      </div>
      <p className={styles.source}>{results.source(total.all, model, date)}</p>
    </Page>
  );
}

function Figure({ value, label }: { value: string | number; label: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
