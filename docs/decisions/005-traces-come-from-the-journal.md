# 5. Traces come from the journal

Langfuse shows what the agent did, what each model call cost and how a test run compares with
the one before. Its SDK usually wraps the code while it runs. Here every step is its own
request and may run on another server, so no process sees a whole turn.

The journal does. When a turn ends, `describeTurn` reads it back and sends it as one trace, with
the recorded times. A turn that survived a crash is complete in Langfuse too, the steps
contain no tracing code, and each turn is sent once because the journal saves each step once.

The price: a turn that never ends, because the visitor left or the model did not answer, is not
sent. The last step of a turn also waits for Langfuse, for three seconds at most, because free
hosting stops a server once it has answered.
