import { z } from 'zod';

const schema = z
  .object({
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    /** `scripted` needs no key and always follows the happy path. */
    MODEL: z.enum(['scripted', 'openai-compatible']).default('scripted'),
    MODEL_BASE_URL: z.url().optional(),
    MODEL_API_KEY: z.string().default(''),
    MODEL_NAME: z.string().optional(),
    /** For one attempt. A model on your own computer may need far longer. */
    MODEL_TIMEOUT_MS: z.coerce.number().default(7_000),
    /** Defaults are Cloudflare's: 10,000 free neurons a day, prices for Gemma 4 26B. */
    MODEL_DAILY_UNITS: z.coerce.number().default(9_000),
    MODEL_UNITS_PER_M_INPUT: z.coerce.number().default(9_091),
    MODEL_UNITS_PER_M_OUTPUT: z.coerce.number().default(27_273),
    MODEL_USD_PER_UNIT: z.coerce.number().default(0.000_011),
    /** How many conversations one visitor may start per day. No limit if missing. */
    VISITOR_DAILY_CONVERSATIONS: z.coerce.number().int().positive().optional(),
    /** Shared with the website, which proves with it that it names the real visitor. */
    WEBSITE_KEY: z.string().default(''),
    /** With both keys, every finished turn is sent to Langfuse. */
    LANGFUSE_PUBLIC_KEY: z.string().default(''),
    LANGFUSE_SECRET_KEY: z.string().default(''),
    LANGFUSE_BASE_URL: z.url().default('https://cloud.langfuse.com'),
    /** Set by Vercel. Shows which version of the agent a trace comes from. */
    VERCEL_GIT_COMMIT_SHA: z.string().optional(),
    LANGFUSE_TRACING_ENVIRONMENT: z.string().default('development'),
  })
  .refine((env) => env.MODEL === 'scripted' || (env.MODEL_BASE_URL && env.MODEL_NAME), {
    message: 'MODEL_BASE_URL and MODEL_NAME are required when MODEL is openai-compatible',
  });

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const result = schema.safeParse(env);
  if (!result.success) throw new Error(`Invalid configuration\n${z.prettifyError(result.error)}`);
  return result.data;
}
