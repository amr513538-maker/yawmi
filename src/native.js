// الجزء الأصلي من يومي: تنبيهات أسبوعية من المخزن الموحد، إشعار المؤقت بأزراره، والنسخ الاحتياطي لملف
import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { App } from '@capacitor/app';
import { Geolocation } from '@capacitor/geolocation';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

const native = () => Capacitor.isNativePlatform();
const TIMER_ID = 9100;

// خطة التنبيهات: قايمة {weekday(1=الأحد), hour, minute, title, body}
// التنبيهات بالتاريخ لـ14 يوم قدام (الحساب كله في Y.notifPlan في core.js). weekday/hour/minute للعرض والاختبار بس.
export function plan(Y, now) {
  return Y.notifPlan(now).list.map((x) => {
    const d = new Date(x.at);
    return Object.assign({}, x, { weekday: d.getDay() + 1, hour: d.getHours(), minute: d.getMinutes() });
  });
}

async function allowed(ask) {
  let p = await LocalNotifications.checkPermissions();
  if (p.display !== 'granted' && ask) p = await LocalNotifications.requestPermissions();
  return p.display === 'granted';
}
async function channel() {
  try { await LocalNotifications.createChannel({ id: 'yawmi', name: 'تنبيهات يومي', importance: 4, visibility: 1 }); } catch (e) {}
  try { await LocalNotifications.createChannel({ id: 'yawmi-pray', name: 'مواعيد الصلاة', importance: 4, visibility: 1 }); } catch (e) {}
  try { await LocalNotifications.createChannel({ id: 'yawmi-timer', name: 'مؤقت يومي', importance: 2, visibility: 1 }); } catch (e) {}
}
async function status() {
  if (!native()) return { native: false };
  const out = { native: true, display: false, exact: true };
  try { out.display = await allowed(false); } catch (e) {}
  try { const x = await LocalNotifications.checkExactNotificationSetting(); out.exact = x.exact_alarm === 'granted'; } catch (e) {}
  return out;
}
async function ask(i) {
  if (!native()) return { native: false };
  try {
    if (+i === 1) await LocalNotifications.changeExactNotificationSetting();
    else await LocalNotifications.requestPermissions();
  } catch (e) {}
  const s = await status();
  if (s.display) sync().catch(() => {});
  return s;
}

async function sync() {
  if (!native() || !window.Y) return { native: false };
  const pend = await LocalNotifications.getPending();
  const old = pend.notifications.filter((x) => x.id < 9000);
  if (old.length) await LocalNotifications.cancel({ notifications: old.map((x) => ({ id: x.id })) });
  const P = window.Y.notifPlan(), list = P.list.concat(P.tail ? [P.tail] : []);
  if (!list.length) return { native: true, count: 0 };
  if (!(await allowed(true))) return { native: true, granted: false };
  await channel();
  await LocalNotifications.schedule({
    notifications: list.map((x, i) => ({
      id: i + 1, title: x.title, body: x.body, channelId: x.kind === 'pray' ? 'yawmi-pray' : 'yawmi', smallIcon: 'ic_stat_yawmi', iconColor: '#0F7A5C',
      schedule: { at: new Date(x.at), allowWhileIdle: true },
    })),
  });
  return { native: true, granted: true, count: P.list.length, until: P.until };
}

async function test() {
  if (!native()) return { native: false };
  if (!(await allowed(true))) return { native: true, granted: false };
  await channel();
  await LocalNotifications.schedule({
    notifications: [{ id: 9001, title: 'تنبيه تجريبي من يومي', body: 'التنبيهات شغالة', channelId: 'yawmi', smallIcon: 'ic_stat_yawmi', iconColor: '#0F7A5C', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }],
  });
  return { native: true, granted: true };
}

// إشعار المؤقت: ثابت في شريط الإشعارات طول ما المؤقت شغال، وفيه زرارين
async function timer(info) {
  if (!native()) return { native: false };
  try { await LocalNotifications.cancel({ notifications: [{ id: TIMER_ID }] }); } catch (e) {}
  if (!info || (!info.on && !info.paused)) return { native: true, on: false };
  if (!(await allowed(true))) return { native: true, granted: false };
  await channel();
  try {
    await LocalNotifications.registerActionTypes({ types: [
      { id: 'YTIMER', actions: [{ id: 'pause', title: 'إيقاف مؤقت' }, { id: 'stop', title: 'إنهاء' }] },
      { id: 'YTIMERP', actions: [{ id: 'resume', title: 'تكملة' }, { id: 'stop', title: 'إنهاء' }] },
    ] });
  } catch (e) {}
  const extra = { day: info.day, id: info.id, name: info.name, end: info.end };
  let n;
  if (info.on) {
    const d = new Date(info.since), hh = d.getHours(), tx = (hh % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + (hh < 12 ? ' ص' : ' م');
    n = { title: 'المؤقت شغال: ' + info.name, body: 'بدأ ' + tx + '. دوس للتحكم.', ongoing: true, actionTypeId: 'YTIMER' };
  } else {
    n = { title: 'المؤقت واقف: ' + info.name, body: 'اتسجل ' + hms(info.acc || 0) + '. دوس «تكملة» عشان يكمل.', ongoing: false, actionTypeId: 'YTIMERP' };
  }
  await LocalNotifications.schedule({
    notifications: [Object.assign(n, { id: TIMER_ID, channelId: 'yawmi-timer', smallIcon: 'ic_stat_yawmi', iconColor: '#0F7A5C', autoCancel: false, extra })],
  });
  return { native: true, on: !!info.on, paused: !info.on };
}
function hms(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), p = (x) => String(x).padStart(2, '0');
  return (h ? h + ':' : '') + p(Math.floor((s % 3600) / 60)) + ':' + p(s % 60);
}
// أزرار إشعار المؤقت: pause / resume / stop. بترجع حالة الإشعار الجديدة {on, paused, ...} أو null لو يتقفل
export function timerAction(Y, act, extra, now) {
  if (!Y || !extra || !extra.day || !extra.id) return null;
  const rec = Y.day(extra.day), t = rec.timer[extra.id] || { acc: 0, start: 0 };
  if (t.start) { t.acc = (t.acc || 0) + (now - t.start); t.start = 0; }
  // تكملة بس لو لسه نفس اليوم، ومؤقت واحد شغال في نفس الوقت
  if (act === 'resume' && Y.clock().today === extra.day) {
    Object.keys(rec.timer).forEach((k) => { const o = rec.timer[k]; if (k !== extra.id && o && o.start) { o.acc = (o.acc || 0) + (now - o.start); o.start = 0; } });
    t.start = now;
  }
  rec.timer[extra.id] = t;
  Y.saveDay(extra.day, rec);
  if (act === 'stop' || (act === 'resume' && !t.start)) return null;
  return { on: !!t.start, paused: !t.start, name: extra.name || '', day: extra.day, id: extra.id, end: extra.end, since: t.start ? t.start - t.acc : 0, acc: t.acc };
}
function refreshFrame() {
  const f = document.getElementById('frame');
  try { if (f && f.contentWindow) f.contentWindow.postMessage({ yawmiRefresh: 1 }, '*'); } catch (e) {}
}
if (native()) {
  LocalNotifications.addListener('localNotificationActionPerformed', (ev) => {
    const nn = ev && ev.notification;
    if (!nn || nn.id !== TIMER_ID || ['pause', 'resume', 'stop'].indexOf(ev.actionId) < 0) return;
    const next = timerAction(window.Y, ev.actionId, nn.extra, Date.now());
    refreshFrame();
    if (next) timer(next).catch(() => {});
    else LocalNotifications.cancel({ notifications: [{ id: TIMER_ID }] }).catch(() => {});
  });
}

// النسخ الاحتياطي: ملف JSON في Documents/Yawmi
export function backupDue(Y, now) {
  const S = Y.settings(), last = Y.load('yawmi-bk', {});
  if (!S.abk || !S.abk.on) return false;
  if (!last.ts) return true;
  const days = { day: 1, week: 7, month: 30 }[S.abk.every] || 7;
  return now - last.ts >= days * 864e5;
}
async function backup(manual) {
  const Y = window.Y;
  if (!native() || !Y) return { native: false };
  if (!manual && !backupDue(Y, Date.now())) return { native: true, skipped: true };
  const S = Y.settings(), d = new Date(), pad = (x) => String(x).padStart(2, '0');
  const stamp = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const name = 'yawmi-backup-' + stamp + (manual ? '-' + pad(d.getHours()) + pad(d.getMinutes()) : '') + '.json';
  try {
    await Filesystem.writeFile({ path: 'Yawmi/' + name, data: JSON.stringify(Y.exportAll()), directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
    try { localStorage.setItem('yawmi-bk', JSON.stringify({ ts: Date.now(), at: stamp, path: 'Documents/Yawmi/' + name })); } catch (e) {}
    if (!manual) {
      const dir = await Filesystem.readdir({ path: 'Yawmi', directory: Directory.Documents });
      const files = dir.files.map((f) => f.name).filter((f) => /^yawmi-backup-\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
      const keep = (S.abk && S.abk.keep) || 4;
      for (const f of files.slice(0, Math.max(0, files.length - keep))) { try { await Filesystem.deleteFile({ path: 'Yawmi/' + f, directory: Directory.Documents }); } catch (e) {} }
    }
    return { native: true, ok: true, path: 'Documents/Yawmi/' + name };
  } catch (e) {
    return { native: true, ok: false, error: String(e && e.message || e) };
  }
}

// الموقع لمواقيت الصلاة: تقريبي بس (coarse)، ومتقرّب لرقمين عشريين (حوالي كيلو). ask=true يطلب الإذن، وإلا من غير ما يسأل
async function locate(ask) {
  if (!native()) return { native: false };
  const ok = (p) => p && (p.coarseLocation === 'granted' || p.location === 'granted');
  try {
    let p = await Geolocation.checkPermissions();
    if (!ok(p)) {
      if (!ask) return { native: true, granted: false };
      p = await Geolocation.requestPermissions({ permissions: ['coarseLocation'] });
      if (!ok(p)) return { native: true, granted: false };
    }
    const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 20000, maximumAge: 3600000 });
    const r = (v) => Math.round(v * 100) / 100;
    return { native: true, granted: true, ok: true, lat: r(pos.coords.latitude), lng: r(pos.coords.longitude) };
  } catch (e) {
    // خدمة الموقع (GPS) نفسها مقفولة من التليفون: الإذن مش هو المشكلة
    const code = String((e && (e.code || e.message)) || e);
    if (/GLOC-0007|location services|disabled/i.test(code)) return { native: true, off: true, ok: false, error: code };
    return { native: true, granted: true, ok: false, error: code };
  }
}

// المايك في المساعد: تحويل الكلام لكتابة على التليفون نفسه (عربي مصري). onText بيتنادى بالنص أول بأول، وonEnd لما يسكت
let micSubs = [];
async function micOff() { for (const s of micSubs) { try { await s.remove(); } catch (e) {} } micSubs = []; }
async function listen(onText, onEnd) {
  if (!native()) return { native: false };
  try {
    const av = await SpeechRecognition.available();
    if (!av.available) return { native: true, ok: false, why: 'none' };
    let p = await SpeechRecognition.checkPermissions();
    if (p.speechRecognition !== 'granted') p = await SpeechRecognition.requestPermissions();
    if (p.speechRecognition !== 'granted') return { native: true, ok: false, why: 'perm' };
    await micOff();
    // كل جلسة بتشيل المستمعين بتوعها بس، عشان لو جلسة جديدة بدأت ما تتقفلش بالغلط
    const mine = [];
    const add = async (ev, fn) => { const sub = await SpeechRecognition.addListener(ev, fn); mine.push(sub); micSubs.push(sub); };
    await add('partialResults', (d) => { if (d && d.matches && d.matches[0] && onText) onText(d.matches[0]); });
    // «stopped» بيوصل قبل آخر نتيجة أحيانًا: نستنى شوية قبل ما نقفل عشان الكلام ما يتقطعش
    let ended = false;
    const end = () => { if (ended) return; ended = true; setTimeout(() => { for (const sub of mine) { try { sub.remove(); } catch (e) {} } micSubs = micSubs.filter((x) => mine.indexOf(x) < 0); if (onEnd) onEnd(); }, 700); };
    await add('listeningState', (d) => { if (d && d.status === 'stopped') end(); });
    SpeechRecognition.start({ language: 'ar-EG', partialResults: true, popup: false, maxResults: 1 })
      .then((r) => { if (r && r.matches && r.matches[0] && onText) onText(r.matches[0]); })
      .catch(() => end());
    return { native: true, ok: true };
  } catch (e) {
    return { native: true, ok: false, why: String((e && e.message) || e) };
  }
}
async function unlisten() { if (!native()) return; try { await SpeechRecognition.stop(); } catch (e) {} }

// زرار الرجوع: التطبيق هو اللي بيقرر (window.yawmiBack في index.html)، والخروج بـ exit
function exit() { if (native()) App.exitApp(); }
if (native()) App.addListener('backButton', () => { if (typeof window.yawmiBack === 'function') window.yawmiBack(); else exit(); });

// المستوى 2: المساعد والتليفون (PhonePlugin.java). برّه التليفون كل حاجة بترجع {native:false}
const YawmiPhone = registerPlugin('YawmiPhone');
const phone = {};
['status', 'ask', 'device', 'events', 'usage', 'health', 'alarm', 'timer', 'addEvent', 'contacts', 'callNow', 'waCall', 'sendSms', 'waText'].forEach((m) => {
  phone[m] = async (o) => {
    if (!native()) return { native: false };
    try {
      return Object.assign({ native: true, ok: true }, await YawmiPhone[m](o || {}));
    } catch (e) {
      return { native: true, ok: false, error: String((e && (e.message || e.code)) || e) };
    }
  };
});

// المرحلة 4ب: الفقاعة ونافذة الشات الصغيرة والويدجت (HomePlugin.java)
const YawmiHome = registerPlugin('YawmiHome');
const home = {};
['launch', 'bubbleStatus', 'askOverlay', 'bubble', 'widgets', 'openMain', 'closeMini'].forEach((m) => {
  home[m] = async (o) => {
    if (!native()) return { native: false };
    try {
      return Object.assign({ native: true, ok: true }, await YawmiHome[m](o || {}));
    } catch (e) {
      return { native: true, ok: false, error: String((e && (e.message || e.code)) || e) };
    }
  };
});
// التطبيق اتفتح من ويدجت أو من الفقاعة وهو شغال أصلًا
home.onLaunch = (cb) => { if (native()) YawmiHome.addListener('launch', (d) => { try { cb(d || {}); } catch (e) {} }); };

// المرحلة 5: المساعد يشوف الشاشة ويتحكم (ScreenPlugin.java + YawmiAccess.java)
const YawmiScreen = registerPlugin('YawmiScreen');
const screen = {};
['status', 'openSettings', 'config', 'apps', 'read', 'region', 'run', 'cancel', 'log', 'watches', 'watchAdd', 'watchDel'].forEach((m) => {
  screen[m] = async (o) => {
    if (!native()) return { native: false };
    try {
      return Object.assign({ native: true, ok: true }, await YawmiScreen[m](o || {}));
    } catch (e) {
      return { native: true, ok: false, error: String((e && (e.message || e.code)) || e) };
    }
  };
});

// الموديل على التليفون (LocalAIPlugin.java + ModelDownload.java + LocalLlm.java)
const LocalAI = registerPlugin('LocalAI');
const local = {};
['status', 'download', 'pause', 'cancel', 'remove', 'chat', 'warm', 'stop', 'bench'].forEach((m) => {
  local[m] = async (o) => {
    if (!native()) return { native: false };
    try {
      return Object.assign({ native: true, ok: true }, await LocalAI[m](o || {}));
    } catch (e) {
      return { native: true, ok: false, error: String((e && e.message) || e), code: String((e && e.code) || '') };
    }
  };
});
// localChunk (الرد لحد دلوقتي) وlocalState (بيجهّز الموديل) وlocalDl (تقدّم التحميل)
local.on = (ev, cb) => {
  if (!native()) return { remove() {} };
  let sub = null, gone = false;
  LocalAI.addListener(ev, (d) => { try { cb(d || {}); } catch (e) {} }).then((s) => { if (gone) s.remove(); else sub = s; });
  return { remove() { gone = true; if (sub) sub.remove(); } };
};

// تشفير مفتاح المساعد بـ Android Keystore (VaultPlugin.java)
const YawmiVault = registerPlugin('YawmiVault');
const vault = {};
['seal', 'open'].forEach((m) => {
  vault[m] = async (o) => {
    if (!native()) return { native: false };
    try {
      return Object.assign({ native: true, ok: true }, await YawmiVault[m](o || {}));
    } catch (e) {
      return { native: true, ok: false, error: String((e && (e.message || e.code)) || e) };
    }
  };
});

// الدخول بحساب جوجل (GoogleAuthPlugin.java). config بيقول لو الدخول متظبط في النسخة دي
const GoogleAuth = registerPlugin('GoogleAuth');
const auth = {};
['config', 'signIn', 'signOut'].forEach((m) => {
  auth[m] = async (o) => {
    if (!native()) return { native: false };
    try {
      return Object.assign({ native: true, ok: true }, await GoogleAuth[m](o || {}));
    } catch (e) {
      return { native: true, ok: false, error: String((e && e.message) || e), code: String((e && e.code) || '') };
    }
  };
});

window.YawmiNative = { phone, home, screen, local, auth, vault, listen, unlisten, locate, sync, test, plan, timer, timerAction, backup, backupDue, status, ask, exit, isNative: native };
