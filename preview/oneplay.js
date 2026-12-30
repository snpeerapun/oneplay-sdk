// Oneable Play player API, DRAFT 0: a stand-in for trying the commands on your own computer.
// There is no server, no account and no money. The test player starts with 100 test credits, kept in this browser.
// Do not ship this file: a player can change everything it stores.
;(function (root) {
  function init(o) {
    if (!o || !/^[a-z0-9-]{1,60}$/.test(o.game || '')) return Promise.reject(new Error("init needs game: 'my-game'"))
    var lang = String(o.lang || (root.navigator && root.navigator.language) || 'en').slice(0, 2).toLowerCase(), named = function (n, id) { return typeof n === 'string' ? n : n ? n[lang] || n.en || id : id }
    var place = 'oneplay-test:' + o.game, items = (o.items || []).map(function (x) {
      if (!x.id || !Number.isInteger(x.credits) || x.credits < 1 || (x.kind !== 'keep' && x.kind !== 'use')) throw new Error('item needs id, credits (a whole number from 1) and kind: keep or use')
      if (x.count !== undefined && (!Number.isInteger(x.count) || x.count < 1 || x.kind !== 'use')) throw new Error('count: how many one purchase gives, a whole number from 1, only for kind use')
      return { id: x.id, name: named(x.name, x.id), credits: x.credits, kind: x.kind, count: x.count || 1 }
    })
    var s = { credits: 100, owned: {}, keys: {}, orders: 0 }, busy = false
    try { s = Object.assign(s, JSON.parse(root.localStorage.getItem(place) || '{}')) } catch (e) { /* start fresh */ }
    function keep() { try { root.localStorage.setItem(place, JSON.stringify(s)) } catch (e) { /* this visit only */ } }
    function find(id) { return items.find(function (x) { return x.id === id }) }
    function has(id) { return Object.prototype.hasOwnProperty.call(s.owned, id) ? s.owned[id] : 0 }
    var op = {
      player: { id: 'p_test', name: 'test-player', lang: lang },
      login: function () { return Promise.resolve(op.player) },
      shop: {
        items: function () { return Promise.resolve(items.map(function (x) { return Object.assign({}, x, { owned: has(x.id) }) })) },
        buy: function (id) {
          var x = find(id); if (!x || busy || (x.kind === 'keep' && has(id))) return Promise.resolve({ status: 'unavailable' })
          busy = true
          // on the real service the player can top up here; test credits are free
          var enough = s.credits >= x.credits ? Promise.resolve(true) : root.OnePlay.confirm ? Promise.resolve(false) : ask(lang, x, s.credits, true).then(function (yes) { if (yes) { s.credits += 100; keep() } return yes })
          return enough.then(function (go) { return go ? ask(lang, x, s.credits) : null }).then(function (yes) {
            if (yes === null) return { status: 'short' }
            if (!yes) return { status: 'cancelled' }
            s.credits -= x.credits; s.owned[id] = has(id) + x.count; s.orders++; keep()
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
  var WORDS = {
    en: ['TEST', 'Buy this?', 'test credits', 'You have', 'Not enough test credits', 'Add 100 test credits', 'Cancel', 'Buy'],
    th: ['ทดสอบ', 'ซื้อชิ้นนี้ไหม', 'เครดิตทดสอบ', 'คุณมี', 'เครดิตทดสอบไม่พอ', 'เติม 100 เครดิตทดสอบ', 'ยกเลิก', 'ซื้อ']
  }
  /** the confirmation: on the real service this screen belongs to Oneable Play and a game cannot press it */
  function ask(lang, x, credits, short) {
    if (root.OnePlay.confirm) return Promise.resolve(root.OnePlay.confirm(x, credits)) // for automatic tests
    var w = WORDS[lang] || WORDS.en, before = document.activeElement
    function el(tag, text, css) { var e = document.createElement(tag); e.textContent = text; e.style.cssText = css || ''; return e }
    return new Promise(function (done) {
      var big = 'font:inherit;min-height:44px;padding:.5rem 1.2rem;border-radius:10px;cursor:pointer;border:1px solid light-dark(#cfccc2,#444a57);background:transparent;color:inherit;'
      var d = el('dialog', '', 'color-scheme:light dark;font:16px/1.5 system-ui,sans-serif;width:min(22rem,calc(100vw - 2rem));box-sizing:border-box;border:1px solid light-dark(#cfccc2,#444a57);border-radius:16px;padding:1.2rem;background:light-dark(#fff,#1f2229);color:light-dark(#17191f,#f1f1ee);text-align:left')
      var no = el('button', w[6], big), yes = el('button', short ? w[5] : w[7], big + 'background:light-dark(#c9341a,#ff6a4a);border-color:transparent;color:light-dark(#fff,#1b0d09);font-weight:600'), row = el('div', '', 'display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1rem;justify-content:flex-end')
      d.setAttribute('aria-label', w[1]); d.dir = lang === 'ur' ? 'rtl' : 'ltr'; no.type = yes.type = 'button'; yes.disabled = true
      setTimeout(function () { yes.disabled = false }, 500) // a hand that is still playing does not buy
      no.onclick = function () { d.close() }; yes.onclick = function () { d.close('yes') }; d.addEventListener('close', function () { d.remove(); if (before && before.focus) before.focus(); done(d.returnValue === 'yes') })
      row.append(no, yes); d.append(el('small', 'Oneable Play · ' + w[0]), el('h2', short ? w[4] : w[1], 'font-size:1.2rem;margin:.2rem 0 .6rem'), el('div', x.name + (x.count > 1 ? ' × ' + x.count : ''), 'font-weight:600'), el('div', x.credits + ' ' + w[2]), el('div', w[3] + ' ' + credits, 'opacity:.75'), row); document.body.append(d); d.showModal(); no.focus()
    })
  }
  root.OnePlay = { init: function (o) { try { return init(o) } catch (e) { return Promise.reject(e) } }, draft: true }
})(typeof window === 'undefined' ? globalThis : window)
