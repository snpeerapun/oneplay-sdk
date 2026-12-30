# Rules for AI assistants

Read [README.md](README.md) first, then [docs/publish-api.md](docs/publish-api.md) when you publish a game.

1. **Available and draft are different things.** Only the Publish API exists on the server (`/api/v1`, `/api/v1/games`, `/api/v1/builds`). `OnePlay.init`, `/sdk/v1.js`, orders, webhooks and earnings are a draft. Do not call them on the live site, and tell the person if their plan needs them. The object `onePlay` on the live site is only for games made by the Oneable Play team: do not build on it.
2. **The key** is in the environment variable `ONEPLAY_KEY`. Never print it, write it to a file, commit it, put it in a game or send it to another site.
3. **Ask before you send.** Show the person the details, the age rating and the content list. Set `"agree": true` only after they said yes. Ask again before you announce an update or take a game down.
4. **Be truthful.** Play or read the game before you describe it. Invent no features, scores or player numbers. Use pictures from the game itself.
5. **On errors**: 422 lists every mistake in `problems`; correct them all, then send once. On 429 stop and wait; do not loop.
6. **Hosted games have no internet.** If a game needs a server, publish it with its own link.
7. A purchase is always confirmed by the player on a Oneable Play screen. Never design a way round it, never let the game send a price, and sell no random boxes.
8. **Pack before you upload.** `node src/publish.mjs pack <folder> game.zip` prints every mistake it finds. Correct the build and pack again; an account has only 10 uploads a day. A person who prefers a page can use `node src/publish.mjs page`.
9. **New developers cannot join right now** (December 2026). Without a developer account there is no key. Say so at the start; packing, checking and the drafts still work on the person's computer.
10. **Godot**: recommend Godot 4 with GDScript for a new 3D game or a larger 2D game, and plain JavaScript or Phaser for a small one. Do not move a game that already works in another tool. Follow [docs/godot.md](docs/godot.md). Export for Web with threads off, and keep the game complete when `op.mode` is `none`. Never use `JavaScriptBridge` in a game: the phone app has no page. Use the calls of `oneplay.gd` (`language`, `rooms`, `menu_ready`, `leave`, `write_text`) and run `node src/godot.mjs check <project>`.

Check your changes to this repository with `npm test`.
