/* ===== TUGAS DARI STAF AI — staf asli lihat & konfirmasi (self-install, tidak mengubah renderHome) ===== */
var TUGAS_API = 'https://script.google.com/macros/s/AKfycbzwPmlHjnv7MLFsu60xuduwXfH7gnSqy6tKqKbYT9bOveaPEKIlzRDc0pL6SVb3BOfxDg/exec';
var TG_STATE = { list: [], busy: false };
var TG_WARNA = { Gede: '#3b2416', Sari: '#d7261e', Nyoman: '#6aa33a', Ketut: '#8a5a35', Dewi: '#c2185b', Ayu: '#5b6bbf', Darma: '#4b4b4b' };

async function tgApi(action, payload) {
  if (!/^https?:/.test(TUGAS_API)) throw new Error('Alamat Tugas AI belum disetel.');
  var body = Object.assign({ action: action, staffId: (S.staff && S.staff.id) || '', token: S.token || '' }, payload || {});
  var last;
  for (var i = 0; i < 3; i++) {
    try {
      var r = await fetch(TUGAS_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
      var j = await r.json();
      if (!j.ok) throw new Error(j.error || 'Gagal');
      return j.data;
    } catch (e) {
      last = e;
      if (!/UNAUTHORIZED|Failed to fetch|network|timeout|503|502/i.test(e.message || '')) throw e;
      await new Promise(function (res) { setTimeout(res, 800 * (i + 1)); });
    }
  }
  throw last;
}
function tgEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
function tgSaya(t) { var u = String(t.untuk || '').toLowerCase(); if (/^semua/.test(u)) return true; var p = String((S.staff && (S.staff.panggilan || S.staff.nama)) || '').toLowerCase(); return p && u.indexOf(p.split(' ')[0]) >= 0; }
function tgOwner() { try { return typeof roleAtLeast === 'function' ? roleAtLeast('owner') : (S.staff && S.staff.role === 'owner'); } catch (e) { return false; } }

async function renderTugasAI() {
  page('Tugas dari Staf AI', '<div class="card"><div class="muted">Memuat tugas…</div></div>');
  try { TG_STATE.list = await tgApi('tugas_list'); tgDraw(); }
  catch (e) { page('Tugas dari Staf AI', '<div class="card"><div class="muted">' + tgEsc(e.message) + '</div><button class="btn sm mt" onclick="renderTugasAI()">Coba lagi</button></div>'); }
}
function tgCard(t) {
  var c = TG_WARNA[t.dari] || '#3b2416';
  var badge = t.status === 'SELESAI' ? '<span class="badge b-ok">Selesai</span>' : t.status === 'KENDALA' ? '<span class="badge b-bad">Ada kendala</span>' : '<span class="badge">Baru</span>';
  var info = t.oleh ? '<div class="muted" style="font-size:12px;margin-top:6px">' + tgEsc(t.status === 'SELESAI' ? 'Dikonfirmasi' : 'Dilaporkan') + ' ' + tgEsc(t.oleh) + ' · ' + tgEsc(t.waktu) + (t.catatan ? '<br>Catatan: ' + tgEsc(t.catatan) : '') + '</div>' : '';
  var btn = t.status === 'SELESAI' ? '' : '<div class="row mt" style="gap:8px"><button class="btn ok sm" style="flex:1" onclick="tgKonfirmasi(\'' + tgEsc(t.id) + '\',\'SELESAI\')">✓ Selesai</button><button class="btn sm" style="flex:1" onclick="tgKonfirmasi(\'' + tgEsc(t.id) + '\',\'KENDALA\')">⚠️ Ada kendala</button></div>';
  return '<div class="card" style="border-left:4px solid ' + c + '"><div class="row"><div class="grow"><div class="muted" style="font-size:12px">Dari <b style="color:' + c + '">' + tgEsc(t.dari) + '</b> untuk <b>' + tgEsc(t.untuk) + '</b> · ' + tgEsc(t.tgl) + '</div></div>' + badge + '</div>'
    + '<div style="font-weight:600;margin-top:6px">' + tgEsc(t.tugas) + '</div><div class="muted" style="margin-top:4px">' + tgEsc(t.detail) + '</div>' + info + btn + '</div>';
}
function tgDraw() {
  var L = TG_STATE.list || [], saya = L.filter(tgSaya), lain = L.filter(function (t) { return !tgSaya(t); });
  var buka = function (a) { return a.filter(function (t) { return t.status !== 'SELESAI'; }); }, beres = function (a) { return a.filter(function (t) { return t.status === 'SELESAI'; }); };
  var html = '<div class="muted center" style="font-size:12px;margin-bottom:8px">Tugas dibuat staf AI tiap pagi dari data closing, nota, dan stok. Tekan Selesai atau Ada kendala supaya owner tahu.</div>';
  html += '<h3 class="sec-h">Tugas saya</h3>' + (buka(saya).map(tgCard).join('') || '<div class="card"><div class="muted">Tidak ada tugas terbuka untuk kamu.</div></div>');
  if (buka(lain).length) html += '<h3 class="sec-h">Tugas tim lain</h3>' + buka(lain).map(tgCard).join('');
  var done = beres(L);
  if (done.length) html += '<h3 class="sec-h">Sudah selesai</h3>' + done.map(tgCard).join('');
  html += '<button class="btn ghost mt" onclick="renderTugasAI()">Muat ulang</button>';
  page('Tugas dari Staf AI', html);
}
async function tgKonfirmasi(id, status) {
  if (TG_STATE.busy) return;
  TG_STATE._cat = '';
  var html = '<textarea id="tgCat" rows="3" style="width:100%" placeholder="' + (status === 'KENDALA' ? 'Tulis kendalanya (wajib)' : 'Catatan (opsional), contoh: sisa salmon 2 kg') + '"></textarea>';
  var ok = await ask(status === 'SELESAI' ? 'Tandai tugas selesai?' : 'Laporkan kendala', html, [{ label: 'Batal', value: null }, { label: 'Kirim', value: true, cls: 'primary' }]);
  if (!ok) return;
  var cat = (document.getElementById('tgCat') || {}).value || TG_STATE._cat || '';
  if (status === 'KENDALA' && !cat.trim()) { toast('Tulis kendalanya dulu ya'); return; }
  TG_STATE.busy = true; loading(true, 'Mengirim…');
  try {
    await tgApi('tugas_update', { id: id, status: status, catatan: cat.trim(), nama: (S.staff && (S.staff.panggilan || S.staff.nama)) || '' });
    loading(false); toast(status === 'SELESAI' ? 'Tercatat selesai. Terima kasih!' : 'Kendala terkirim ke owner.');
    TG_STATE.list = await tgApi('tugas_list'); tgDraw();
  } catch (e) { loading(false); toast(e.message || 'Gagal, coba lagi'); }
  TG_STATE.busy = false;
}
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'tgCat') TG_STATE._cat = e.target.value; });

(function () {
  async function inject() {
    try {
      var absen = document.getElementById('absenCard');
      if (!absen || document.getElementById('tgHome')) return;
      var el = document.createElement('div');
      el.id = 'tgHome'; el.className = 'card'; el.style.cursor = 'pointer'; el.style.borderLeft = '4px solid #d7261e';
      el.setAttribute('onclick', 'show(renderTugasAI)');
      el.innerHTML = '<div class="row"><div class="grow"><b>📋 Tugas dari Staf AI</b><div class="muted" id="tgHomeInfo">Memuat…</div></div><span class="badge" id="tgHomeN">…</span></div><button id="tgNotifBtn" class="btn sm mt" style="display:none;width:100%" onclick="tgAktifkanNotif(event)">🔔 Aktifkan notifikasi tugas di HP ini</button>';
      absen.parentNode.insertBefore(el, absen.nextSibling);
      try {
        if (!TG_STATE.list.length) TG_STATE.list = await tgApi('tugas_list');
        tgUpdateHome();
      } catch (e) { document.getElementById('tgHomeInfo').textContent = 'Tap untuk lihat tugas.'; document.getElementById('tgHomeN').textContent = '!'; }
    } catch (e) {}
  }
  function patch() {
    try {
      if (typeof window.renderHome === 'function' && !window.renderHome.__tgPatched) {
        var _rh = window.renderHome;
        window.renderHome = function () { var r = _rh.apply(this, arguments); setTimeout(inject, 50); return r; };
        window.renderHome.__tgPatched = true;
      }
      if (document.getElementById('absenCard')) inject();
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(patch, 300); }); else setTimeout(patch, 300);
})();


/* ===== NOTIFIKASI DI APP: popup + bunyi + notifikasi HP saat ada tugas baru ===== */
var TG_SEEN_KEY = 'tgSeen';
function tgSeen() { try { return JSON.parse(localStorage.getItem(TG_SEEN_KEY) || '{}'); } catch (e) { return {}; } }
function tgSaveSeen(o) { try { var k = Object.keys(o); if (k.length > 300) k.slice(0, k.length - 300).forEach(function (x) { delete o[x]; }); localStorage.setItem(TG_SEEN_KEY, JSON.stringify(o)); } catch (e) {} }
function tgAlertList(L) {
  var mine = L.filter(function (t) { return t.status === 'BARU' && tgSaya(t); });
  if (tgOwner()) mine = mine.concat(L.filter(function (t) { return t.status === 'KENDALA'; }));
  return mine;
}
function tgBeep() { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; var c = new C(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = 0.12; o.connect(g); g.connect(c.destination); o.start(); setTimeout(function () { o.frequency.value = 1175; }, 160); setTimeout(function () { o.stop(); c.close(); }, 380); } catch (e) {} }
async function tgSystemNotif(title, body) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    var opt = { body: body, tag: 'somtum-tugas', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', vibrate: [200, 100, 200] };
    if (reg && reg.showNotification) reg.showNotification(title, opt); else new Notification(title, opt);
  } catch (e) {}
}
async function tgCheck(silentFirst) {
  if (!S || !S.token || !S.staff) return;
  try {
    var L = await tgApi('tugas_list'); TG_STATE.list = L;
    var seen = tgSeen(), alerts = tgAlertList(L), baru = alerts.filter(function (t) { return !seen[t.id + ':' + t.status]; });
    try { if (navigator.setAppBadge) { alerts.length ? navigator.setAppBadge(alerts.length) : navigator.clearAppBadge(); } } catch (e) {}
    tgUpdateHome();
    if (!baru.length) return;
    baru.forEach(function (t) { seen[t.id + ':' + t.status] = 1; }); tgSaveSeen(seen);
    var judul = baru.length === 1 ? '📢 Tugas baru dari ' + baru[0].dari : '📢 ' + baru.length + ' tugas baru dari staf AI';
    var isi = baru.slice(0, 4).map(function (t) { return (t.status === 'KENDALA' ? '⚠️ KENDALA: ' : '• ') + t.tugas; }).join('\n');
    tgBeep();
    if (document.visibilityState !== 'visible') { tgSystemNotif(judul, isi); return; }
    tgSystemNotif(judul, isi);
    var html = '<div style="text-align:left">' + baru.slice(0, 6).map(function (t) { var c = TG_WARNA[t.dari] || '#3b2416'; return '<div style="border-left:4px solid ' + c + ';padding:6px 10px;margin:6px 0;background:#faf6f1;border-radius:8px"><div style="font-size:12px;color:' + c + '"><b>' + tgEsc(t.dari) + '</b> → ' + tgEsc(t.untuk) + (t.status === 'KENDALA' ? ' · <b style="color:#d7261e">KENDALA</b>' : '') + '</div><div style="font-weight:600">' + tgEsc(t.tugas) + '</div>' + (t.status === 'KENDALA' && t.catatan ? '<div class="muted" style="font-size:12px">' + tgEsc(t.catatan) + '</div>' : '') + '</div>'; }).join('') + (baru.length > 6 ? '<div class="muted">+' + (baru.length - 6) + ' lainnya</div>' : '') + '</div>';
    var go = await ask(judul, html, [{ label: 'Nanti', value: null }, { label: 'Lihat tugas', value: true, cls: 'primary' }]);
    if (go) show(renderTugasAI);
  } catch (e) {}
}
function tgUpdateHome() {
  try {
    var n = document.getElementById('tgHomeN'), info = document.getElementById('tgHomeInfo'); if (!n || !info) return;
    var L = TG_STATE.list || [], buka = L.filter(function (t) { return t.status !== 'SELESAI'; }), saya = buka.filter(tgSaya);
    n.textContent = saya.length + ' untuk kamu'; n.style.background = saya.length ? '#d7261e' : ''; n.style.color = saya.length ? '#fff' : '';
    info.textContent = buka.length ? buka.length + ' tugas terbuka. Tap untuk lihat & konfirmasi.' : 'Semua tugas sudah beres.';
    var bt = document.getElementById('tgNotifBtn');
    if (bt) bt.style.display = ('Notification' in window && Notification.permission === 'default') ? '' : 'none';
  } catch (e) {}
}
async function tgAktifkanNotif(ev) {
  if (ev) ev.stopPropagation();
  try { var p = await Notification.requestPermission(); toast(p === 'granted' ? 'Notifikasi aktif 🔔' : 'Notifikasi ditolak. Bisa diaktifkan di pengaturan browser.'); tgUpdateHome(); if (p === 'granted') tgSystemNotif('Somtum App', 'Notifikasi tugas sudah aktif.'); } catch (e) {}
}
(function () {
  var started = false;
  function start() {
    if (started) return; if (!S || !S.token) return; started = true;
    setTimeout(function () { tgCheck(); }, 1500);
    setInterval(function () { tgCheck(); }, 120000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') tgCheck(); });
  }
  setInterval(start, 2000);
})();
