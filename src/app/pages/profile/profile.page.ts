import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, NgZone, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSpinner,
  IonText,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addCircleOutline,
  alertCircleOutline,
  checkmarkCircleOutline,
  copyOutline,
  enterOutline,
  eyeOffOutline,
  eyeOutline,
  homeOutline,
  layersOutline,
  logOutOutline,
  peopleOutline,
  personCircleOutline,
  shieldCheckmarkOutline,
  swapHorizontalOutline,
  trashOutline,
} from 'ionicons/icons';

import { FirebaseAuthService } from '../../services/firebase-auth.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonIcon,
    IonBadge,
    IonButton,
    IonInput,
    IonText,
    IonSpinner,
    IonToast,
  ],
})
export class ProfilePage {
  private router = inject(Router);
  private ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);
  private alertCtrl = inject(AlertController);
  authService = inject(FirebaseAuthService);

  joinCodeInput = '';
  upgradeEmail = '';
  upgradePassword = '';
  showUpgradePassword = false;
  upgradeError = '';
  isUpgrading = false;

  isBusy = false;
  errorMessage = '';
  successMessage = '';
  toastMessage = '';
  isToastOpen = false;

  constructor() {
    addIcons({
      personCircleOutline,
      shieldCheckmarkOutline,
      eyeOutline,
      eyeOffOutline,
      homeOutline,
      layersOutline,
      copyOutline,
      peopleOutline,
      enterOutline,
      addCircleOutline,
      swapHorizontalOutline,
      trashOutline,
      logOutOutline,
      alertCircleOutline,
      checkmarkCircleOutline,
    });
  }

  async upgradeGuestAccount(): Promise<void> {
    const trimmedEmail = this.upgradeEmail.trim();
    if (!trimmedEmail || !this.upgradePassword) {
      this.upgradeError = 'Vyplňte prosím e-mail i heslo.';
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      this.upgradeError = 'Zadejte platnou e-mailovou adresu.';
      return;
    }

    if (this.upgradePassword.length < 6) {
      this.upgradeError = 'Heslo musí mít alespoň 6 znaků.';
      return;
    }

    this.upgradeError = '';
    this.isUpgrading = true;
    this.cdr.detectChanges();

    try {
      await this.authService.upgradeGuestAccount(
        trimmedEmail,
        this.upgradePassword
      );
      this.ngZone.run(() => {
        this.upgradeEmail = '';
        this.upgradePassword = '';
        this.isUpgrading = false;
        this.toastMessage =
          'Účet byl úspěšně převeden na registrovaný účet. Všechna data zůstala zachována.';
        this.isToastOpen = true;
        this.cdr.detectChanges();
      });
    } catch (error) {
      this.ngZone.run(() => {
        this.upgradeError =
          error instanceof Error && !('code' in error)
            ? error.message
            : this.authService.mapAuthError(error);
        this.isUpgrading = false;
        this.cdr.detectChanges();
      });
    }
  }

  async copyHouseholdCode(code = this.authService.householdId()): Promise<void> {
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      this.toastMessage = `Kód ${code} byl zkopírován do schránky.`;
    } catch {
      this.toastMessage = `Kód domácnosti: ${code}`;
    }
    this.isToastOpen = true;
  }

  async switchHousehold(code: string): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';
    this.isBusy = true;
    this.cdr.detectChanges();

    try {
      await this.authService.joinHousehold(code);
      this.ngZone.run(() => {
        this.successMessage = `Přepnuto na domácnost ${code}.`;
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    } catch (error) {
      this.ngZone.run(() => {
        this.errorMessage =
          error instanceof Error
            ? error.message
            : 'Nepodařilo se přepnout domácnost.';
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    }
  }

  async confirmDeleteHousehold(code: string): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Smazat domácnost?',
      message: `Opravdu chcete trvale smazat domácnost ${code} včetně všech uložených potravin a nákupního seznamu?`,
      buttons: [
        {
          text: 'Zrušit',
          role: 'cancel',
        },
        {
          text: 'Smazat',
          role: 'destructive',
          handler: () => {
            void this.deleteHousehold(code);
          },
        },
      ],
    });

    await alert.present();
  }

  private async deleteHousehold(code: string): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';
    this.isBusy = true;
    this.cdr.detectChanges();

    try {
      await this.authService.deleteHousehold(code);
      this.ngZone.run(() => {
        this.toastMessage = `Domácnost ${code} byla smazána.`;
        this.isToastOpen = true;
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    } catch (error) {
      this.ngZone.run(() => {
        this.errorMessage =
          error instanceof Error
            ? error.message
            : 'Nepodařilo se smazat domácnost.';
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    }
  }

  async joinHousehold(): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';
    this.isBusy = true;
    this.cdr.detectChanges();

    try {
      await this.authService.joinHousehold(this.joinCodeInput);
      this.ngZone.run(() => {
        this.joinCodeInput = '';
        this.successMessage = 'Úspěšně jste se připojili ke sdílené domácnosti.';
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    } catch (error) {
      this.ngZone.run(() => {
        this.errorMessage =
          error instanceof Error
            ? error.message
            : 'Nepodařilo se připojit k domácnosti.';
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    }
  }

  async createOwnHousehold(): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';
    this.isBusy = true;
    this.cdr.detectChanges();

    try {
      await this.authService.createNewHousehold();
      this.ngZone.run(() => {
        this.successMessage = 'Byla vytvořena nová samostatná domácnost.';
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    } catch {
      this.ngZone.run(() => {
        this.errorMessage = 'Nepodařilo se vytvořit novou domácnost.';
        this.isBusy = false;
        this.cdr.detectChanges();
      });
    }
  }

  async logout(): Promise<void> {
    if (this.authService.isAnonymous()) {
      const alert = await this.alertCtrl.create({
        header: 'Odhlásit se z účtu hosta?',
        message:
          'Jste přihlášeni v režimu hosta. Pokud se nyní odhlásíte, tento dočasný účet bude ztracen a již se k němu nebudete moci vrátit. Chcete se přesto odhlásit?',
        buttons: [
          {
            text: 'Zrušit',
            role: 'cancel',
          },
          {
            text: 'Odhlásit se',
            role: 'destructive',
            handler: () => {
              void this.performLogout();
            },
          },
        ],
      });
      await alert.present();
      return;
    }

    await this.performLogout();
  }

  private async performLogout(): Promise<void> {
    await this.authService.logout();
    await this.ngZone.run(() =>
      this.router.navigateByUrl('/login', { replaceUrl: true })
    );
  }
}