# Godot 4

Three separate things:

| What you want | State |
|---|---|
| Put a Godot web build on Oneable Play | **Available.** See [Publish](#publish-a-godot-game) |
| Sell items for credits inside the game | **Draft.** Test credits on your computer. On the live site it works only in games made by the Oneable Play team |
| Run the same project in the Oneable Play phone app, by the engine itself and without a web page | **Draft.** Only games made by the Oneable Play team, on Android. See [One project](#one-project-for-the-browser-and-the-app) |

Tried with Godot 4.8.

## Start a new game

1. Install the standard version of [Godot 4](https://godotengine.org/download), not the .NET one: C# projects cannot be exported to the web. Write in GDScript.
2. Make the project with the **Compatibility** renderer from the first day, so that the editor shows about what players will see.
3. Export to the web in the first week and open the game on a real phone. Do not leave this to the end.

### Make it run well on phones

- **Test on a cheap phone.** A computer with a small window does not show how slow a phone is.
- **Keep the download small.** The engine alone is 32 MB, about 10 MB zipped. Shrink pictures and sounds, and leave unused files out of the export.
- **Reuse meshes and materials.** Do not make new ones for every spark or bullet.
- **Do less for what is far away.** Characters that nobody sees do not need an update in every frame. Often the processor is the limit, not the graphics.
- **Follow every finger yourself.** With two fingers on the screen, `relative` of `InputEventScreenDrag` can be wrong in some phone browsers. Remember the last `position` for each `index` and subtract.
- **Do not count a finger twice.** Browsers can send a touch as a mouse event too. Ignore the mouse while a finger is down.

## Publish a Godot game

1. Add a **Web** export preset and turn **Thread Support** off. A game hosted on Oneable Play cannot use `SharedArrayBuffer`.
2. Use the **Compatibility** renderer. It is the one Godot has for the web. Look at the game in a browser before you send it: light and shadows differ from the editor.
3. Export with the file name `index.html` into an empty folder. If that folder is inside your project, put an empty file named `.gdignore` in it. Without it Godot adds `.import` files, which Oneable Play does not accept, and may pack the old build into the new one.
4. Check, pack and send it:

```bash
node src/publish.mjs pack build/web game.zip      # prints what has to be corrected
node src/publish.mjs upload build/web "My Game"
```

Two notes are normal for every Godot build: *Uses eval* and *Connects to a server*. They come from the engine file `index.js`. Only `JavaScriptBridge.eval` in your own code does not work; use `JavaScriptBridge.get_interface` instead.

All limits and rules for hosted games are in [publish-api.md](publish-api.md#host-the-files-here). Two that matter for Godot: one zip is at most 60 MB, and a hosted game has no internet.

### Save the player's progress

On a game hosted here, files in `user://` are **gone when the player comes back**: the browser refuses IndexedDB there. `oneplay.gd` keeps small texts in the right place for you, `localStorage` on the web and `user://` everywhere else:

```gdscript
OnePlay.write_text("my-game.save", JSON.stringify(progress))        # false when the device keeps nothing
var progress: Variant = JSON.parse_string(OnePlay.read_text("my-game.save"))   # null when there is none
```

A web page keeps at most 512 KB for each player. Start the key with the name of your game. The page needs `oneplay-godot.js`, see [The web page](#the-web-page).

## One project for the browser and the app

Computers play the web build. In the Oneable Play app the engine runs the game itself, without a browser, so `JavaScriptBridge` has nothing to talk to there. Never ask the browser yourself: these calls work in both, and in the editor, also before `begin()`.

| Call | Browser | Oneable Play app | Editor or a computer |
|---|---|---|---|
| `OnePlay.place()` | `"web"` | `"app"` | `"local"` |
| `OnePlay.language()` | Chosen on Oneable Play, else the browser's | Chosen in the app | The machine's |
| `OnePlay.rooms(local)` | Address of the game's own room server | The same server | The address you give |
| `OnePlay.invited()` | Room code of a friend's link, or `""` | `""` for now | `""` |
| `OnePlay.room_link(code)` | A link that opens this room | The same link | Only the code |
| `OnePlay.menu_ready()` | Event `oneplay-ready` on `window` | Takes the loading picture away | Nothing |
| `OnePlay.leave()` | The game's page on Oneable Play | Closes the game | Ends the program |
| `OnePlay.write_text(key, text)`, `read_text(key)`, `drop_text(key)` | `localStorage` | `user://`, a folder for each game | `user://` |

```gdscript
func _ready() -> void:
	lang = OnePlay.language()
	add_child(menu)
	await get_tree().process_frame
	OnePlay.menu_ready()
```

Buying, using, scores and saves with the account are the same commands in both, see below. In the app the purchase card is drawn by the app.

Check a project before you send it. It finds direct calls to the browser, an old copy of the SDK, the wrong renderer and threads:

```bash
node src/godot.mjs check path/to/project
```

## Try the shop (draft)

Copy [godot/oneplay.gd](../godot/oneplay.gd) into your project. Then:

```gdscript
var op := OnePlay.new()

func _ready() -> void:
	add_child(op)
	op.changed.connect(_show_bag)                 # what the player owns is different now
	await op.begin("my-game", [
		{ id = "potion", name = "Potion", credits = 5, kind = "use", count = 3 },
		{ id = "red-cape", name = "Red cape", credits = 19, kind = "keep" },
	])

func _on_buy_pressed() -> void:
	match await op.buy("potion"):
		"paid": _show_bag()
		"login": op.login()                       # visitor without an account
		"cancelled": pass
		"unavailable": _say("This cannot be bought now")

func _on_drink_pressed() -> void:
	if await op.use("potion"):                    # one is used up; false when the bag is empty
		_heal()
```

`kind` is `keep` (bought once) or `use` (used up). `count` is how many one purchase gives.

### Three modes

`op.mode` says where the game is running:

| `mode` | When | What happens |
|---|---|---|
| `test` | The editor or a debug build | A test player with 100 test credits, kept in `user://`. No account and no money |
| `site` | A web build that finds the shop on its Oneable Play page, or a game inside the Oneable Play app | The site has the items, the prices and the bag. The list in your code is not used |
| `none` | A release build anywhere else, **also a game you host on Oneable Play today** | Nothing is sold. `buy` answers `unavailable` |

A game must be complete and playable in mode `none`. Hide the shop there.

### Commands

| Command | Answer |
|---|---|
| `await op.begin(game, list)` | Call once, before the others |
| `op.sells(id)`, `op.owned(id)`, `op.items` | What is sold and how many the player has |
| `op.player` | The username, or `""` without an account |
| `op.sex` | `"m"`, `"f"` or `""` (not said). Picks the first figure and free clothes of a new player; the player can change them. Other players get the chosen figure, never this value |
| `await op.buy(id)` | `"paid"`, `"cancelled"`, `"login"` or `"unavailable"` |
| `await op.use(id)` | `true` when one was used up |
| `await op.refresh()` | Reads the bag again |
| `op.login()` | Opens the sign-in page of Oneable Play and comes back to the game |
| `await op.load_saves()` | Mode `site` and `test`. The player's saves kept with the account: `{ who, slots }`, or `null` without an account or connection. Not switched on yet on the live site |
| `await op.store_save(slot, data, rev)` | `slot` is `"me"` or `"round"`, `data` a Dictionary under 48 KB or `null`. `{ rev }`, `{ newer }` when another device wrote since, or `null` |
| `await op.start_round(board)`, `await op.end_round(score)` | Score table, mode `site` only. Elsewhere `end_round` answers `null` |

For automatic tests, answer the question of the stand-in in code: `op.confirm = func(item, credits): return true`.

### The web page

For mode `site` the page also needs [godot/oneplay-godot.js](../godot/oneplay-godot.js), loaded before the engine. Put the file next to `index.html` and add one line to your custom HTML shell:

```html
<script src="oneplay-godot.js"></script>
```

It is not needed for testing, and not in the app. For your loading picture, listen to `oneplay-ready`. `OnePlayGodot.phone()` is true on a phone or tablet: ask it before you start the engine, if phones should play somewhere else.
