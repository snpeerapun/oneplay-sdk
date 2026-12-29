# Godot 4

Two separate things:

| What you want | State |
|---|---|
| Put a Godot web build on One Play | **Available.** See [Publish](#publish-a-godot-game) |
| Sell items for credits inside the game | **Draft.** Test credits on your computer. On the live site it works only in games made by the One Play team |

Tried with Godot 4.8.

## Publish a Godot game

1. Add a **Web** export preset and turn **Thread Support** off. A game hosted on One Play cannot use `SharedArrayBuffer`.
2. Use the **Compatibility** renderer. It is the one Godot has for the web. Look at the game in a browser before you send it: light and shadows differ from the editor.
3. Export with the file name `index.html` into an empty folder.
4. Check, pack and send it:

```bash
node src/publish.mjs pack build/web game.zip      # prints what has to be corrected
node src/publish.mjs upload build/web "My Game"
```

All limits and rules for hosted games are in [publish-api.md](publish-api.md#host-the-files-here). Two that matter for Godot: one zip is at most 60 MB, and a hosted game has no internet.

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
