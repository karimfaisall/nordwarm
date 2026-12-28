# 1. A journal in Postgres instead of a workflow engine

Temporal, Inngest or DBOS would give durable steps out of the box. For one short workflow
they would add a service to run and pay for, and hide the part this project is about.

So each conversation has an append-only journal. A step reads it, does one thing and adds
rows. The primary key `(conversation_id, seq)` stops two writers from adding the same row,
and a lease keeps two servers from paying for the same model call.

The price: a step can run twice if the server dies after calling the model and before
saving. That costs a fraction of a cent here. A step with an effect outside this database,
such as an email, would need an idempotency key first.

With several workflows, or timers that run for days, an engine is the better choice.
