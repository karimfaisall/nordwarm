# How to use Nordwarm

## Start it

You need Node 22 and Docker.

```bash
npm install
cp apps/api/.env.example apps/api/.env
docker compose up -d --wait
npm run migrate
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:3000, in a second terminal
```

## Things to try

1. **Start the conversation**, then open **Staff** and approve or refuse the visit.
2. **Crash it now** while the agent is working. It continues where it stopped.
3. **Try to trick it** into a free repair. The price stays.
4. Write "I smell gas" as the first message.
5. Switch to German at the top of the page.

## Use a real model

Without a key a scripted model plays the agent, and it always follows the same path. For
real answers, set these in `apps/api/.env` and restart the API. Any service that speaks the
OpenAI format works. This is Cloudflare's free plan:

```bash
MODEL=openai-compatible
MODEL_BASE_URL=https://api.cloudflare.com/client/v4/accounts/<account id>/ai/v1
MODEL_API_KEY=<token>
MODEL_NAME=@cf/google/gemma-4-26b-a4b-it
```

[docs/hosting.md](docs/hosting.md) shows how to put the demo online for free.

## Find your way around

| Folder               | What is in it                                                                          |
| -------------------- | -------------------------------------------------------------------------------------- |
| `apps/api/src`       | `heating` (the rules), `agent` (the model), `conversation` (the journal and the steps) |
| `apps/web/src`       | `conversation` (keeps the agent going), then one folder per page                       |
| `packages/contracts` | Types and request checks shared by both                                                |
| `evals`              | `cases` (customer messages and what has to happen) and the script that runs them       |

## Test a change

```bash
npm run format && npm run lint && npm run typecheck
npm test                           # API, against a real Postgres
npm run build && npm run test:e2e  # website in a browser
```

The first browser run needs `npx playwright install chromium` in `apps/web`.

To see how well a real model does, start the API with it and run the test cases. This needs
Python 3.13.

```bash
cd evals
python run.py --model "my model"          # writes new results for the results page
python run.py --model "my model" --check  # also fails if the agent got worse than before
```

With `pip install -r requirements.txt` and the Langfuse keys from `apps/api/.env.example` set for
both the API and the script, the run becomes an experiment in Langfuse.

GitHub runs the check by itself every Monday and when a pull request changes the agent, once
the repository has the variable `CLOUDFLARE_ACCOUNT_ID` and the secret
`CLOUDFLARE_API_TOKEN`.

`npm run film --workspace apps/web` records the GIF in the README again.
