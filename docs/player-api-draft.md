# Player API (draft)

**Your game cannot use this page on the live site yet.** It is a proposal for feedback. The first two sections can be tried on your computer with [preview/oneplay.js](../preview/oneplay.js), or in Godot with [godot/oneplay.gd](godot.md). The rest is design only.

Part of the idea is already in use: see [What runs on the site today](#what-runs-on-the-site-today).

## Two kinds of games, one set of commands

| Game | How the SDK gets in | Where the player confirms |
|---|---|---|
| Hosted on Oneable Play | Oneable Play adds it. The game stays in its closed frame without internet | On the Oneable Play page around the game |
| On your own website | `<script src="https://play.oneable.co.th/sdk/v1.js">`, after you register your address | In a Oneable Play window |

## In the game

```js
const op = await OnePlay.init({ game: 'my-game' })
op.player                        // { id, name, lang } or null
await op.login()                 // the Oneable Play sign-in page

const r = await op.shop.buy('gold-sword')   // Oneable Play shows the price; the player decides
// r.status: 'paid' (with r.order and r.receipt) | 'cancelled' | 'short' | 'unavailable'

await op.shop.items()                       // price, name and how many the player has
await op.shop.use('potion', { key: roundId })   // { ok: true, left: 4 }
```

- An item is `{ id, name, credits, kind, count }`. `name` can be one text or one for each language (`{ en: 'Potion', th: 'ยา' }`); the game gets it in the player's language. `count` is how many one purchase gives, for example 3 potions.
- When the credits do not suffice, Oneable Play offers to top up. `short` means that the player did not.
- `player.id` is different for each developer. A game never sees an email address, a real name or a credit balance.
- `key` names the event an item was used for. The same key counts once, however often it is sent.
- Planned later: `op.save`, `op.scores`, `op.friends`.

## What runs on the site today

Games made by the Oneable Play team already sell items for credits. The page of such a game gets an object `onePlay` from the site. It is smaller than the draft above and has other answers. **Games of other developers do not get it**, hosted or not, so this is for information only.

```js
const me = await onePlay.me                        // { name } or null
await onePlay.shop.items()                         // [{ id, name, credits, count, kind, owned }], empty without an account
await onePlay.shop.buy('potion')                   // 'paid' | 'cancelled' | 'login' | 'unavailable'
await onePlay.shop.use('potion')                   // true when one was used up
onePlay.login()                                    // sign in and come back to the game
```

| | On the site today | Draft |
|---|---|---|
| Who can use it | Games of the Oneable Play team | Every accepted game |
| `buy` answers | One word | `{ status, order, receipt }` |
| `use` | Item only, answers `true` or `false` | Item and `key`, answers `{ ok, left }` |
| Items and prices | Kept by Oneable Play | Sent in by the developer, checked by Oneable Play |
| Order numbers, receipts, webhooks, earnings | None | Planned |

The same in both: Oneable Play shows the price, the player confirms, the server keeps the bag, and the game never sees the credit balance.

## On your server

Under `/api/v1/games/<slug>`, with a key for that one game: `gk_test_…` for test credits, `gk_live_…` after the game was accepted. The account key `op_…` cannot touch purchases.

| Request | What it does |
|---|---|
| `GET /orders/<id>` | Check an order |
| `POST /orders/<id>/deliver` | Say that the item was handed over |
| `POST /orders/<id>/refund` | Give the credits back |
| `GET /players/<id>/items` | What a player has |
| `POST /players/<id>/use`, `/grant` | Use up or give an item |
| `GET /earnings`, `GET /payouts` | What was earned and paid |

There is no request that takes credits. Only the player can, on the Oneable Play screen. A stolen key therefore cannot spend a player's credits.

**Receipts** are signed by Oneable Play. A server checks them with the public keys at `/.well-known/oneplay-keys.json`.

**Webhooks**: `order.paid`, `order.refunded`, `item.used`, `payout.sent`.

```
POST https://game.example/oneplay
OnePlay-Signature: t=1798430400,v1=<hmac-sha256>

{ "id": "ev_51", "type": "order.paid", "test": false,
  "order": { "id": "or_9x", "item": "gold-sword", "qty": 1, "credits": 20, "player": "p_8f" } }
```

An answer other than 2xx is tried again for a day. Remember `id`, so that nothing is handed over twice.

| Error | Meaning |
|---|---|
| 401 `key` | Wrong key |
| 402 `credit` | Not enough credits |
| 403 `scope` | The key belongs to another game |
| 404 `none` | No such order, item or player |
| 409 `have` / `state` | The player already has it / the order has moved on |
| 429 `slow` | Too many requests |

## Earnings

- Developers earn a share, in Thai baht, of the credits a player **bought**. Credits given away for free earn nothing.
- A sale waits for a holding time before it can be paid out, because of refunds.
- The share, the holding time, the smallest payout, tax and the contract are not decided yet. Do not plan income on this page.

## Rules

- Prices come from Oneable Play, never from the game. New items and prices are checked before they are sold.
- The player sees exactly what they get before they pay. No random boxes, no gambling.
- Games rated 3+ sell nothing.
- Inside the Oneable Play phone app credits cannot be topped up for now.
