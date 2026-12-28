// One Play player API, DRAFT 0: a stand-in for trying the commands on your own computer.
// There is no server, no account and no money. The test player starts with 100 test credits, kept in this browser.
// Do not ship this file: a player can change everything it stores.
;(function (root) {
  function init(o) {
    if (!o || !/^[a-z0-9-]{1,60}$/.test(o.game || '')) return Promise.reject(new Error("init needs game: 'my-game'"))
    var place = 'oneplay-test:' + o.game, items = (o.items || []).map(function (x) {
      if (!x.id || !Number.isInteger(x.credits) || x.credits < 1 || (x.kind !== 'keep' && x.kind !== 'use')) throw new Error('item needs id, credits (a whole number from 1) and kind: keep or use')
      return { id: x.id, name: x.name || x.id, credits: x.credits, kind: x.kind }
    })
    var s = { credits: 100, owned: {}, keys: {}, orders: 0 }, busy = false
    try { s = Object.assign(s, JSON.parse(root.localStorage.getItem(place) || '{}')) } catch (e) { /* start fresh */ }
    function keep() { try { root.localStorage.setItem(place, JSON.stringify(s)) } catch (e) { /* this visit only */ } }
    function find(id) { return items.find(function (x) { return x.id === id }) }
    function has(id) { return Object.prototype.hasOwnProperty.call(s.owned, id) ? s.owned[id] : 0 }
    var op = {
      player: { id: 'p_test', name: 'test-player', lang: 'en' },
      login: function () { return Promise.resolve(op.player) },
      shop: {
        items: function () { return Promise.resolve(items.map(function (x) { return Object.assign({}, x, { owned: has(x.id) }) })) },
        buy: function (id) {
          var x = find(id); if (!x || busy || (x.kind === 'keep' && has(id))) return Promise.resolve({ status: 'unavailable' })
          if (s.credits < x.credits) return Promise.resolve({ status: 'short' })
          busy = true
          return ask(x, s.credits).then(function (yes) {
            if (!yes) return { status: 'cancelled' }
            s.credits -= x.credits; s.owned[id] = has(id) + 1; s.orders++; keep()
            return { status: 'paid', order: 'or_test_' + s.orders, receipt: 'test-receipt-not-signed' }
          }).finally(function () { busy = false })
        },
        use: function (id, more) {
          var x = find(id), key = more && more.key; if (!key) return Promise.reject(new Error('use needs a key'))
          var k = id + '/' + key; if (Object.prototype.hasOwnProperty.call(s.keys, k)) return Promise.resolve({ ok: true, left: has(id) })
          if (!x || x.kind !== 'use' || !has(id)) return Promise.resolve({ ok: false, left: has(id) })
          s.owned[id]--; s.keys[k] = 1; keep(); return Promise.resolve({ ok: true, left: s.owned[id] })
        }
      }
    }
    return Promise.resolve(op)
  }
  /** the confirmation: on the real service this screen belongs to One Play and a game cannot press it */
  function ask(x, credits) {
    if (root.OnePlay.confirm) return Promise.resolve(root.OnePlay.confirm(x, credits)) // for automatic tests
    return new Promise(function (done) {
      var d = document.createElement('dialog'), p = document.createElement('p'), no = document.createElement('button'), yes = document.createElement('button')
      p.textContent = 'TEST: ' + x.name + ' for ' + x.credits + ' test credits? You have ' + credits + '.'; no.textContent = 'Cancel'; yes.textContent = 'Buy'; yes.disabled = true
      setTimeout(function () { yes.disabled = false }, 500) // a hand that is still playing does not buy
      no.onclick = function () { d.close() }; yes.onclick = function () { d.close('yes') }; d.addEventListener('close', function () { d.remove(); done(d.returnValue === 'yes') })
      d.append(p, no, ' ', yes); document.body.append(d); d.showModal()
    })
  }
  root.OnePlay = { init: function (o) { try { return init(o) } catch (e) { return Promise.reject(e) } }, draft: true }
})(typeof window === 'undefined' ? globalThis : window)
