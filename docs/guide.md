# Making a game for Oneable Play

What a game should do to be accepted and to play well, and which services of Oneable Play it can use. Short Thai summary at the end.

## Services

| Service | What your game gets | State |
|---|---|---|
| Publish | Send a link or a zip, change the page, take the game down | **Available** to developer accounts: [publish-api.md](publish-api.md) |
| Hosting | Oneable Play serves the files of a web game in a closed frame | **Available**: [publish-api.md](publish-api.md#host-the-files-here) |
| Update notes | Tell players who saved the game that a new version is out | **Available**: [publish-api.md](publish-api.md#announce-an-update) |
| Build check | Finds what will not load (files from other sites, `eval`, missing files) and packs the zip | **Available**: page in [pack/](../pack/), tool `src/pack.mjs` |
| Player | Name and language of the signed-in player, a sign-in button. Never an email address or a balance | **Team games today.** Draft for others: [player-api-draft.md](player-api-draft.md) |
| Item shop | Items for credits: list, buy (the player confirms on Oneable Play), use up | **Team games today.** Draft for others, with test credits on your computer |
| Scores | A round is opened and closed by the site; best scores per board | **Team games today** (Godot: `start_round`, `end_round`) |
| Saves | Progress kept with the account, in slots with a revision number | **Team games today** (Godot: `load_saves`, `store_save`) |
| Rooms and invitations | An address for your room server, the code a friend was invited with, a link to share | **Team games today** (Godot: `rooms`, `invited`, `room_link`) |
| Phone app | The same Godot project runs in the Oneable Play app with the phone's own engine | **Draft**, team only, Android: [godot.md](godot.md#one-project-for-the-browser-and-the-app) |
| Orders, webhooks, earnings | Signed receipts for your server and your share in baht | **Design only**, no code |

Do not release a game that depends on a part that is not *Available*: its names and rules may change.

## What a good game does

**Opens fast and never shows a black page.** Keep the first download small (aim for under 20 MB before the menu). Every waiting page shows a picture of the game and says what is happening.

**Plays on a phone first.** Most players come by phone. Touch buttons are at least 44 px, the thumbs do not cover the action, and the game fits upright or on its side as it promises. Test on a cheap Android phone, not only in a desktop browser: aim for 30 pictures a second there.

**Says honestly what it is played with.** Tick touch, keyboard and controller only when the whole game, menus included, works with each. Controller: ✕ confirms, ○ goes back.

**Speaks the player's language.** Take the language from Oneable Play, not from the browser. Thai and English at least; let long words wrap.

**Keeps what the player earned.** Save after every round. With the saves service the progress follows the account; without it, say that it stays on the device.

**Asks before it leaves, pauses when hidden.** A back button asks first. Sound stops when the page is hidden.

**Sells fairly.** Only through the item shop, never by a link or a form of your own. The game never sets the price shown to the player and never takes credits by itself. Looks and vehicles stay for ever; helpers are used up.

**Fits its age rating.** Rate the game by what is in it (3+, 7+, 12+ and so on, as the form offers). The phone app will show a player only the games that fit their age.

**Stays inside its frame.** A hosted game has no internet: every file is in the zip, no `eval`, no scripts from other sites, relative addresses. A room server is named through the rooms service.

**Is your own work.** No characters, music, levels or looks of an existing game, also not renamed.

## Before you send

1. Play one whole round with every control you ticked, on a phone and on a computer.
2. Run the build check (`node src/publish.mjs pack <folder>` or the page in `pack/`; a Godot project: `node src/godot.mjs check`).
3. Write the page: a name, one line that says what the player does, a 16:9 cover without text, the age rating.
4. Send it. A person of the team plays it before it appears in the store.

## ภาษาไทยแบบสั้น

- **บริการที่ใช้ได้วันนี้สำหรับนักพัฒนาทุกคนที่มีบัญชี:** ส่งเกมขึ้นร้าน ฝากไฟล์เกม ประกาศอัปเดต และตัวตรวจกับแพ็กไฟล์เกม
- **ใช้ได้เฉพาะเกมของทีม Oneable Play ในตอนนี้ (เป็นร่างสำหรับคนอื่น):** ข้อมูลผู้เล่นและล็อกอิน ร้านไอเทมด้วยเครดิต คะแนน เซฟ ห้องเล่นกับเพื่อน และการรันในแอปมือถือ
- **เกมที่ดี:** เปิดเร็วและไม่มีหน้าจอดำ เล่นบนมือถือได้ลื่น บอกตามจริงว่าเล่นด้วยอะไรได้ ใช้ภาษาของผู้เล่น เซฟหลังจบรอบ ถามก่อนออก ขายของผ่านร้านไอเทมเท่านั้น ตั้งเรตอายุตามเนื้อหา ไม่โหลดไฟล์จากเว็บอื่น และเป็นงานของตัวเอง
