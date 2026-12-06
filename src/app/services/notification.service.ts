import { Injectable, inject } from '@angular/core';
import { LocalNotifications, LocalNotificationSchema } from '@capacitor/local-notifications';
import { ToastController } from '@ionic/angular';
import { FridgeItem } from './fridge.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private toastCtrl = inject(ToastController);

  async init() {
    const perm = await LocalNotifications.requestPermissions();
    return perm.display === 'granted';
  }

  // Naplánuje notifikace pro položky z lednice
  async syncExpirationNotifications(items: FridgeItem[]) {
    // 1. Zrušíme všechny dříve naplánované notifikace, aby se neduplikovaly při úpravě/smazání položky
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }

    const now = new Date();
    const notificationsToSchedule: LocalNotificationSchema[] = [];

    items.forEach((item, index) => {
      if (!item.expirationDate) return;

      // Vypočítáme datum upozornění: např. 1 den před expirací v 9:00 ráno
      const notifyDate = new Date(item.expirationDate);
      notifyDate.setDate(notifyDate.getDate() - 1);
      notifyDate.setHours(9, 0, 0, 0);

      // Naplánujeme pouze pokud je čas upozornění v budoucnosti
      if (notifyDate > now) {
        notificationsToSchedule.push({
          id: index + 1, // unikátní číselné ID pro každou notifikaci
          title: 'Potravina brzy projde! ⏳',
          body: `${item.name} (${item.location}) zítra končí trvanlivost.`,
          schedule: { at: notifyDate },
          extra: { itemId: item.id }
        });
      }
    });

    // 2. Uložíme nový seznam budoucích notifikací do systému telefonu
    if (notificationsToSchedule.length > 0) {
      await LocalNotifications.schedule({
        notifications: notificationsToSchedule
      });
    }
  }

  async showToast(
    message: string,
    color: 'primary' | 'success' | 'warning' | 'danger' = 'primary',
    duration = 3000
  ) {
    const toast = await this.toastCtrl.create({
      message,
      duration,
      position: 'top',
      color
    });
    await toast.present();
  }
}