# One Play SDK

Connect a game to [One Play](https://play.oneable.co.th), a store of games that open in the browser.

**ภาษาไทยแบบสั้น:** ชุดเครื่องมือสำหรับนำเกมขึ้น One Play วันนี้ใช้ส่งเกม ฝากไฟล์เกม แก้ข้อมูล และประกาศอัปเดตผ่าน API ได้จริง ส่วนการล็อกอินในเกม ขายไอเทมด้วยเครดิต และรายได้ของผู้พัฒนา ยังเป็นร่าง ลองได้ในเครื่องด้วยเครดิตทดสอบเท่านั้น

## What works today

| Part | State | Where |
|---|---|---|
| Send a game to the store, change it, take it down | **Available** | [docs/publish-api.md](docs/publish-api.md), [openapi.json](openapi.json) |
| Host the files of a web game on One Play | **Available** | [docs/publish-api.md](docs/publish-api.md#host-the-files-here) |
| Announce an update to players | **Available** | [docs/publish-api.md](docs/publish-api.md#announce-an-update) |
| Command line tool and JavaScript client for the above | **Available** | [src/publish.mjs](src/publish.mjs) |
| Player sign-in, item shop, credits inside a game | **Draft.** Runs on your computer with test credits. No real server behind it | [docs/player-api-draft.md](docs/player-api-draft.md), [preview/](preview/) |
| Server API for orders, webhooks, developer earnings | **Draft.** Design only, no code | [docs/player-api-draft.md](docs/player-api-draft.md) |

Do not release a game that depends on a draft part. Its names and rules may still change.

## The whole picture

```
 your game ──(1) send link or zip──▶ Publish API ──▶ automatic check + team check ──▶ page in the store
                                                                                         │
 players ◀───────────────────────────── play in the browser ◀────────────────────────────┘
     │
     └─(2, draft) sign in · buy an item with credits ──▶ One Play asks the player to confirm
                                                              │
 your server ◀──(3, draft) signed receipt, webhook ───────────┤
 your earnings ◀──(4, draft) your share, in baht ─────────────┘
```

1. You publish with an **account key** (`op_…`) that you make at <https://play.oneable.co.th/developer/keys>.
2. In the draft, a game only *asks* for a purchase. One Play shows the price and the player confirms. A game never sets a price and never takes credits by itself.
3. The game or its server checks the receipt before it hands over the item.
4. Developers earn a share of what players spend from credits they bought. The rate and payout rules are **not decided yet**.

## Publish a game in four steps

Needs Node.js 20 or newer. There is nothing to install.

```bash
git clone https://github.com/snpeerapun/oneplay-sdk && cd oneplay-sdk
export ONEPLAY_KEY=...                       # your key; never put it in a file or in a game

node src/publish.mjs whoami                  # 1. test the key
node src/publish.mjs upload game.zip "My Game"   # 2. only when the game has no website: returns its link
cp examples/game.json my-game.json           # 3. fill in the details, with that link or your own
node src/publish.mjs send my-game.json       # 4. send it for checking
```

`"agree": true` in the file is a statement by the owner of the game: the details and age rating are true and they may publish it. A person decides that, not a script.

## Try the draft shop on your computer

```bash
npx serve .        # or any other static file server
```

Open `/preview/example.html`. It has a test player with 100 test credits. Everything stays in that browser.

```js
const op = await OnePlay.init({ game: 'my-game', items: [{ id: 'potion', name: 'Potion', credits: 5, kind: 'use' }] })
const r = await op.shop.buy('potion')            // the player confirms
if (r.status === 'paid') await op.shop.use('potion', { key: 'round-1' })
```

## Files

| Path | What it is |
|---|---|
| [llms.txt](llms.txt) | Short index for AI assistants |
| [AGENTS.md](AGENTS.md) | Rules for an AI that works with this SDK |
| [docs/publish-api.md](docs/publish-api.md) | Full guide of the Publish API: fields, lists, limits, errors |
| [openapi.json](openapi.json) | The Publish API for machines (OpenAPI 3.1) |
| [src/publish.mjs](src/publish.mjs) | Client and command line tool, no dependencies |
| [docs/player-api-draft.md](docs/player-api-draft.md) | Draft of sign-in, shop, receipts, webhooks and earnings |
| [preview/](preview/) | The draft SDK as a local stand-in, its TypeScript types and an example |
| [examples/game.json](examples/game.json) | Details of a game, ready to fill in |

## Safety

- Keep `ONEPLAY_KEY` on your computer or server. A key inside a game can be read by everyone.
- Found a security problem? Please do not open a public issue with the details. Contact the team through <https://play.oneable.co.th>.

## Licence

No licence has been chosen yet. You may read the code here; ask before you copy it into a product.
