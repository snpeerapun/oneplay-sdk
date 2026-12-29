class_name OnePlay
extends Node
## One Play for Godot 4 games, DRAFT 0: who plays, what is sold, buying and using things. The price and the last word stay with One Play.
##
##   var op := OnePlay.new(); add_child(op)
##   await op.begin("my-game", [{ id = "potion", name = "Potion", credits = 5, kind = "use", count = 3 }])
##   match await op.buy("potion"): "paid": …            # also "cancelled", "login", "unavailable"
##   if await op.use("potion"): drink()                   # one is used up; false when the bag is empty
##
## On One Play (a web build, with oneplay-godot.js in its page) the server keeps the bag and the list above is not used.
## While you build the game there is a stand-in: a test player with 100 test credits, kept in user://. No account, no money.
## A finished build away from One Play sells nothing: mode is "none".

signal changed ## what the player owns is different now

var mode := "none" ## "site", "test" or "none"
var player := "" ## the username, or "" for a visitor without an account
var items := {} ## id -> { id, name, credits, count, kind ("keep" or "use"), owned }
## tests only: answers the question of the stand-in, func(item: Dictionary, credits: int) -> bool
var confirm := Callable()
var test_credits := 100
var lang := "en"

signal _answered(id: int, text: String)
var _n := 0
var _cb: JavaScriptObject
var _js: JavaScriptObject
var _file := ""
var _list: Array = []
var _busy := false

func begin(game: String, list: Array = [], keep := true) -> void:
	_list = list
	if OS.has_feature("web"):
		_js = JavaScriptBridge.get_interface("OnePlayGodot")
		if _js and _js.here():
			mode = "site"
			_cb = JavaScriptBridge.create_callback(func(a: Array) -> void: _answered.emit(int(a[0]), str(a[1])))
			var me: Variant = await _ask("me")
			player = str(me.name) if me is Dictionary and me.get("name") else ""
			await refresh()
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

func sells(id: String) -> bool:
	return items.has(id)

func owned(id: String) -> int:
	return items[id].owned if items.has(id) else 0

## asks One Play again: after signing in, or after a purchase on another device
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

## the bag goes down at once, so that the game need not wait; it is put right when One Play says otherwise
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
## "login" or "username" when the player has to do something first, or null (away from One Play, or not counted)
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

func _ask(what: String, arg := "") -> Variant:
	_n += 1
	var id := _n
	_js.ask(what, arg, id, _cb)
	while true:
		var a: Array = await _answered
		if a[0] == id:
			return JSON.parse_string(a[1])
	return null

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
	d.title = "One Play · " + ("ทดสอบ" if th else "TEST")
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
