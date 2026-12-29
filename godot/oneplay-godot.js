// One Play for Godot web games, DRAFT 0: lets oneplay.gd ask window.onePlay (which the One Play page provides). Load it before the engine starts.
// Every answer goes back as one text (JSON), because a Godot callback cannot wait for a promise.
(function () {
  var one = function () { return window.onePlay || null }, shop = function () { var o = one(); return o && o.shop && o.shop.buy ? o.shop : null }
  var tell = function (cb, id) { return function (v) { cb(id, JSON.stringify(v === undefined ? null : v)) } }
  var slug = (location.pathname.match(/^\/play\/([a-z0-9-]+)\//) || [])[1], todo = function (e) { return e.message === 'login' || e.message === 'username' ? e.message : null }
  var send = function (what, body) { return fetch('/api/games/' + slug + '/' + what, { method: 'POST', headers: { 'x-app': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw Error(j.error); return j }) }) }
  window.OnePlayGodot = {
    here: function () { return !!shop() },
    ask: function (what, arg, id, cb) {
      var yes = tell(cb, id), no = function () { yes(null) }, s = shop()
      try {
        if (what === 'me') return void (one() ? one().me.then(yes, no) : no())
        if (what === 'run') return void send('run', { board: arg }).then(function (j) { yes(j.run) }, function (e) { yes(todo(e)) })
        if (what === 'score') { var a = arg.split(' '); return void send('score', { run: a[0], score: +a[1] }).then(yes, function (e) { yes(todo(e)) }) }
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
