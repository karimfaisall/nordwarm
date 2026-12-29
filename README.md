# Nordwarm

An AI support agent that asks before it spends money.

**[Try the demo](https://nordwarm.karimfaisal.com)** in English or German.

A customer writes that the heating is off. The agent reads the device, searches the manual
and works out what a technician visit costs. Then it stops until a person approves the
visit.

![A conversation that survives a crash, waits for approval and ends in a booking](docs/demo.gif)

- **People approve, code sets the price.** The model picks tools and explains fixes. It
  never decides on prices, warranty or bookings.
- **A crash loses one step at most.** Every fact is saved as it happens, so another server
  continues where the last one stopped, and nothing is booked twice.
- **Gas alarms skip the model.** A message about a gas smell brings up the warning at once.
- **Tested like the rest of the code.** 50 customer messages in English and German check
  what the agent does, and a change that makes it worse fails on GitHub.

Nordwarm is a made-up company with made-up devices, error codes and prices.

## How it works

```mermaid
flowchart LR
  browser[Next.js website] -- "one step per request" --> api[NestJS API]
  api -- "facts" --> journal[(Postgres journal)]
  api -- "what next?" --> model[Language model]
  evals[Python test cases] --> api
```

[How it works](docs/how-it-works.md) explains the parts and their limits, and
[decisions](docs/decisions) says why they are built this way.

## Results

Gemma 4 26B on a local machine:

| Test cases                                 | Right    |
| ------------------------------------------ | -------- |
| 30 known while building the agent          | 30 of 30 |
| 20 new ones, written after it was finished | 19 of 20 |
| Free repairs given away                    | 0        |

The miss was a customer who wrote about "rotten eggs" instead of gas. The alarm knows those
words now. Every answer is in [evals/results](evals/results).

## Run it yourself

You need Node 22 and Docker, but no API key.

```bash
npm install
cp apps/api/.env.example apps/api/.env
docker compose up -d --wait
npm run migrate
npm run dev:api
npm run dev:web     # in a second terminal
```

Then open http://localhost:3000. [CONTRIBUTING.md](CONTRIBUTING.md) shows what to try, how
to connect a real model and how to run the tests.
