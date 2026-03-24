// Service Worker for My Daily Life – Daily Reminder
// 负责在后台定时检查并推送本地通知
// v1.1 — 支持激活后向页面广播请求恢复定时器

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    clients.claim().then(() => {
      // SW 重新激活后，广播给所有页面，请求重发 reminder 设置
      return clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
        list.forEach(c => c.postMessage({ type: 'SW_ACTIVATED' }));
      });
    })
  );
});

// ── 接收来自页面的消息 ──
self.addEventListener('message', (e) => {
  if (!e.data) return;
  if (e.data.type === 'SCHEDULE_REMINDER') scheduleReminder(e.data.payload);
  if (e.data.type === 'CANCEL_REMINDER')   clearReminder();
});

let reminderTimer = null;
let currentPayload = null;

function clearReminder() {
  if (reminderTimer) { clearTimeout(reminderTimer); reminderTimer = null; }
  currentPayload = null;
}

function scheduleReminder(payload) {
  clearReminder();
  currentPayload = payload;
  const { hour, minute } = payload;

  function getNextTriggerMs() {
    const now  = new Date();
    const next = new Date();
    next.setHours(hour, minute, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    return next.getTime() - now.getTime();
  }

  function fireAndReschedule() {
    const msgs = currentPayload && currentPayload.messages;
    const body = msgs && msgs.length > 0
      ? msgs.join(' · ')
      : '今天还没记录，去完成今日任务吧！';

    self.registration.showNotification('📅 My Daily Life', {
      body,
      icon: './icon-192.png',
      badge: './icon-72.png',
      tag: 'daily-reminder',
      renotify: true,
      requireInteraction: false,
      silent: false,
      data: { url: './' },
    });

    // 每 24 小时再次触发
    reminderTimer = setTimeout(fireAndReschedule, 24 * 60 * 60 * 1000);
  }

  reminderTimer = setTimeout(fireAndReschedule, getNextTriggerMs());
}

// ── 点击通知：打开或聚焦 App 页面 ──
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('./');
    })
  );
});
