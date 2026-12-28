# Player API (draft)

**Nothing on this page exists on the live site.** It is a proposal for feedback. The first two sections can be tried on your computer with [preview/oneplay.js](../preview/oneplay.js). The rest is design only.

## Two kinds of games, one set of commands

| Game | How the SDK gets in | Where the player confirms |
|---|---|---|
| Hosted on One Play | One Play adds it. The game stays in its closed frame without internet | On the One Play page around the game |
| On your own website | `<script src="https://play.oneable.co.th/sdk/v1.js">`, after you register your address | In a One Play window |

## In the game

```js
const op = await OnePlay.init({ game: 'my-game' })
op.player                        // { id, name, lang } or null
await op.login()                 // the One Play sign-in page

const r = await op.shop.buy('gold-sword')   // One Play shows the price; the player decides
// r.status: 'paid' (with r.order and r.receipt) | 'cancelled' | 'short' | 'unavailable'

await op.shop.items()                       // price, name and how many the player has
await op.shop.use('potion', { key: roundId })   // { ok: true, left: 4 }
```

- An item is `{ id, name, credits, kind, count }`. `name` can be one text or one for each language (`{ en: 'Potion', th: 'ยา' }`); the game gets it in the player's language. `count` is how many one purchase gives, for example 3 potions.
- When the credits do not suffice, One Play offers to top up. `short` means that the player did not.
- `player.id` is different for each developer. A game never sees an email address, a real name or a credit balance.
- `key` names the event an item was used for. The same key counts once, however often it is sent.
- Planned later: `op.save`, `op.scores`, `op.friends`.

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

There is no request that takes credits. Only the player can, on the One Play screen. A stolen key therefore cannot spend a player's credits.

**Receipts** are signed by One Play. A server checks them with the public keys at `/.well-known/oneplay-keys.json`.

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

- Prices come from One Play, never from the game. New items and prices are checked before they are sold.
- The player sees exactly what they get before they pay. No random boxes, no gambling.
- Games rated 3+ sell nothing.
- Nothing is sold inside the One Play phone app for now.
