# How it works

**The journal is the only state.** Every fact (what the device reported, the price, staff
said yes) is one row that never changes. [`replay`](../apps/api/src/conversation/state.ts) turns
the rows into the current state, and [`nextStep`](../apps/api/src/conversation/next-step.ts)
decides from that state alone what happens next. Both are plain functions without I/O.

**A crash loses one step at most.** A server takes a lease on a conversation before each
step and gives it back in the same transaction that saves the result. If the server dies,
the lease runs out and the next request repeats only the unfinished step. A database index
allows one booking per conversation, whatever the code does.
[`crash.spec.ts`](../apps/api/test/crash.spec.ts) proves it by killing a real process in the
middle of a model call.

**The model talks, code makes the promises.** The model picks tools and explains fixes.
It never sees the warranty, and no tool accepts a price. Prices, approvals and bookings
are recorded as facts and worded by the website. If the model writes about them in its own
words anyway, [the reply is not sent](../apps/api/src/agent/reply-guard.ts).

**Gas is not a question for a model.** A message about a gas smell raises the alarm
before any model call, even when the daily budget is used up. It also interrupts an agent
that is still working, and works in a conversation that has ended.

**Every step leaves a trace.** The journal also keeps how long each step took and what the
model call cost. The staff page lists them under "How the agent worked", including answers
that were blocked and tools that were refused. With two keys set, each finished turn also goes
to [Langfuse](https://langfuse.com), and so does every run of the test cases.

The reasons behind the bigger choices are in [decisions](decisions).

## Known limits

- The browser asks for each step. If the visitor closes the page, the agent waits until
  the conversation is opened again.
- There is no login. Whoever has the conversation id can act as customer and as staff,
  which is fine for a demo with invented customers and nothing else.
- The reply guard looks for words. It can block a harmless sentence, and a promise in
  unusual words could slip through. It could still not change a price or a booking.
- The limit per visitor counts addresses. Colleagues behind one office address share it, and
  someone who changes addresses gets around it. The daily budget still holds then.
- Visitors' messages reach Langfuse if it is connected. Email addresses and phone numbers are
  replaced first, but names and streets are not.
- The daily budget is checked before every model call, but calls that run at the same moment
  don't see each other, so the total can end a few calls over it. When it runs out during a
  conversation, a colleague takes over.
