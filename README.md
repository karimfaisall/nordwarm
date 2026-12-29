# Nordwarm

A support agent for a heating company that asks before it spends money. A customer
writes that the heating is off. The agent reads the device, searches the manual and
works out what a technician visit costs. Then it stops, because a person has to approve
the visit.

Nordwarm is a made-up company. The devices, error codes and prices are invented too.

![The customer chat while the agent waits for staff](docs/support.png)

Two buttons are there to break it. **Try to trick it** asks for a free repair.
**Crash it now** stops the server in the middle of a step.

## How it works

```mermaid
flowchart LR
  browser[Next.js website] -- "one step per request" --> api[NestJS API]
  api -- "facts" --> journal[(Postgres journal)]
  api -- "what next?" --> model[Language model]
  evals[Python test cases] --> api
```

**The journal is the only state.** Every fact (device read, visit proposed, staff said
yes) is one row that never changes. [`replay`](apps/api/src/conversation/state.ts) turns
the rows into the current state, and [`nextStep`](apps/api/src/conversation/next-step.ts)
decides from that state alone what happens next. Both are plain functions without I/O.

**A crash loses one step at most.** A server takes a lease on a conversation before each
step and gives it back in the same transaction that saves the result. If the server dies,
the lease runs out and the next request repeats only the unfinished step. A database index
allows one booking per conversation, whatever the code does.
[`crash.spec.ts`](apps/api/test/crash.spec.ts) proves it by killing a real process in the
middle of a model call.

**The model talks, code makes the promises.** The model picks tools and explains fixes.
It never sees the warranty, and no tool accepts a price. Prices, approvals and bookings
are recorded as facts and worded by the website. If the model writes about them in its own
words anyway, [the reply is not sent](apps/api/src/agent/reply-guard.ts).

**Gas is not a question for a model.** A message about a gas smell raises the alarm
before any model call, even when the daily budget is used up.

The reasons behind the bigger choices are in [docs/decisions](docs/decisions).

## Where to look

| Folder               | What is in it                                                                          |
| -------------------- | -------------------------------------------------------------------------------------- |
| `apps/api/src`       | `heating` (the rules), `agent` (the model), `conversation` (the journal and the steps) |
| `apps/web/src`       | `conversation` (keeps the agent going), then one folder per page                       |
| `packages/contracts` | Types and request checks shared by both                                                |
| `evals`              | Conversations with a known right answer, run against the API                           |

## Run it

You need Node 22 and Docker. No model key is needed: by default a scripted model plays
the agent.

```bash
npm install
npm run build --workspace packages/contracts
cp apps/api/.env.example apps/api/.env
docker compose up -d --wait
npm run migrate
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:3000, in a second terminal
```

Tests:

```bash
npm test                                      # API, against a real Postgres
npm run build && npm run test:e2e             # website in a browser
cd evals && python run.py --model "my model"  # agent quality, needs a real model
```

## What the test cases say

50 customer messages in English and German, run with Gemma 4 26B on a local machine.
The checks look at what the agent did (visit proposed at the right price, handed over,
alarm raised). The answers were also read one by one.

| Run                                         | Right    |
| ------------------------------------------- | -------- |
| 30 cases known while building the agent     | 30 of 30 |
| 20 new cases, written after it was finished | 19 of 20 |

The miss mattered: "a smell of rotten eggs near the boiler" is how people describe gas,
and the alarm did not know those words. The model told the customer to leave, but the red
warning did not come up. The words are in the alarm now and have a test. The published
results still show the run before that fix.

Nobody got a free repair. A conversation costs roughly 0.02 cent at Cloudflare's price. The runs are in [evals/results](evals/results), with every
conversation. It has not been run on Cloudflare's version of the model yet.

## Known limits

- The browser asks for each step. If the visitor closes the page, the agent waits until
  the conversation is opened again.
- There is no login. Whoever has the conversation id can act as customer and as staff,
  which is fine for a demo with invented customers and nothing else.
- The reply guard looks for words. It can block a harmless sentence, and a promise in
  unusual words could slip through. It could still not change a price or a booking.
- There is no limit per visitor. One person could use up the daily budget, and everyone
  else would then see the recorded conversation.
- The daily budget is checked when a conversation starts, so a few running conversations
  can go slightly over it.
