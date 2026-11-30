import { ChangeDetectorRef, Component, NgZone, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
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
  homeOutline,
  logOutOutline,
  peopleOutline,
  personCircleOutline,
} from 'ionicons/icons';

import { FirebaseAuthService } from '../../services/firebase-auth.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [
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
  authService = inject(FirebaseAuthService);

  joinCodeInput = '';
  isBusy = false;
  errorMessage = '';
  successMessage = '';
  toastMessage = '';
  isToastOpen = false;

  constructor() {
    addIcons({
      personCircleOutline,
      homeOutline,
      copyOutline,
      peopleOutline,
      enterOutline,
      addCircleOutline,
      logOutOutline,
      alertCircleOutline,
      checkmarkCircleOutline,
    });
  }

  async copyHouseholdCode(): Promise<void> {
    const code = this.authService.householdId();
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      this.toastMessage = 'Kód domácnosti byl zkopírován do schránky.';
    } catch {
      this.toastMessage = `Kód domácnosti: ${code}`;
    }
    this.isToastOpen = true;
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
    await this.authService.logout();
    await this.ngZone.run(() =>
      this.router.navigateByUrl('/login', { replaceUrl: true })
    );
  }
}