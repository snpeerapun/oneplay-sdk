# Godot 4

Two separate things:

| What you want | State |
|---|---|
| Put a Godot web build on One Play | **Available.** See [Publish](#publish-a-godot-game) |
| Sell items for credits inside the game | **Draft.** Test credits on your computer. On the live site it works only in games made by the One Play team |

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

1. Add a **Web** export preset and turn **Thread Support** off. A game hosted on One Play cannot use `SharedArrayBuffer`.
2. Use the **Compatibility** renderer. It is the one Godot has for the web. Look at the game in a browser before you send it: light and shadows differ from the editor.
3. Export with the file name `index.html` into an empty folder. If that folder is inside your project, put an empty file named `.gdignore` in it. Without it Godot adds `.import` files, which One Play does not accept, and may pack the old build into the new one.
4. Check, pack and send it:

```bash
node src/publish.mjs pack build/web game.zip      # prints what has to be corrected
node src/publish.mjs upload build/web "My Game"
```

Two notes are normal for every Godot build: *Uses eval* and *Connects to a server*. They come from the engine file `index.js`. Only `JavaScriptBridge.eval` in your own code does not work; use `JavaScriptBridge.get_interface` instead.

All limits and rules for hosted games are in [publish-api.md](publish-api.md#host-the-files-here). Two that matter for Godot: one zip is at most 60 MB, and a hosted game has no internet.

### Save the player's progress

On a game hosted here, files in `user://` are **gone when the player comes back**: the browser refuses IndexedDB there. Keep progress in `localStorage` instead, at most 512 KB for each player:

```gdscript
func save_text(key: String, text: String) -> void:
	if OS.has_feature("web"):
		JavaScriptBridge.get_interface("localStorage").setItem(key, text)

func load_text(key: String) -> String:
	if OS.has_feature("web"):
		var text: Variant = JavaScriptBridge.get_interface("localStorage").getItem(key)
		return text if text is String else ""
	return ""
```

Use `JSON.stringify` and `JSON.parse_string` for more than one value, and start the key with the name of your game. In the editor these functions keep nothing; use `user://` there. Tried on One Play with Godot 4.8.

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
| `site` | A web build that finds the shop on its One Play page | The site has the items, the prices and the bag. The list in your code is not used |
| `none` | A release build anywhere else, **also a game you host on One Play today** | Nothing is sold. `buy` answers `unavailable` |

A game must be complete and playable in mode `none`. Hide the shop there.

### Commands

| Command | Answer |
|---|---|
| `await op.begin(game, list)` | Call once, before the others |
| `op.sells(id)`, `op.owned(id)`, `op.items` | What is sold and how many the player has |
| `op.player` | The username, or `""` without an account |
| `await op.buy(id)` | `"paid"`, `"cancelled"`, `"login"` or `"unavailable"` |
| `await op.use(id)` | `true` when one was used up |
| `await op.refresh()` | Reads the bag again |
| `op.login()` | Opens the sign-in page of One Play and comes back to the game |
| `await op.start_round(board)`, `await op.end_round(score)` | Score table, mode `site` only. Elsewhere `end_round` answers `null` |

For automatic tests, answer the question of the stand-in in code: `op.confirm = func(item, credits): return true`.

### The web page

For mode `site` the page also needs [godot/oneplay-godot.js](../godot/oneplay-godot.js), loaded before the engine. Put the file next to `index.html` and add one line to your custom HTML shell:

```html
<script src="oneplay-godot.js"></script>
```

It is not needed for testing.
