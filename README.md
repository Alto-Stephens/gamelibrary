My React app is the Midnight Arcade homepage and catalog. The home page's
**Arcade Game Catalog** loads the games from
`https://midnightarcade-backend.onrender.com/api/games`. Each catalog card
opens a details dialog. The **Share a Classic** form validates the game fields
before posting to the same endpoint, then adds a successful response to the
visible list without reloading.

The backend source is at
`https://github.com/Alto-Stephens/midnightarcade_backend`; its GET and POST
routes use an in-memory list, so newly added games reset when the server
restarts.