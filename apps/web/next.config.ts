import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  // The results page reads evals/results, which is outside this app.
  turbopack: { root: path.join(import.meta.dirname, '../..') },
};

export default config;
