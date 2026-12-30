// Oneable Play for Godot web games, DRAFT 0: lets oneplay.gd ask window.onePlay (which the Oneable Play page provides). Load it before the engine starts.
// Only the web build needs it: in the Oneable Play app the engine runs the game without a page and oneplay.gd asks the app instead.
// Every answer goes back as one text (JSON), because a Godot callback cannot wait for a promise.
(function () {
  var one = function () { return window.onePlay || null }, shop = function () { var o = one(); return o && o.shop && o.shop.buy ? o.shop : null }
  var tell = function (cb, id) { return function (v) { cb(id, JSON.stringify(v === undefined ? null : v)) } }
  var slug = (location.pathname.match(/^\/play\/([a-z0-9-]+)\//) || [])[1], todo = function (e) { return e.message === 'login' || e.message === 'username' ? e.message : null }
  var send = function (what, body) { return fetch('/api/games/' + slug + '/' + what, { method: 'POST', headers: { 'x-app': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw Error(j.error); return j }) }) }
  var q = new URLSearchParams(location.search), kept = function (f, no) { try { return f(localStorage) } catch (e) { return no } } // storage may be full or forbidden
  window.OnePlayGodot = {
    // the same names as in the app (OnePlayHost)
    lang: function () { return (q.get('lang') || kept(function (s) { return s.getItem('gs.lang') }) || navigator.language || 'en').slice(0, 2) },
    rooms: function () { return location.origin.replace(/^http/, 'ws') + location.pathname.replace(/[^\/]*$/, '') + 'ws' },
    room: function () { var c = q.get('room') || ''; return /^[\w-]{1,32}$/.test(c) ? c : '' },
    ready: function () { dispatchEvent(new CustomEvent('oneplay-ready')) }, // the page takes its loading picture away
    leave: function () { location.assign(slug ? '/g/' + slug : '/') },
    read: function (k) { return kept(function (s) { return s.getItem(k) || '' }, '') },
    write: function (k, v) { return kept(function (s) { s.setItem(k, v); return true }, false) },
    drop: function (k) { kept(function (s) { s.removeItem(k) }) },
    // a phone or tablet, where the player should have the app (an iPad calls itself a Macintosh). For the page, before it starts the engine
    phone: function () { return navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent) },
    here: function () { return !!shop() },
    ask: function (what, arg, id, cb) {
      var yes = tell(cb, id), no = function () { yes(null) }, s = shop()
      try {
        if (what === 'me') return void (one() ? one().me.then(yes, no) : no())
        if (what === 'run') return void send('run', { board: arg }).then(function (j) { yes(j.run) }, function (e) { yes(todo(e)) })
        if (what === 'score') { var a = arg.split(' '); return void send('score', { run: a[0], score: +a[1] }).then(yes, function (e) { yes(todo(e)) }) }
        var k = one() && one().save
        if (what === 'save_get') return void (k ? k.get().then(yes, no) : no())
        if (what === 'save_set') { var w = JSON.parse(arg); return void (k ? k.set(w.slot, w.data, w.rev).then(yes, no) : no()) }
        if (!s) return no()
        if (what === 'items') s.items().then(yes, no)
        else if (what === 'buy') s.buy(arg).then(yes, no)
        else if (what === 'use') s.use(arg).then(yes, no)
        else no()
      } catch (e) { no() }
    },
    login: function () { var o = one(); if (o && o.login) o.login() }
  }
})()
