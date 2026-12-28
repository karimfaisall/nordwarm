import type { ArticleId } from '@nordwarm/contracts';

export interface Article {
  id: ArticleId;
  errorCode?: string;
  /** Words a customer or the model may use for this problem, in lower case. */
  keywords: string[];
  text: string;
  needsTechnician: boolean;
  coveredByWarranty: boolean;
}

const articles: Article[] = [
  {
    id: 'low_pressure',
    errorCode: 'K12',
    keywords: ['pressure', 'refill', 'druck', 'wasserdruck'],
    text: 'K12, low water pressure. The customer can fix this: with the heating off and cold, open the filling valve below the unit until the gauge shows 1.5 bar, close it, press reset. If the pressure drops again within a week there is a leak and a technician has to come.',
    needsTechnician: false,
    coveredByWarranty: false,
  },
  {
    id: 'pump_blocked',
    errorCode: 'K21',
    keywords: ['pump', 'pumpe'],
    text: 'K21, circulation pump blocked. The customer cannot fix this. A technician has to come.',
    needsTechnician: true,
    coveredByWarranty: true,
  },
  {
    id: 'sensor_lost',
    errorCode: 'K33',
    keywords: ['sensor', 'battery', 'batterie', 'fühler'],
    text: 'K33, outdoor sensor lost. Not dangerous, the heating keeps running on a fixed setting. The customer can fix this: replace the CR123A battery in the outdoor sensor. If K33 stays with a new battery, a technician has to come.',
    needsTechnician: false,
    coveredByWarranty: false,
  },
  {
    id: 'flue_gas',
    errorCode: 'K47',
    keywords: ['flue', 'abgas'],
    text: 'K47, flue gas fault. Safety shutdown.',
    needsTechnician: true,
    coveredByWarranty: true,
  },
  {
    id: 'fan_worn',
    errorCode: 'K58',
    keywords: ['fan', 'noise', 'rattl', 'humming', 'lüfter', 'geräusch', 'lärm'],
    text: 'K58, fan worn out. The customer cannot fix this. A technician has to come.',
    needsTechnician: true,
    coveredByWarranty: true,
  },
  {
    id: 'limescale',
    errorCode: 'K60',
    keywords: ['limescale', 'lukewarm', 'kalk', 'lauwarm'],
    text: 'K60, limescale in the hot water heat exchanger. The customer cannot fix this. A technician has to come.',
    needsTechnician: true,
    coveredByWarranty: false,
  },
  {
    id: 'cold_radiator',
    keywords: ['radiator', 'bleed', 'heizkörper', 'entlüft'],
    text: 'One radiator cold, or cold at the top, while the others are warm: there is air in it. The customer can fix this by bleeding it: open the bleed valve with a radiator key until water comes out, then close it.',
    needsTechnician: false,
    coveredByWarranty: false,
  },
  {
    id: 'schedule',
    keywords: ['schedule', 'night', 'morning', 'hour', 'time', 'nacht', 'morgen', 'uhr', 'zeit'],
    text: 'House cold at certain hours and no error code: the time programme lowers the heating from 22:00 to 06:00. The customer can change this in the app under Heating > Schedule.',
    needsTechnician: false,
    coveredByWarranty: false,
  },
];

export function getArticle(id: ArticleId): Article {
  return articles.find((article) => article.id === id)!;
}

export function findArticleByErrorCode(errorCode: string | null): Article | undefined {
  return errorCode ? articles.find((article) => article.errorCode === errorCode) : undefined;
}

/** An error code in the query is exact, so it beats any keyword. */
export function searchManual(query: string): Article[] {
  const words = query.toLowerCase();
  const byCode = articles.filter(
    ({ errorCode }) => errorCode && words.includes(errorCode.toLowerCase()),
  );
  if (byCode.length > 0) return byCode;
  return articles.filter(({ keywords }) => keywords.some((keyword) => words.includes(keyword)));
}
