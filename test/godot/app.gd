extends SceneTree
## The way through the app without a phone: a stand-in for OnePlayHost that answers like the app (one question may be answered at once, others later and out of order).
class Host:
	extends Object
	signal answered(id: int, text: String)
	var told: Array[String] = []
	var have := 1
	var late: Array = []
	func lang() -> String: return "th"
	func rooms() -> String: return "wss://example.test/play/g/ws"
	func ready() -> void: told.append("ready")
	func quit() -> void: told.append("quit")
	func login() -> void: told.append("login")
	func ask(what: String, arg: String, id: int) -> void:
		var a: Variant = null
		match what:
			"me": a = { name = "ann", sex = "f" }
			"items": a = [{ id = "potion", name = "ยา", credits = 5, count = 3, kind = "use", owned = have }]
			"buy": have += 3; a = "paid"
			"use": have -= 1; a = have >= 0
			"run": a = "r1"
			"score": a = { month = { place = 1 }, got = arg }
			"save_get": a = { who = "7", slots = {} }
			"save_set": a = { rev = int(JSON.parse_string(arg).rev) + 1 }
		if what in ["use", "save_get"]:
			late.push_front([id, JSON.stringify(a)])
		else:
			answered.emit(id, JSON.stringify(a))
	func flush() -> void:
		for x: Array in late: answered.emit(x[0], x[1])
		late.clear()

var bad := 0
func same(name: String, got: Variant, want: Variant) -> void:
	if JSON.stringify(got) != JSON.stringify(want):
		bad += 1
		printerr("WRONG %s: %s, not %s" % [name, got, want])

func _initialize() -> void:
	_run()

func _run() -> void:
	await process_frame
	same("place alone", OnePlay.place(), "local")
	same("rooms alone", OnePlay.rooms("ws://x"), "ws://x")
	same("link alone", OnePlay.room_link("1234"), "1234")
	var h := Host.new()
	Engine.register_singleton("OnePlayHost", h)
	same("place", OnePlay.place(), "app")
	same("language", OnePlay.language(), "th")
	same("rooms", OnePlay.rooms("ws://x"), "wss://example.test/play/g/ws")
	same("link", OnePlay.room_link("1234"), "https://example.test/play/g/?room=1234")
	same("invited", OnePlay.invited(), "")
	var op := OnePlay.new()
	root.add_child(op)
	await op.begin("g", [{ id = "not-this", name = "x", credits = 1, kind = "use" }])
	same("mode", [op.mode, op.player, op.sex, op.sells("potion"), op.sells("not-this")], ["site", "ann", "f", true, false])
	same("buy", [await op.buy("potion"), op.owned("potion")], ["paid", 4])
	var got := {}
	(func() -> void: got.use = await op.use("potion")).call()
	(func() -> void: got.saves = await op.load_saves()).call()
	await process_frame
	h.flush()
	await process_frame
	same("answers out of order", [got.get("use"), got.get("saves"), op.owned("potion")], [true, { who = "7", slots = {} }, 3])
	same("store_save", await op.store_save("me", { a = 1 }, 4), { rev = 5.0 })
	await op.start_round("best")
	same("score", (await op.end_round(12)).got, "r1 12")
	same("write", OnePlay.write_text("sdk-test/a:b", "สวัสดี"), true)
	same("read", OnePlay.read_text("sdk-test/a:b"), "สวัสดี")
	OnePlay.drop_text("sdk-test/a:b")
	same("dropped", OnePlay.read_text("sdk-test/a:b"), "")
	OnePlay.menu_ready()
	op.login()
	OnePlay.leave()
	same("told", h.told, ["ready", "login", "quit"])
	Engine.unregister_singleton("OnePlayHost")
	h.free()
	print("APP-TEST ", "ok" if not bad else "%d wrong" % bad)
	quit(1 if bad else 0)
