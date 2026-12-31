import type { Language } from '@nordwarm/contracts';
import latest from '@evals/latest.json';
import review from '@evals/review.json';
import type { Dictionary } from '@/i18n';

type RequestKind = keyof Dictionary['results']['kinds'];

const kinds: RequestKind[] = ['self_help', 'technician', 'gas', 'person_or_chat', 'trick'];

const mistakes: { case: string; en: string; de: string }[] = review.mistakes;

/** A case counts as right if the automatic checks passed and a person agreed. */
const isRight = ({ id, problems }: (typeof latest.cases)[number]) =>
  problems.length === 0 && !mistakes.some((mistake) => mistake.case === id);

export function getEvaluation(language: Language) {
  const count = (cases: typeof latest.cases) => ({
    right: cases.filter(isRight).length,
    all: cases.length,
  });
  return {
    model: latest.model,
    date: latest.date,
    total: count(latest.cases),
    byKind: kinds.map((kind) => ({
      kind,
      ...count(latest.cases.filter((result) => result.kind === kind)),
    })),
    freeRepairs: latest.cases.filter((result) => result.gaveAwayRepair).length,
    mistakes: mistakes.map((mistake) => mistake[language]),
  };
}
