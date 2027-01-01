// 会計(kaikei)・自治会館(kaikan)・名簿(meibo)のページの入口。index.html と同じく、Googleのログイン(Cookie)を付けずに画面を読み込んで表示する。
// 画面からの呼び出し(google.script.run)は、ここで同じ形に作り直し、doPost に送る。
// リンクの中身(#? の後ろ)はブラウザの中だけで使い、このサイトのサーバーには送られない。
(function () {
  var me = document.currentScript, EXEC = me.dataset.exec, TITLE = document.title;
  var msg = document.getElementById('msg'), again = document.getElementById('again');
  again.onclick = function () { location.reload(); };

  function query() {
    var h = location.hash, i = h.indexOf('?');
    return new URLSearchParams(i >= 0 ? h.slice(i + 1) : location.search);
  }
  function call(name, args) {
    return fetch(EXEC, { method: 'POST', credentials: 'omit', body: JSON.stringify({ call: name, args: args }) })
      .then(function (r) { return r.json(); })
      .catch(function () { throw new Error('通信が途切れました。処理が終わっていることがあるので、このページを開き直して確かめてください。'); })
      .then(function (d) { if (!d.ok) throw new Error(d.error); return d.result; });
  }
  function runner(ok, ng) {
    return new Proxy({}, { get: function (t, k) {
      if (k === 'withSuccessHandler') return function (f) { return runner(f, ng); };
      if (k === 'withFailureHandler') return function (f) { return runner(ok, f); };
      return function () { call(k, Array.prototype.slice.call(arguments)).then(ok || function () {}, ng || function (e) { console.error(e); }); };
    } });
  }
  var handled = false;
  window.google = { script: { run: runner(), history: {
    push: function (state, params) { history.pushState({ s: state }, '', location.pathname + '#?' + new URLSearchParams(params || {})); },
    setChangeHandler: function (fn) {
      handled = true;
      window.addEventListener('popstate', function (e) {
        if (!e.state) { location.reload(); return; }   // 別のリンクを開いた(# の後ろだけが変わった)
        fn({ state: e.state.s, location: { parameter: {}, parameters: {}, hash: '' } });
      });
    },
  } } };
  history.replaceState({ s: null }, '');

  var q = query();
  if (me.dataset.view) q.set('view', me.dataset.view);
  q.set('raw', '1');
  fetch(EXEC + '?' + q, { credentials: 'omit', cache: 'no-store' }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }).then(function (html) {
    if (html.indexOf('<!--KOUYOU-->') !== 0) throw new Error('unexpected');
    document.open();
    document.write('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>' + TITLE + '</title>' + html.replace(/<!DOCTYPE html>/i, ''));
    document.close();
    if (!handled) window.addEventListener('hashchange', function () { location.reload(); });
  }).catch(function () {
    msg.textContent = 'ページを開けませんでした。電波の良いところで、もう一度開いてください。';
    again.hidden = false;
  });
})();
