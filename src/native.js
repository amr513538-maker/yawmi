// جسر التنبيهات: يقرأ إعدادات يومي ويجدول تنبيهات أسبوعية متكررة على التليفون
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const DEF = [
  { s: 390, e: 450 }, { s: 480, e: 1020 }, { s: 1020, e: 1080 }, { s: 1080, e: 1100 },
  { s: 1100, e: 1230 }, { s: 1245, e: 1335 }, { s: 1350, e: 1440 },
];
const WORK = [7, 1, 2, 3, 4, 5]; // سبت..خميس (1 = الأحد عند Capacitor)
const FRI = 6;
const ENG = [1, 3, 5]; // حد، تلات، خميس

function settings() {
  let st = { blocks: DEF, lead: 5, notif: {} };
  try {
    const sv = JSON.parse(localStorage.getItem('yawmi-settings'));
    if (sv && Array.isArray(sv.blocks) && sv.blocks.length === 7) st.blocks = sv.blocks;
    if (sv && typeof sv.lead === 'number') st.lead = sv.lead;
    if (sv && sv.notif) st.notif = sv.notif;
  } catch (e) {}
  return st;
}

export function plan(st) {
  const b = st.blocks, on = (k) => st.notif[k] !== false, out = [];
  if (!on('n-all')) return out;
  const add = (days, m, title, body, lead = st.lead) => {
    for (let wd of days) {
      let t = m - lead;
      while (t < 0) { t += 1440; wd = wd === 1 ? 7 : wd - 1; }
      while (t >= 1440) { t -= 1440; wd = wd === 7 ? 1 : wd + 1; }
      out.push({ weekday: wd, hour: Math.floor(t / 60), minute: t % 60, title, body });
    }
  };
  if (on('n-meal')) {
    add(WORK, b[0].s + 15, 'الفطار', 'بيض + عيش + جبنة، أو فول');
    add(WORK, 780, 'الغدا', 'أكل البيت من تلاجة الشغل');
    add(WORK, 990, 'السناك', 'موز + ساندوتش قبل الجيم');
    add(WORK, b[5].s, 'العشا', 'أكل البيت + بروتين + لبن');
  }
  if (on('n-cre')) {
    add(WORK, b[3].s, 'قهوة + كرياتين', 'قبل الجيم');
    add([FRI], 720, 'كرياتين', 'حتى في يوم الراحة');
  }
  if (on('n-gym')) {
    add(WORK, b[4].s, 'ميعاد الجيم', 'يلا انزل');
    add(WORK, b[4].e - 10, 'آخر 10 دقايق في الجيم', 'اخرج في ميعادك عشان العشا والكورس', 0);
  }
  if (on('n-course')) {
    for (const wd of WORK) add([wd], b[5].s + 30, ENG.includes(wd) ? 'كورس الإنجليزي' : 'كورس المحاسبة', 'ساعة واحدة، وبعدها تجهيز بكرة');
  }
  if (on('n-prep')) {
    add(WORK, b[6].s, 'جهّز بكرة', '10 دقايق قبل PUBG');
    add([FRI], b[6].s, 'جهّز بكرة (السبت)', 'الأكل، الهدوم، شنطة الجيم');
  }
  if (on('n-sleep')) add(WORK.concat(FRI), b[6].e - 15, 'ميعاد النوم', 'اقفل PUBG ونام');
  add([FRI], 540, 'الوزن قبل الفطار', 'سجّله في شاشة المتابعة', 0);
  return out;
}

async function allowed() {
  let p = await LocalNotifications.checkPermissions();
  if (p.display !== 'granted') p = await LocalNotifications.requestPermissions();
  return p.display === 'granted';
}
async function channel() {
  try { await LocalNotifications.createChannel({ id: 'yawmi', name: 'تنبيهات يومي', importance: 4, visibility: 1 }); } catch (e) {}
}

async function sync() {
  if (!Capacitor.isNativePlatform()) return { native: false };
  const pend = await LocalNotifications.getPending();
  if (pend.notifications.length) await LocalNotifications.cancel({ notifications: pend.notifications.map((n) => ({ id: n.id })) });
  const list = plan(settings());
  if (!list.length) return { native: true, count: 0 };
  if (!(await allowed())) return { native: true, granted: false };
  await channel();
  await LocalNotifications.schedule({
    notifications: list.map((n, i) => ({
      id: i + 1, title: n.title, body: n.body, channelId: 'yawmi',
      schedule: { on: { weekday: n.weekday, hour: n.hour, minute: n.minute }, allowWhileIdle: true },
    })),
  });
  return { native: true, granted: true, count: list.length };
}

async function test() {
  if (!Capacitor.isNativePlatform()) return { native: false };
  if (!(await allowed())) return { native: true, granted: false };
  await channel();
  await LocalNotifications.schedule({
    notifications: [{ id: 9001, title: 'تنبيه تجريبي من يومي', body: 'التنبيهات شغالة', channelId: 'yawmi', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }],
  });
  return { native: true, granted: true };
}

window.YawmiNative = { sync, test, plan, isNative: () => Capacitor.isNativePlatform() };
