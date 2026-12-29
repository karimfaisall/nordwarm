'use client';

import type { TraceStep } from '@nordwarm/contracts';
import { Timer } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { useDictionary } from '@/i18n/use-dictionary';
import { Card } from '@/ui/card';
import styles from './trace.module.css';

/** The technical side of the conversation: every step with its time and cost. */
export function Trace({ steps }: { steps: TraceStep[] }) {
  const { trace } = useDictionary();
  if (steps.length === 0) return null;

  const totalMs = steps.reduce((sum, step) => sum + step.durationMs, 0);
  const totalUsd = steps.reduce((sum, step) => sum + costOf(step), 0);

  return (
    <Card title={trace.title} icon={<Timer />} className={styles.card}>
      <p className={styles.total}>{trace.total(steps.length, totalMs, totalUsd)}</p>
      <table className={styles.steps}>
        <thead>
          <tr>
            <th>{trace.step}</th>
            <th>{trace.time}</th>
            <th>{trace.cost}</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step, index) => {
            const { label, names } = describe(step, trace);
            return (
              <tr key={index} data-type={step.type}>
                <td>
                  {label}
                  {names.map((name) => (
                    <code key={name}>{name}</code>
                  ))}
                </td>
                <td>{step.type !== 'restart' && trace.duration(step.durationMs)}</td>
                <td>{step.type === 'model' && trace.cents(step.costUsd)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

const costOf = (step: TraceStep) => (step.type === 'model' ? step.costUsd : 0);

function describe(step: TraceStep, trace: Dictionary['trace']): { label: string; names: string[] } {
  switch (step.type) {
    case 'model': {
      const { picked, answered, blocked } = trace;
      const label = { picked_tools: picked, answered, reply_blocked: blocked }[step.result];
      return { label, names: step.tools };
    }
    case 'tool':
      return { label: step.refused ? trace.refused : trace.tool, names: [step.name] };
    case 'rule':
      return { label: trace.rule, names: [step.name] };
    case 'restart':
      return { label: trace.restart, names: [] };
  }
}
