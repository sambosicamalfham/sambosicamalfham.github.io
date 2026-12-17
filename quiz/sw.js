/* إشعارات لعبة "مين بيعرفني أكثر؟" — بتوصل حتى لو الصفحة مسكّرة */
try{
  self.window = self;
  importScripts('../firebase-config.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp(self.FB_CONFIG);
  firebase.messaging();
}catch(e){}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  if(e.notification.data && e.notification.data.FCM_MSG) return;   // Firebase بيفتح الرابط لحاله
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.openWindow(url));
});
