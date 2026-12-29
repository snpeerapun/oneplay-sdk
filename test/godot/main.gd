extends Control
## One project for every place: says on the screen, in the log and to the page what the SDK found where it runs. Used by test/godot.test.mjs and on a phone.
var op := OnePlay.new()

func _ready() -> void:
	var l := Label.new()
	l.set_anchors_preset(PRESET_FULL_RECT)
	l.offset_left = 60
	l.offset_top = 60
	l.add_theme_font_size_override("font_size", 30)
	add_child(l)
	add_child(op)
	var before := OnePlay.read_text("sdk-test.count") # from the round before
	var kept := OnePlay.write_text("sdk-test.count", str(int(before) + 1))
	var out := { place = OnePlay.place(), lang = OnePlay.language(), rooms = OnePlay.rooms("ws://local/ws"), invited = OnePlay.invited(), kept = kept, count = OnePlay.read_text("sdk-test.count") }
	await op.begin("sdk-test", [{ id = "potion", name = "Potion", credits = 5, kind = "use", count = 3 }], false)
	out.merge({ mode = op.mode, player = op.player, sells = op.items.keys(), saves = await op.load_saves(), run = "" })
	await op.start_round("best")
	out.run = op._round
	l.text = JSON.stringify(out, "  ")
	print("SDKTEST ", JSON.stringify(out))
	if OnePlay.page():
		OnePlay.page().sdkTest = JSON.stringify(out)
	await get_tree().process_frame
	OnePlay.menu_ready()
