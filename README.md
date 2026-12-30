# What is language?

A static browser app: no build step, no backend, nothing stored. Serve this folder and open `index.html`.

- `engine.js`: the language model (learners, pattern score, listener model, message and chain link formats). No page code, so it also runs in Node.
- `notes.js`: field notes, each with its evidence status and sources.
- `app.js`, `style.css`, `base.css`: the five parts of the app.

A chain link (`#c=`) carries every person's version of the language, so nothing is stored. A message link (`#m=`) carries one word and its examples.

The simulated learners are a simplified model written for this app, inspired by Kirby, Cornish and Smith (2008). They are not a replication of it.
