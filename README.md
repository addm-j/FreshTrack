# FreshTrack – Chytrá evidence potravin v domácnosti

**FreshTrack** je mobilní aplikace vytvořená ve frameworku **Ionic** a **Angular** s cloudovým backendem **Firebase**. Aplikace slouží k přehledné evidenci domácích zásob potravin, sledování data spotřeby pomocí barevného rozlišení, rychlému načítání potravin přes čárové kódy (EAN) a sdílení lednice i nákupního seznamu mezi více členy domácnosti v reálném čase.

---

## Popis aplikace a hlavní funkce

Aplikace je rozdělena na autentizační část, hlavní rozhraní se spodní navigační lištou (`ion-tabs`) se třemi hlavními záložkami a doplňkové obrazovky (správa profilu, detail produktu, podmínky použití):

### 1. Uživatelské účty a sdílené domácnosti (`/login`, `/profile`)

- **Přihlášení a registrace:** Podpora registrace a přihlášení pomocí e-mailu a hesla. Při registraci lze volitelně zadat 6místný kód existující domácnosti.
- **Režim hosta (Anonymous Auth):** Okamžité používání aplikace bez nutnosti registrace. Účet hosta lze v profilu kdykoliv převést na registrovaný účet (e-mail a heslo) se zachováním všech dat.
- **Správa domácností:** Každému účtu se vygeneruje unikátní 6místný kód domácnosti. V sekci **Profil** lze kód zkopírovat, připojit se ke sdílené domácnosti jiného uživatele, zakládat nové domácnosti, přepínat mezi nimi a vlastní domácnosti mazat.
- **Zabezpečení tras:** Navigační strážci (`authGuard`, `guestOnlyGuard`) chrání obrazovky před neoprávněným přístupem.

### 2. Tab 1 – Moje lednice (`/tabs/tab1`)

- Přehled všech uložených potravin aktivní domácnosti, automaticky seřazený od nejdříve expirujících položek.
- **Barevné odlišení stavu expirace:**
  - **Zelená:** Více než 3 dny do spotřeby.
  - **Oranžová:** Blížící se expirace (zbývají 3 dny a méně).
  - **Červená:** Prošlá trvanlivost.
- **Rychlé akce u položky:** Označení produktu jako otevřeného (uložení data otevření), přesun položky na nákupní seznam jedním klepnutím, otevření detailu produktu a smazání položky.

### 3. Tab 2 – Skenovat / Přidat (`/tabs/tab2`)

- **Skenování čárových kódů (EAN):** Využívá nativní fotoaparát zařízení přes ML Kit nebo možnost ručního zadání EAN kódu.
- **Napojení na Open Food Facts API:** Po načtení EAN kódu automaticky dohledá název produktu, fotografii, množství a nutriční údaje.
- **Lokální mezipaměť (`localStorage`):** Nalezené i ručně zadané produkty s EAN kódem se ukládají lokálně pro okamžité načtení a offline použití.
- **Uložení položky:** Umožňuje uložit potravinu do zásob (_Lednice_, _Mrazák_, _Spíž_) nebo ji rovnou přidat na _Nákupní seznam_.

### 4. Tab 3 – Nákupní seznam (`/tabs/tab3`)

- Interaktivní nákupní seznam synchronizovaný v reálném čase mezi všemi členy domácnosti.
- **Chytré slučování položek:** Opakované přidání stejného produktu (podle EAN nebo názvu) nevytvoří duplicitu, ale navýší počet kusů.
- Možnost upravovat počet kusů tlačítky `+` / `-`, odškrtávat nakoupené položky a mazat jednotlivé položky nebo celý seznam.

### 5. Detail produktu a podmínky použití (`/productDetail`, `/terms`)

- Zobrazení podrobných informací o produktu (včetně nutričních hodnot, Nutri-Score a složení z Open Food Facts) a obrazovka s podmínkami použití aplikace.

---

## Použité technologie

- **Frontend framework:** Ionic Framework, Angular (Standalone komponenty, Signals), TypeScript, SCSS, Ionicons
- **Mobilní platforma (Android):** Capacitor (`@capacitor/android`, `appId: cz.freshtrack.app`)
- **Nativní pluginy:**
  - `@capacitor-mlkit/barcode-scanning` – skenování čárových kódů kamerou
  - `@capacitor/local-notifications` – lokální upozornění na blížící se expiraci potravin
  - `@capacitor/assets` – generování ikon a úvodních obrazovek (splash screen)
- **Backend a databáze:**
  - **Firebase Authentication** (Email/Password + Anonymous Auth + propojení účtů `linkWithCredential`)
  - **Cloud Firestore** (real-time synchronizace přes `onSnapshot`, offline persistence)
- **Externí REST API:** Open Food Facts API v2

---

## Struktura projektu

```text
freshtrack/
├── android/                         # Nativní Android projekt (Capacitor)
├── assets/                          # Zdrojové obrázky pro ikony aplikace
├── e2e/                             # End-to-end testy (Playwright)
├── src/
│   ├── app/
│   │   ├── guards/                  # Route guards (auth.guard.ts)
│   │   ├── pages/                   # Samostatné stránky (login, profile, productDetail, terms)
│   │   ├── services/                # Služby (firebase-auth, fridge, shopping-list, open-food, notification)
│   │   ├── tabs/                    # Spodní navigační lišta (ion-tabs)
│   │   ├── tab1/                    # Záložka Moje lednice
│   │   ├── tab2/                    # Záložka Skenovat / Přidat
│   │   ├── tab3/                    # Záložka Nákupní seznam
│   │   ├── app.routes.ts            # Definice tras aplikace
│   │   └── firebase.client.ts       # Inicializace Firebase SDK
│   ├── assets/                      # Statické podklady aplikace
│   └── theme/                       # Globální styly a proměnné vzhledu
├── capacitor.config.ts              # Konfigurace Capacitoru
└── package.json                     # Závislosti a skripty projektu
```

---

## Postup instalace, sestavení a spuštění

### 1. Požadavky

- **Node.js** (doporučená LTS verze) a **npm**
- **Ionic CLI** (`npm install -g @ionic/cli`)
- Pro spuštění a sestavení Android aplikace (`.apk`): **Android Studio** (s nainstalovaným Android SDK, Build-Tools a Platform-Tools)

### 2. Naklonování repozitáře a instalace závislostí

```bash
git clone <URL_REPOZITARE>
cd freshtrack
npm install
```

### 3. Konfigurace Firebase

1. Ve [Firebase Console](https://console.firebase.google.com/) vytvořte projekt a povolte:
   - **Authentication:** metody přihlášení _Email/Password_ a _Anonymous_.
   - **Cloud Firestore:** databázi s pravidly přístupu pro kolekce `users` a `households`.
2. Do souborů `src/environments/environment.ts` a `src/environments/environment.prod.ts` vložte konfigurační údaje vaší Firebase webové aplikace:

```typescript
export const environment = {
  production: false,
  firebase: {
    apiKey: 'YOUR_API_KEY',
    authDomain: 'YOUR_PROJECT.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_PROJECT.firebasestorage.app',
    messagingSenderId: 'YOUR_SENDER_ID',
    appId: 'YOUR_APP_ID',
  },
};
```

### 4. Spuštění ve webovém prohlížeči

Pro lokální vývoj a testování v prohlížeči spusťte:

```bash
ionic serve
```

Aplikace bude dostupná na adrese `http://localhost:8100`.

### 5. Sestavení a spuštění pro Android (`.apk`)

Projekt již obsahuje vygenerovanou složku `android/`. Pro přenos aktuální verze aplikace do Android Studia postupujte takto:

```bash
# 1. Překlad webové části aplikace do složky www/
ionic build

# 2. Synchronizace webových souborů a pluginů s nativním Android projektem
npx cap sync android

# 3. Otevření projektu v Android Studiu
npx cap open android
```

V Android Studiu vyčkejte na dokončení **Gradle Sync** a poté:

- **Spuštění na zařízení / emulátoru:** Vyberte připojený telefon (se zapnutým _Laděním USB_) nebo virtuální zařízení (AVD) a klikněte na **Run (`▶`)**.
- **Vygenerování instalačního balíčku `.apk`:** V horním menu zvolte **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## Rozdělení práce mezi členy týmu

- **Člen 1 (Aleš Holjenčík):**
  - **Frontend & Navigace:** Zprovoznění hlavních obrazovek aplikace (Lednice, Nákupní seznam, Skenování), detailu produktu a informačních stránek.
  - **Backend & Integrace API:** Napojení na externí Open Food Facts API, správa datové vrstvy (fridge service) a logika filtrování.
  - **Systémové funkce:** Implementace lokálních notifikací, uživatelských alertů a validace dat (zaokrouhlování hodnot).

- **Člen 2 (Adam Janíček):**
  - **DevOps & Konfigurace:** Inicializace repozitáře, nastavení prostředí (environment), integrace Firebase SDK a konfigurace buildu pro Android (ikona, AppId)
  - **Backend & Autentizace:** Implementace Firebase Authentication, správa uživatelských profilů a logika sdílených domácností
  - **Frontend & UI/UX:** Návrh přihlašovací obrazovky, responzivní stylování záložek, implementace světlého/tmavého režimu a úpravy prvků skeneru.
