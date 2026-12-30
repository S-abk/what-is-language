# What is language?

A static browser app: no build step, no backend, nothing stored. Serve this folder and open `index.html`.

- `engine.js`: the language model (learners, pattern score, listener model, message format). No page code, so it also runs in Node.
- `notes.js`: field notes, each with its evidence status and sources.
- `app.js`, `style.css`, `base.css`: the five parts of the app.

The learners are a simplified model written for this app, inspired by Kirby, Cornish and Smith (2008). They are not a replication of it.
