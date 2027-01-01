# Hosting

The demo fits into three free plans: Vercel for the website and the API, Neon for Postgres,
and Cloudflare Workers AI for the model.

1. **Neon:** create a database in Frankfurt and copy its pooled connection string. Create
   the tables from your computer with the direct one:
   `DATABASE_URL="<direct connection string>" npm run migrate`
2. **Cloudflare:** create an API token that may only use Workers AI.
3. **Vercel, API:** import the repository with the root directory `apps/api`. The framework
   and the region are set in `apps/api/vercel.json`.

   | Variable                      | Value                                                              |
   | ----------------------------- | ------------------------------------------------------------------ |
   | `DATABASE_URL`                | pooled connection string                                           |
   | `MODEL`                       | `openai-compatible`                                                |
   | `MODEL_BASE_URL`              | `https://api.cloudflare.com/client/v4/accounts/<account id>/ai/v1` |
   | `MODEL_API_KEY`               | Cloudflare token                                                   |
   | `MODEL_NAME`                  | `@cf/google/gemma-4-26b-a4b-it`                                    |
   | `MODEL_DAILY_UNITS`           | `5000`, or how much of the 10,000 free units a day it may use      |
   | `VISITOR_DAILY_CONVERSATIONS` | `10`                                                               |
   | `WEBSITE_KEY`                 | a long random text, such as from `openssl rand -hex 32`            |

4. **Vercel, website:** import the same repository again with the root directory `apps/web`.
   Set `API_URL` to the address of the API and `WEBSITE_KEY` to the same text as above.

When the free allowance for the model runs out, visitors see the recorded conversation.

## Langfuse (optional)

The free plan covers 50,000 units a month, enough for about 4,000 answers. Create a project in the
EU region and an API key pair in its settings.

- **Test runs:** add the public key as the variable `LANGFUSE_PUBLIC_KEY` and the secret key as the
  secret `LANGFUSE_SECRET_KEY` in the settings of the GitHub repository.
- **Online demo:** add both to the API project on Vercel, and `LANGFUSE_TRACING_ENVIRONMENT` with
  the value `production`.
