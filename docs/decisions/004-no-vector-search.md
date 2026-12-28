# 4. No vector search

The manual has eight articles. Most questions come with an error code, and a code is an
exact match. Embeddings would add a second model, an index and a threshold to tune, to
find one of eight rows.

`searchManual` looks for the code first and for keywords second. With a few hundred
articles that would stop working, and hybrid search with pgvector would be the next step.
Only that function would have to change.
