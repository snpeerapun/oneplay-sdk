# Oneable Play SDK

Connect a game to [Oneable Play](https://play.oneable.co.th), a store of games that open in the browser.

**ภาษาไทยแบบสั้น:** ชุดเครื่องมือสำหรับนำเกมขึ้น Oneable Play วันนี้ใช้ส่งเกม ฝากไฟล์เกม แก้ข้อมูล และประกาศอัปเดตผ่าน API ได้จริง ส่วนการล็อกอินในเกม ขายไอเทมด้วยเครดิต และรายได้ของผู้พัฒนา ยังเป็นร่าง ลองได้ในเครื่องด้วยเครดิตทดสอบเท่านั้น ใช้ได้ทั้ง JavaScript และ Godot 4

> **December 2026: Oneable Play is not taking new developers.** People who already have a developer account can use everything marked *Available*. Without one you cannot make a key yet, but you can pack and check a build and try the drafts on your computer.
>
> **ธันวาคม 2026: ยังไม่เปิดรับนักพัฒนาใหม่** ผู้ที่มีบัญชีนักพัฒนาอยู่แล้วใช้ส่วนที่เปิดใช้ได้ตามปกติ คนอื่นยังสร้าง key ไม่ได้ แต่ตรวจและแพ็กเกม และลองส่วนที่เป็นร่างในเครื่องได้

**New here?** Read [docs/guide.md](docs/guide.md): what a game should do to be accepted, and every service it can use.

## What works today

| Part | State | Where |
|---|---|---|
| Send a game to the store, change it, take it down | **Available** | [docs/publish-api.md](docs/publish-api.md), [openapi.json](openapi.json) |
| Host the files of a web game on Oneable Play | **Available** | [docs/publish-api.md](docs/publish-api.md#host-the-files-here) |
| Announce an update to players | **Available** | [docs/publish-api.md](docs/publish-api.md#announce-an-update) |
| Page that checks a finished build, packs it and sends it | **Available** | [Pack and send on a page](#pack-and-send-on-a-page) |
| Command line tool and JavaScript client for the above | **Available** | [src/publish.mjs](src/publish.mjs) |
| Player sign-in, item shop, credits inside your game | **Draft.** Runs on your computer with test credits. The live shop is open only to games made by the Oneable Play team | [docs/player-api-draft.md](docs/player-api-draft.md), [preview/](preview/) |
| The same shop for Godot 4 | **Draft**, as above | [docs/godot.md](docs/godot.md), [godot/](godot/) |
| One Godot project for the browser and the Oneable Play app, where the engine runs without a page | **Draft**, Oneable Play team only, Android | [docs/godot.md](docs/godot.md#one-project-for-the-browser-and-the-app) |
| Server API for orders, webhooks, developer earnings | **Draft.** Design only, no code | [docs/player-api-draft.md](docs/player-api-draft.md) |

Do not release a game that depends on a draft part. Its names and rules may still change.

## The whole picture

```
 your game ──(1) send link or zip──▶ Publish API ──▶ automatic check + team check ──▶ page in the store
                                                                                         │
 players ◀───────────────────────────── play in the browser ◀────────────────────────────┘
     │
     └─(2, draft) sign in · buy an item with credits ──▶ Oneable Play asks the player to confirm
                                                              │
 your server ◀──(3, draft) signed receipt, webhook ───────────┤
 your earnings ◀──(4, draft) your share, in baht ─────────────┘
```

1. You publish with an **account key** (`op_…`) that you make at <https://play.oneable.co.th/developer/keys>. This needs a developer account.
2. In the draft, a game only *asks* for a purchase. Oneable Play shows the price and the player confirms. A game never sets a price and never takes credits by itself.
3. The game or its server checks the receipt before it hands over the item.
4. Developers earn a share of what players spend from credits they bought. The rate and payout rules are **not decided yet**.

## Making a new game? We recommend Godot 4

Oneable Play takes any game that runs in the browser, whatever it was made with. If you have not started yet, choose by the kind of game:

| Your game | Use |
|---|---|
| 3D, or 2D with many scenes, physics, animation or a controller | **[Godot 4](https://godotengine.org) (recommended).** Free and open source, no share of your income, and it exports to the web |
| Small 2D, puzzle, quiz, card game | Plain JavaScript or Phaser. The download is much smaller, so it opens faster |
| Already made with Unity, Three.js or another tool | Stay with it. There is no need to move |

Write Godot games in **GDScript**: Godot 4 projects in C# cannot be exported to the web. Settings, phone advice and publishing are in [docs/godot.md](docs/godot.md).

**ภาษาไทย:** ถ้ากำลังจะเริ่มเกมใหม่ เราแนะนำ **Godot 4** โดยเฉพาะเกม 3D หรือเกมที่มีหลายฉาก ใช้ฟรี ไม่หักส่วนแบ่งรายได้ และส่งออกเป็นเว็บได้ ให้เขียนด้วย GDScript เพราะ C# ใน Godot 4 ส่งออกเป็นเว็บไม่ได้ ส่วนเกม 2D เล็ก ๆ ใช้ JavaScript หรือ Phaser จะเปิดเร็วกว่า เกมที่ทำด้วยเครื่องมืออื่นอยู่แล้วไม่ต้องย้าย

## Publish a game in four steps

Needs Node.js 22 or newer. There is nothing to install.

```bash
git clone https://github.com/snpeerapun/oneplay-sdk && cd oneplay-sdk
export ONEPLAY_KEY=...                       # your key; never put it in a file or in a game

node src/publish.mjs whoami                  # 1. test the key
node src/publish.mjs upload dist "My Game"   # 2. only when the game has no website: packs the folder, returns its link
cp examples/game.json my-game.json           # 3. fill in the details, with that link or your own
node src/publish.mjs send my-game.json       # 4. send it for checking
```

`"agree": true` in the file is a statement by the owner of the game: the details and age rating are true and they may publish it. A person decides that, not a script.

## Pack and send on a page

```bash
node src/publish.mjs page
```

Open the address it prints. The page is in English and Thai:

1. **Choose the folder** of the finished build. The page looks for what usually goes wrong: no `index.html`, addresses that start with `/`, missing files, file kinds that are not accepted, secret keys. It leaves out source maps, hidden files and `node_modules`.
2. **Send the files**, as a new game or as a new version. You see the result of the check and a link to play it yourself.
3. **Fill in the details** and send the game to the team.

The program runs only on your computer. It keeps the key to itself: the page never gets it, and other sites cannot use it. Without `ONEPLAY_KEY` you can still pack and save the zip.

The same check in the terminal: `node src/publish.mjs pack dist game.zip`.

**ภาษาไทย:** รันคำสั่งข้างบนแล้วเปิดที่อยู่ที่แสดง เลือกโฟลเดอร์เกมที่ build เสร็จแล้ว หน้านี้จะตรวจไฟล์ แพ็กเป็น zip และส่งเข้า Oneable Play ผ่าน API ให้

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

For Godot 4, copy [godot/oneplay.gd](godot/oneplay.gd) into the project and follow [docs/godot.md](docs/godot.md):

```gdscript
await op.begin("my-game", [{ id = "potion", name = "Potion", credits = 5, kind = "use", count = 3 }])
if await op.buy("potion") == "paid": await op.use("potion")
```

## Files

| Path | What it is |
|---|---|
| [llms.txt](llms.txt) | Short index for AI assistants |
| [AGENTS.md](AGENTS.md) | Rules for an AI that works with this SDK |
| [docs/publish-api.md](docs/publish-api.md) | Full guide of the Publish API: fields, lists, limits, errors |
| [openapi.json](openapi.json) | The Publish API for machines (OpenAPI 3.1) |
| [src/publish.mjs](src/publish.mjs) | Client and command line tool, no dependencies |
| [src/pack.mjs](src/pack.mjs) | Check and zip a build, in Node.js and in the browser |
| [src/desk.mjs](src/desk.mjs), [pack/](pack/) | The packing page and its small local server |
| [docs/player-api-draft.md](docs/player-api-draft.md) | Draft of sign-in, shop, receipts, webhooks and earnings |
| [preview/](preview/) | The draft SDK as a local stand-in, its TypeScript types and an example |
| [docs/godot.md](docs/godot.md), [godot/](godot/) | Godot 4: publishing a web build, and the draft shop |
| [examples/game.json](examples/game.json) | Details of a game, ready to fill in |

## Safety

- Keep `ONEPLAY_KEY` on your computer or server. A key inside a game can be read by everyone.
- Found a security problem? Please do not open a public issue with the details. Contact the team through <https://play.oneable.co.th>.

## Licence

No licence has been chosen yet. You may read the code here; ask before you copy it into a product.
