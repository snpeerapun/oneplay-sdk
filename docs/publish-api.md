# Oneable Play: put a game in the store with the API

Oneable Play (https://play.oneable.co.th) is a list of games. You send the link of a game, or its files, with its details. An AI on our own server checks it, passes anything doubtful to the team, and then it appears on the site.

> **December 2026: Oneable Play is not taking new developers.** People who already have a developer account can use everything on this page. Without one you cannot make a key yet, but you can pack and check a build on your computer.

This file is written for AI assistants and scripts. The person you work for owns the API key and the listing.

## Which way?

| The game | What to do |
|---|---|
| Does not exist yet | **Write it first**: go to [Write a game](#write-a-game). Then B |
| Is already on a website or in an app store | **A. Send the link**: go to [Send a game](#send-a-game) |
| Is a folder of files (HTML and JavaScript, or a web build from Unity, Godot, Phaser, Three.js …) with no website | **B. Send the files**: do [Host the files here](#host-the-files-here) first. It gives you a link. Then send the game with that link |
| Needs its own server, an online account, the camera or a payment page | **A** only. A game hosted here has no internet |

The order is always: look at the game, (B: send the zip and wait for the check), write `game.json`, show it to the person, send it, give them the page link.

## Before you start

1. **Key.** The person makes one at https://play.oneable.co.th/developer/keys and puts it in the environment variable `ONEPLAY_KEY`. Never print the key, write it into a file, or send it to any other site.
2. **Test the key**: `curl -sS https://play.oneable.co.th/api/v1 -H "Authorization: Bearer $ONEPLAY_KEY"` answers with the name of its owner.
3. **Look at the game.** Open the link or the files and play or read enough to describe it truthfully. Do not invent features, scores or player numbers.
4. **Ask the person** to confirm the age rating, the content list, and that they may list this game. Send `"agree": true` only after they have said yes.

Every request needs this header:

```
Authorization: Bearer $ONEPLAY_KEY
```

## Write a game

For a person who has an idea but no game yet. Skip this part when the game is finished.

1. **Agree on the game first.** Ask what the player does, how a round ends, who it is for and which language. Show a short plan and start after they say yes.
2. **Choose simple tools.** Plain HTML, CSS and JavaScript with a canvas is enough for most games. Phaser (2D), Three.js (3D) and Vite work too. Put every library in the build: a hosted game cannot load anything from another site.
3. **Follow the rules of a hosted game** from the first line: [What works in a hosted game](#what-works-in-a-hosted-game). No internet, no `eval`, only relative addresses.
4. **Make it playable everywhere.** It fills the window and redraws when the size changes, runs on a phone and a computer, and has large touch buttons next to the keyboard. Start sound after the first tap or key. Pause when the page is hidden.
5. **Save in `localStorage`** and expect it to be empty. Take the first language from `navigator.language`.
6. **Test it.** Open the finished build through a local web server, with the network of the browser switched off, at 390×844 and 1280×720. Play a whole round. The console shows no errors.
7. **Take the cover and the other pictures** from the running game. Then [host the files](#host-the-files-here).

A small start, `index.html`:

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>My Game</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#123}canvas{display:block;width:100%;height:100%;touch-action:none}</style>
<canvas id="view"></canvas>
<script type="module" src="./game.js"></script>
</html>
```

`game.js`:

```js
const view = document.getElementById('view'), pen = view.getContext('2d')
let best = Number(localStorage.getItem('best')) || 0, score = 0, last = 0, wide = 0, high = 0
const dot = { x: 0.5, y: 0.5 }
new ResizeObserver(() => {
  const scale = Math.min(devicePixelRatio || 1, 2)
  wide = view.clientWidth; high = view.clientHeight
  view.width = wide * scale; view.height = high * scale
  pen.setTransform(scale, 0, 0, scale, 0, 0)
}).observe(view)
view.addEventListener('pointerdown', e => {
  if (Math.hypot(e.offsetX - dot.x * wide, e.offsetY - dot.y * high) > 40) return
  score++
  if (score > best) localStorage.setItem('best', String(best = score))
  dot.x = 0.15 + Math.random() * 0.7; dot.y = 0.2 + Math.random() * 0.6
})
function frame(now) {
  const step = Math.min((now - last) / 1000, 0.05); last = now   // seconds since the last picture: move things by speed * step
  pen.clearRect(0, 0, wide, high)
  pen.fillStyle = '#fc5'; pen.beginPath(); pen.arc(dot.x * wide, dot.y * high, 32, 0, 7); pen.fill()
  pen.fillStyle = '#fff'; pen.font = '20px sans-serif'; pen.fillText(score + ' / ' + best, 20, 36)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
```

### SDK and machine-readable files

| File | What it is for |
|---|---|
| [SDK on GitHub](https://github.com/snpeerapun/oneplay-sdk) | Checks and packs a build, sends it, and announces updates. Node.js 22, nothing to install |
| [openapi.json](https://raw.githubusercontent.com/snpeerapun/oneplay-sdk/main/openapi.json) | Every request on this page, in OpenAPI 3.1 |
| [llms.txt](https://raw.githubusercontent.com/snpeerapun/oneplay-sdk/main/llms.txt) | Short index of the SDK for AI assistants |
| [Player API (draft)](https://raw.githubusercontent.com/snpeerapun/oneplay-sdk/main/docs/player-api-draft.md) | Sign-in, item shop and credits inside a game. **Not on the live site yet**: do not release a game that needs it |

## Send a game

```bash
curl -sS https://play.oneable.co.th/api/v1/games \
  -H "Authorization: Bearer $ONEPLAY_KEY" \
  -H "Content-Type: application/json" \
  -d @game.json
```

`game.json`:

```json
{
  "link": "https://example.com/my-game",
  "name": "My Game",
  "maker": "My Studio",
  "tag": "One sentence: what do you do in this game?",
  "about": "Longer text. How it is played, modes, controls.",
  "cat": "puzzle",
  "plat": ["web"],
  "controls": ["keyboard", "gamepad"],
  "age": 7,
  "content": ["mild"],
  "price": "free",
  "cover": "https://example.com/cover.jpg",
  "shots": ["https://example.com/shot-1.jpg"],
  "agree": true
}
```

Answer (201): `{"slug":"my-game-1a2b3c","status":"pending","page":"https://play.oneable.co.th/g/my-game-1a2b3c"}`. Keep the `slug`. Give the person the `page` link; until the check is done only they can open it, signed in.

## Fields

| Field | Needed | What to send |
|---|---|---|
| `link` | yes | Where the game is played or downloaded. Public `https://` address. One listing for each link. |
| `name` | yes | 2 to 80 characters |
| `maker` | no | Who made the game, up to 60 characters |
| `tag` | yes | One sentence, 5 to 90 characters |
| `about` | no | Up to 2000 characters, plain text. Line breaks are kept. |
| `cat` | yes | One category from the list below |
| `plat` | no | Where it runs, a list. Without it: `["web"]` |
| `controls` | no | What it is played with, a list. Send only what you have seen working in the game. |
| `age` | yes | Lowest suitable age: 3, 7, 12, 16, 18. The content can require a higher one. |
| `content` | no | Everything on the list below that is in the game |
| `price` | no | `free` or `paid`. Without it: `free` |
| `cover` | yes | A picture from the game, wide 16:9, 1280×720 or larger. An `https://` address, or `data:image/jpeg;base64,...` for a file on disk. JPG, PNG or WebP, under 6 MB. |
| `shots` | no | Up to 5 more pictures, sent the same way |
| `agree` | yes | `true`: the details and age rating are true, the person may list the game, it is legal, and it is not real-money gambling |

### Categories (`cat`)

| id | English | ไทย |
|---|---|---|
| `action` | Action | แอ็กชัน |
| `adventure` | Adventure | ผจญภัย |
| `puzzle` | Puzzle | ปริศนา |
| `racing` | Racing | แข่งรถ |
| `sports` | Sports | กีฬา |
| `shooter` | Shooter | ยิง |
| `rpg` | Role playing | สวมบทบาท |
| `strategy` | Strategy | วางแผน |
| `sim` | Simulation | จำลองชีวิต |
| `party` | Party | เล่นกับเพื่อน |
| `board` | Card and board | การ์ดและกระดาน |
| `music` | Music | ดนตรี |
| `learn` | Learning | การเรียนรู้ |

### Platforms (`plat`)

| id | English |
|---|---|
| `web` | Web |
| `ios` | iPhone / iPad |
| `android` | Android |
| `pc` | PC / Mac |
| `roblox` | Roblox |

### Controls (`controls`)

| id | English | ไทย |
|---|---|---|
| `touch` | Touch screen | แตะจอ |
| `keyboard` | Keyboard and mouse | คีย์บอร์ดและเมาส์ |
| `gamepad` | Game controller | จอยเกม |
| `webcam` | Webcam | เว็บแคม |

### Content (`content`)

| id | English | ไทย | Lowest age |
|---|---|---|---|
| `mild` | Cartoon fighting | ต่อสู้แบบการ์ตูน | 7 |
| `scary` | Scary scenes | น่ากลัว | 12 |
| `violence` | Realistic violence | ความรุนแรงสมจริง | 16 |
| `blood` | Blood | เลือด | 16 |
| `language` | Strong language | คำหยาบ | 12 |
| `chat` | Chat with strangers | คุยกับคนแปลกหน้าได้ | 12 |
| `buy` | In-game purchases | มีของขายในเกม | 3 |
| `gamble` | Simulated gambling, no real money | จำลองการพนัน ไม่ใช้เงินจริง | 18 |
| `adult` | Mature themes | เนื้อหาผู้ใหญ่ | 18 |

## A cover from a file on disk

```bash
python3 - <<'PY'
import base64, json
game = json.load(open('game.json'))
game['cover'] = 'data:image/jpeg;base64,' + base64.b64encode(open('cover.jpg', 'rb').read()).decode()
json.dump(game, open('game.json', 'w'), ensure_ascii=False)
PY
```

## Host the files here

### 1. Prepare the zip

- Send the finished web build, not the source code. Leave out `node_modules`, `.git`, `.env` and source maps.
- `index.html` (lower case) is in the zip, at the top or inside one folder.
- Every address in the game is relative: `./assets/a.png`, not `/assets/a.png`. Vite: `base: './'`. Load no script, font or picture from another site: put a copy in the zip.
- Unity: build for **WebGL**. Godot: export for **Web** with threads off.
- Only files a web game needs: pages, scripts, WebAssembly, pictures, sounds, fonts, 3D models and data. A program (`.exe`, `.sh`), another zip or a link to a file outside the folder is refused.
- Never leave a secret key in the files. Everybody can read them.

| Limit | Largest |
|---|---|
| Zip file | 60 MB |
| Unpacked, all files | 200 MB |
| One file | 80 MB |
| Number of files | 2,000 |
| Hosted games for each account | 5 |
| Uploads for each account | 10 a day |
| Space for each account | 500 MB |
| Saved data for each player | 512 KB |

```bash
cd dist && zip -qr ../game.zip . -x '*.map' '.*' && cd ..
```

### 2. Send it and wait for the check

```bash
AUTH="Authorization: Bearer $ONEPLAY_KEY"
curl -sS "https://play.oneable.co.th/api/v1/builds?name=My%20Game" -H "$AUTH" \
  -H "Content-Type: application/zip" --data-binary @game.zip > build.json
ID=$(python3 -c "import json; print(json.load(open('build.json'))['id'])")
for i in $(seq 40); do
  curl -sS "https://play.oneable.co.th/api/v1/builds/$ID" -H "$AUTH" > check.json
  grep -q '"status":"checking"' check.json || break
  sleep 3
done
cat check.json
```

The first answer (201) has `id`, `host`, `status` and `link`. **Keep `host`**: a new version needs it. The check reads the code and opens the game in a browser without internet. It takes about half a minute.

### 3. Read the result

| `status` | Meaning | What to do |
|---|---|---|
| `checking` | Not finished | Ask again in 3 seconds |
| `ready` | Ready for the last check, once the game is sent | Look at the pictures in `trial.shots` (put `https://play.oneable.co.th` in front) and read `trial.errors` and `found`. Give the person the `preview` link to play it: it works for one hour, and only for them, signed in. Then send the game with `link` |
| `blocked` | Refused | Read `error`, `file` and `found`. Correct the game and send it again with `?host=<host>` |
| `failed` | The check itself broke | Send it once more. If it fails again, tell the person |
| `live` | Accepted: this version is played on the site |  |
| `rejected` | A person refused it | The reason is in `note` |
| `old` | A newer version took its place |  |

| `error` | Meaning |
|---|---|
| `index` | There is no `index.html` in the zip |
| `kind` | A file of a kind that is not allowed. Its name is in `file` |
| `name` | A file name that cannot be used: longer than 200 characters, a character such as `:` `*` `?`, or two names that differ only in capital letters |
| `many` | Too many files |
| `big` | A file, or all files together, are too large |
| `zip` | The zip cannot be opened |
| `read` | The check took too long or could not read the files |

`found` lists what the code check noticed, with `file` and `line`. `block` is refused at once: crypto mining and crypto wallets. `high` means that a person looks closely: `eval`, unreadable (obfuscated) code, password or card fields, code from other sites, advertising, camera or microphone, secret keys. Remove these when the game does not need them, and do not send unreadable code. `low` is good to know, most often something that will not work here.

### 4. Send the game with its link

Put the `link` from step 2 (`https://play.oneable.co.th/play/h-…/`) into `game.json` and [send the game](#send-a-game). A person reads the report and plays the game before it goes on the site. Files that are never sent as a game are deleted after a week.

### 5. A new version later

```bash
curl -sS "https://play.oneable.co.th/api/v1/builds?host=<host>" -H "Authorization: Bearer $ONEPLAY_KEY" \
  -H "Content-Type: application/zip" --data-binary @game.zip
```

The link stays the same and the listing needs no change. Players keep the old version until the new one is accepted. After that you may [announce the update](#announce-an-update).

### What works in a hosted game

| Works | Does not work |
|---|---|
| Its own files, WebAssembly, workers | The internet: other sites, APIs, WebSocket, WebRTC |
| Sound, touch, keyboard, mouse, gamepad, full screen | Camera, microphone, location |
| `localStorage`, up to 512 KB for each player on each device | IndexedDB, cookies, service workers |
| Canvas, WebGL | `eval`, `SharedArrayBuffer`, forms, popups, links to other sites |

If the game needs something on the right, host it somewhere else and send its link (way A).

## Other requests

| Request | What it does |
|---|---|
| `GET /api/v1` | Whose key it is, and all the lists. Use it to test the key. |
| `POST /api/v1/builds` | Send the files of a game (zip). `?name=` for the name, `?host=` for a new version of a game that is already hosted |
| `GET /api/v1/builds/<id>` | The result of the check |
| `GET /api/v1/games` | Every game of this account: status, plays, stars, votes, comments |
| `GET /api/v1/games/<slug>` | One game with all its details |
| `PATCH /api/v1/games/<slug>` | Change a game. Send only the fields that change, and `"agree": true`. |
| `POST /api/v1/games/<slug>/updates` | Tell players about a new version of the game: `{"version":"1.2","text":"What is new"}`. `text` is 5 to 300 characters, `version` may be left out. |
| `DELETE /api/v1/games/<slug>` | Take a game off the site. Ask the person first. |

`status` is `pending` (waiting for the check), `live`, `rejected` (the reason is in `note`; put it right with PATCH and it is checked again) or `hidden`. When a live game is changed, the old details stay on the site and `waiting` is `true` until the change is checked.

## Announce an update

An update goes at once to the notifications and phones of everyone who saved the game, and stays on the game page. Ask the person before you send one. Send it only when the game itself has changed, and say what is new for players in their language. Limit: 2 a day for each game. The answer has `told`, the number of people who were notified. A new game needs no update: followers of the developer hear about it when it goes live.

## Errors

The answer is JSON with `error` and usually `help`.

| Code | Meaning | What to do |
|---|---|---|
| 400 `notlive` | The game is not on the site | Wait until its `status` is `live` |
| 400 `zip` | The body is not a zip file | Use `--data-binary @game.zip` and `Content-Type: application/zip` |
| 400 `hosts` / `room` | 5 hosted games or 500 MB reached | For a new version add `?host=<host>`. Otherwise tell the person |
| 400 `code` | The hosted link is not yours or its files are not ready | Wait until the build is `ready` |
| 401 `key` | Key missing or wrong | Ask the person to check `ONEPLAY_KEY` |
| 404 `none` | No such game on this account | Look at `GET /api/v1/games` |
| 409 `taken` | This link is already listed | If the answer has a `slug`, the game is yours: use PATCH |
| 413 `zipbig` | The zip is over 60 MB | Turn pictures into WebP and sounds into MP3 or OGG |
| 422 `check` | Something in the details is wrong | Every mistake is in `problems`. Correct them all, then send again. |
| 429 `slow` | Too many requests | Wait an hour. Do not repeat in a loop. Limits: 20 new games and 10 uploads a day. |

## Write good listings

- Write `name`, `tag` and `about` in the language of the players. Most visitors read Thai.
- Use pictures from the game itself. No borrowed artwork and no logos of other companies.
- Send one listing for each game, not one for each version.
