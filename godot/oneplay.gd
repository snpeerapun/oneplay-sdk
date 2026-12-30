class_name OnePlay
extends Node
## Oneable Play for Godot 4 games, DRAFT 0: who plays, what is sold, buying and using things. The price and the last word stay with Oneable Play.
##
##   var op := OnePlay.new(); add_child(op)
##   await op.begin("my-game", [{ id = "potion", name = "Potion", credits = 5, kind = "use", count = 3 }])
##   match await op.buy("potion"): "paid": …            # also "cancelled", "login", "unavailable"
##   if await op.use("potion"): drink()                   # one is used up; false when the bag is empty
##
## On Oneable Play (a web build, with oneplay-godot.js in its page) the server keeps the bag and the list above is not used.
## Inside the Oneable Play app the engine runs the game itself, without a page: the same questions go to the app (OnePlayHost) and are answered like the page does.
## Never ask the browser or the app yourself: place(), language(), rooms(), menu_ready(), leave(), write_text() below know the way in each of them.
## While you build the game there is a stand-in: a test player with 100 test credits, kept in user://. No account, no money.
## A finished build away from Oneable Play sells nothing: mode is "none".

signal changed ## what the player owns is different now

var mode := "none" ## "site", "test" or "none"
var player := "" ## the username, or "" for a visitor without an account
var sex := "" ## "m", "f" or "" (not said, or no account): only for the first figure and free clothes of a new player, who can change them in the game. Send other players the chosen figure, never this
var items := {} ## id -> { id, name, credits, count, kind ("keep" or "use"), owned }
## tests only: answers the question of the stand-in, func(item: Dictionary, credits: int) -> bool
var confirm := Callable()
var test_credits := 100
var lang := "en"

## The Oneable Play app round this game, or null in a browser and on a computer: lang(), rooms() (address of the rooms), ready() (the menu stands, the loading picture may go), quit(), login().
static func app() -> Object:
	return Engine.get_singleton("OnePlayHost") if Engine.has_singleton("OnePlayHost") else null

## The browser's window, or null when the game does not run in a page. Games ask here and never use JavaScriptBridge themselves, so that the same code runs in the app.
static func page() -> JavaScriptObject:
	return JavaScriptBridge.get_interface("window") if OS.has_feature("web") else null

## A function the page can call, with an Array of what it was given; keep the answer in a variable as long as it is needed. null without a page.
static func callback(fn: Callable) -> JavaScriptObject:
	return JavaScriptBridge.create_callback(fn) if OS.has_feature("web") else null

# ---------- the place the game runs in: the same calls in a browser, in the Oneable Play app and on your computer. Ready for use before begin()

## "app": the engine runs the game inside the Oneable Play app. "web": a browser. "local": the editor or a build on a computer.
static func place() -> String:
	return "app" if app() else ("web" if OS.has_feature("web") else "local")

## The two-letter language the player chose on Oneable Play, else that of the browser or the machine.
static func language() -> String:
	var l := str(app().lang()) if app() else (str(_web().lang()) if _web("lang") else "")
	return (l if l else OS.get_locale_language()).left(2).to_lower()

## Address of this game's own room server on Oneable Play, for a WebSocketPeer. "local" gets what you give, such as "ws://127.0.0.1:5331/ws".
static func rooms(local := "") -> String:
	return str(app().rooms()) if app() else (str(_web().rooms()) if _web("rooms") else local)

## The code of the room of a friend's link that opened the game, or "". The app does not pass one on yet.
static func invited() -> String:
	return str(_web().room()) if not app() and _web("room") else ""

## A link that opens the game on Oneable Play in this room, for a friend anywhere; only the code when there is no Oneable Play around the game.
static func room_link(code: String) -> String:
	var u := rooms()
	return "http" + u.trim_suffix("ws").substr(2) + "?room=" + code if u else code

## Say that the menu is drawn: the app takes its loading picture away, a page hears the event "oneplay-ready". Call it one frame after the menu was added.
static func menu_ready() -> void:
	if app():
		app().ready()
	elif _web("ready"):
		_web().ready()

## Back to Oneable Play; ends the program on a computer. Ask the player and keep the game first.
static func leave() -> void:
	if app():
		app().quit()
	elif _web("leave"):
		_web().leave()
	elif not OS.has_feature("web"):
		(Engine.get_main_loop() as SceneTree).quit()

## Small texts kept on this device: the browser's localStorage on the web (user:// is lost there), user:// in the app and on a computer. Start the key with the name of your game. False when the device keeps nothing.
static func write_text(key: String, text: String) -> bool:
	if OS.has_feature("web"):
		return bool(_web().write(key, text)) if _web("write") else false
	var f := FileAccess.open(_path(key) + "~", FileAccess.WRITE) # a game stopped in the middle leaves the old one whole
	if not f or not f.store_string(text):
		return false
	f.close()
	return DirAccess.rename_absolute(_path(key) + "~", _path(key)) == OK

static func read_text(key: String) -> String: ## "" when there is none
	if OS.has_feature("web"):
		return str(_web().read(key)) if _web("read") else ""
	return FileAccess.get_file_as_string(_path(key)) if FileAccess.file_exists(_path(key)) else ""

static func drop_text(key: String) -> void:
	if OS.has_feature("web"):
		if _web("drop"):
			_web().drop(key)
	elif FileAccess.file_exists(_path(key)):
		DirAccess.remove_absolute(_path(key))

static func _path(key: String) -> String:
	return "user://" + key.validate_filename() + ".txt"

## oneplay-godot.js of the page; null without it, or when it is an older one that has no such function
static func _web(has := "") -> JavaScriptObject:
	var w: JavaScriptObject = JavaScriptBridge.get_interface("OnePlayGodot") if OS.has_feature("web") else null
	return w if w and (not has or w[has] != null) else null

signal _answered
var _n := 0
var _got := {} ## id -> the answer; it may be there before anybody waits for it
var _cb: JavaScriptObject
var _js: Object ## the page, or the app
var _file := ""
var _list: Array = []
var _busy := false

func begin(game: String, list: Array = [], keep := true) -> void:
	_list = list
	if app():
		_js = app()
		_js.connect("answered", _answer)
		await _site()
		return
	if OS.has_feature("web"):
		_js = JavaScriptBridge.get_interface("OnePlayGodot")
		if _js and _js.here():
			_cb = callback(func(a: Array) -> void: _answer(int(a[0]), str(a[1])))
			await _site()
			return
	if not OS.is_debug_build(): # never play money in a finished game
		return
	mode = "test"
	player = "test-player"
	_file = "user://oneplay-test-%s.cfg" % game if keep else ""
	var c := ConfigFile.new()
	var own := {}
	if _file and c.load(_file) == OK:
		test_credits = c.get_value("test", "credits", 100)
		own = c.get_value("test", "owned", {})
	for x: Dictionary in list:
		items[x.id] = { id = x.id, name = x.name, credits = x.credits, count = x.get("count", 1), kind = x.kind, owned = own.get(x.id, 0) }
	changed.emit()

func _site() -> void:
	mode = "site"
	var me: Variant = await _ask("me")
	player = str(me.name) if me is Dictionary and me.get("name") else ""
	sex = str(me.sex) if me is Dictionary and me.get("sex") in ["m", "f"] else ""
	await refresh()

func sells(id: String) -> bool:
	return items.has(id)

func owned(id: String) -> int:
	return items[id].owned if items.has(id) else 0

## asks Oneable Play again: after signing in, or after a purchase on another device
func refresh() -> void:
	if mode != "site":
		return
	var l: Variant = await _ask("items")
	if l is Array:
		items.clear()
		for x: Dictionary in l:
			items[x.id] = { id = x.id, name = x.name, credits = int(x.credits), count = int(x.count), kind = x.kind, owned = int(x.owned) }
		changed.emit()

func login() -> void:
	if mode == "site":
		_js.login()

func buy(id: String) -> String:
	if _busy or mode == "none":
		return "unavailable"
	_busy = true
	var out := "unavailable"
	if mode == "site":
		var r: Variant = await _ask("buy", id)
		out = r if r is String else "unavailable"
		if out == "paid":
			await refresh()
	elif items.has(id) and not (items[id].kind == "keep" and items[id].owned):
		var x: Dictionary = items[id]
		if await _question(x):
			test_credits -= x.credits
			x.owned += x.count
			_keep()
			out = "paid"
			changed.emit()
		else:
			out = "cancelled"
	_busy = false
	return out

## the bag goes down at once, so that the game need not wait; it is put right when Oneable Play says otherwise
func use(id: String) -> bool:
	if owned(id) < 1 or items[id].kind != "use":
		return false
	items[id].owned -= 1
	changed.emit()
	if mode == "site":
		if await _ask("use", id) != true:
			await refresh()
			return false
	else:
		_keep()
	return true

## the score table: tell when a round begins and what it brought. After end_round: the places { month: { place, total, best }, year: … },
## "login" or "username" when the player has to do something first, or null (away from Oneable Play, or not counted)
var _round := ""
var _asking := false
func start_round(board: String) -> void:
	_round = ""
	if mode != "site":
		return
	_asking = true
	var r: Variant = await _ask("run", board)
	_round = str(r) if r is String else ""
	_asking = false

func end_round(score: int) -> Variant:
	while _asking:
		await get_tree().process_frame
	var run := _round
	_round = ""
	if mode != "site" or not run or score < 1:
		return null
	if run in ["login", "username"]:
		return run
	return await _ask("score", "%s %d" % [run, score])

## saves kept with the account, for playing on on another device. Two places: "me" (what stays) and "round" (a round to be continued).
## Always keep a copy on the device too: these answer null without an account, without a connection, and away from Oneable Play.
## load_saves: { who, slots = { me = { rev, data, at } } }. "who" names the account: keep the copies on the device apart by it.
func load_saves() -> Variant:
	if mode == "site":
		return await _ask("save_get")
	if mode == "test" and _file:
		return { who = "test", slots = _saves() }
	return null

## rev: the number last read, 0 when there was none. data: a Dictionary of plain values under 48 KB, or null to empty the place.
## Answers { rev }, or { newer = { rev, data, at } } when another device wrote since: put the two together and store again with that rev; or null.
func store_save(slot: String, data: Variant, rev: int) -> Variant:
	if mode == "site":
		return await _ask("save_set", JSON.stringify({ slot = slot, data = data, rev = rev }))
	if mode != "test" or not _file:
		return null
	var all := _saves()
	var was: Dictionary = all.get(slot, { rev = 0, data = null, at = 0 })
	if int(was.rev) != rev:
		return { newer = was }
	all[slot] = { rev = rev + 1, data = data, at = int(Time.get_unix_time_from_system() * 1000) }
	var f := FileAccess.open(_file + ".saves", FileAccess.WRITE)
	if not f:
		return null
	f.store_string(JSON.stringify(all))
	return { rev = rev + 1 }

func _saves() -> Dictionary:
	var d: Variant = JSON.parse_string(FileAccess.get_file_as_string(_file + ".saves")) if FileAccess.file_exists(_file + ".saves") else null
	return d if d is Dictionary else {}

func _ask(what: String, arg := "") -> Variant:
	_n += 1
	var id := _n
	if _js is JavaScriptObject:
		_js.ask(what, arg, id, _cb)
	else:
		_js.ask(what, arg, id)
	while not _got.has(id):
		await _answered
	var text: String = _got[id]
	_got.erase(id)
	return JSON.parse_string(text)

func _answer(id: int, text: String) -> void:
	_got[id] = text
	_answered.emit()

# ---------- the stand-in

func _keep() -> void:
	if not _file:
		return
	var c := ConfigFile.new()
	c.set_value("test", "credits", test_credits)
	var own := {}
	for id: String in items:
		if items[id].owned:
			own[id] = items[id].owned
	c.set_value("test", "owned", own)
	c.save(_file)

func _question(x: Dictionary) -> bool:
	if confirm.is_valid():
		return test_credits >= x.credits and confirm.call(x, test_credits)
	var th := lang == "th"
	var d := ConfirmationDialog.new()
	d.process_mode = Node.PROCESS_MODE_ALWAYS
	d.title = "Oneable Play · " + ("ทดสอบ" if th else "TEST")
	var short: bool = test_credits < x.credits
	d.dialog_text = "%s × %d\n%d %s\n%s %d" % [x.name, x.count, x.credits, "เครดิตทดสอบ" if th else "test credits", "คุณมี" if th else "You have", test_credits]
	d.ok_button_text = ("เติม 100 เครดิตทดสอบ" if th else "Add 100 test credits") if short else ("ซื้อ" if th else "Buy")
	d.cancel_button_text = "ยกเลิก" if th else "Cancel"
	add_child(d)
	d.popup_centered(Vector2i(380, 0))
	d.get_cancel_button().grab_focus()
	var done := [null]
	d.confirmed.connect(func() -> void: done[0] = true)
	d.canceled.connect(func() -> void: done[0] = false)
	while done[0] == null:
		await get_tree().process_frame
	d.queue_free()
	if done[0] and short:
		test_credits += 100
		_keep()
		return await _question(x)
	return done[0]
