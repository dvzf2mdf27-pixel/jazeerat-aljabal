/* إشعارات المدرب علي */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
  const c=d.custom||{},base=self.registration.scope;
  e.waitUntil(self.registration.showNotification(d.title||'المدرب علي',{body:d.alert||d.body||'رسالة جديدة لك',icon:base+'icon-v2.png',lang:'ar',dir:'rtl',tag:c.i||undefined,data:{url:c.u||base}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const base=self.registration.scope,u=String(e.notification.data?.url||base).startsWith(base)?e.notification.data.url:base;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>w.length?w[0].focus():self.clients.openWindow(u)))});
