self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('Deck fit',{body:e.data?e.data.text():'Hora de caminar',icon:'icono-192.png',vibrate:[200,100,200]})));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('./'))});
