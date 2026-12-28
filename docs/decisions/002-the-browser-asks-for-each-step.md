# 2. The browser asks for each step

`POST /conversations/:id/advance` does at most one step and returns the new state. The
website repeats it while `needsAdvance` is true.

A background worker would finish conversations without a visitor watching. It also has to
run all day, which free hosting does not offer, and it would need polling or a socket to
show progress. Here every step is an ordinary short request, and the visitor sees each one
as it is saved.

Nothing in the steps knows who asked. A worker that calls `advance` for open conversations
could be added without changing them.
