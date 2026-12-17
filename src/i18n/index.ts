import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

export type SupportedLanguage = "en" | "hi";

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
];

const LANGUAGE_STORAGE_KEY = "finora_language";

const TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    "auth.alreadyHaveAccount": "Already have an account?",
    "auth.createAccount": "Create account",
    "auth.createAccountSubtitle": "Start tracking your money with clarity.",
    "auth.createAnAccount": "Create an account",
    "auth.loginFailed": "Sign-in failed",
    "auth.newToFinora": "New to Finora?",
    "auth.registerFailed": "Registration failed",
    "auth.signIn": "Sign in",
    "auth.signInSubtitle": "Sign in to continue to your Finora workspace.",
    "auth.welcomeBack": "Welcome back",
    "common.cancel": "Cancel",
    "common.confirm": "Confirm",
    "common.delete": "Delete",
    "common.error": "Error",
    "common.loading": "Loading...",
    "common.retry": "Retry",
    "common.unavailable": "Unavailable",
    "profile.accounts": "Accounts & wallets",
    "profile.activeSessions": "Active sessions",
    "profile.changePassword": "Change password",
    "profile.currentPassword": "Current password",
    "profile.dayStreak": "Day streak",
    "profile.defaultName": "Finora User",
    "profile.editProfile": "Edit profile",
    "profile.entries": "Entries",
    "profile.fullName": "Full name",
    "profile.goals": "Goals",
    "profile.helpSupport": "Help & support",
    "profile.logOut": "Log out",
    "profile.logoutAllDevices": "Log out all devices",
    "profile.newPassword": "New password",
    "profile.noActiveSessions": "No active sessions",
    "profile.notSignedIn": "Not signed in",
    "profile.openingBalance": "Opening balance",
    "profile.passwordUpdated": "Password updated",
    "profile.premium": "Finora Premium",
    "profile.privacy": "Privacy & security",
    "profile.profileUpdated": "Profile updated",
    "profile.revokeSession": "Revoke session",
    "profile.saveProfile": "Save profile",
    "profile.securitySessions": "Security & sessions",
    "profile.splitUdhaar": "Split & Udhaar",
    "profile.title": "Profile",
    "profile.updatePassword": "Update password",
    "settings.accountDeleted": "Account deleted",
    "settings.appLock": "App lock",
    "settings.appLockOff": "PIN lock is off",
    "settings.appLockOn": "Protected with PIN lock",
    "settings.cloudBackup": "Cloud backup",
    "settings.currency": "Currency",
    "settings.deleteAccount": "Delete account",
    "settings.deleteAccountConfirm": "This will permanently delete your Finora account and financial data. This action cannot be undone.",
    "settings.deleteAccountTitle": "Delete account?",
    "settings.exportCsv": "Export CSV",
    "settings.exportCsvSub": "Download transactions as Excel-compatible CSV",
    "settings.exportPdf": "Export PDF",
    "settings.exportPdfSub": "Generate printable PDF statement",
    "settings.hideBalance": "Hide balance",
    "settings.hideBalanceSub": "Mask amounts on home and summary screens",
    "settings.language": "Language",
    "settings.languageUpdated": "Language updated",
    "settings.notifications": "Notifications",
    "settings.notificationsOff": "Reminders and alerts are muted",
    "settings.notificationsOn": "Bill, budget & security alerts enabled",
    "settings.privacyPolicy": "Privacy policy",
    "settings.privacyPolicySub": "Your financial data stays encrypted and private.",
    "settings.selectLanguage": "Select language",
    "settings.subscription": "Subscription",
    "settings.title": "Settings",
    "settings.upiTracking": "UPI tracking",
    "settings.upiTrackingSub": "Detect and categorize UPI transactions",
    "tabs.billing": "Bills",
    "tabs.finoAi": "Fino AI",
    "tabs.home": "Home",
    "tabs.insights": "Insights",
  },
  hi: {
    "auth.alreadyHaveAccount": "पहले से खाता है?",
    "auth.createAccount": "खाता बनाएं",
    "auth.createAccountSubtitle": "अपने पैसों का हिसाब स्पष्टता से रखें।",
    "auth.createAnAccount": "नया खाता बनाएं",
    "auth.loginFailed": "साइन-इन विफल रहा",
    "auth.newToFinora": "Finora पर नए हैं?",
    "auth.registerFailed": "पंजीकरण विफल रहा",
    "auth.signIn": "साइन इन करें",
    "auth.signInSubtitle": "अपने Finora कार्यक्षेत्र में जारी रखने के लिए साइन इन करें।",
    "auth.welcomeBack": "वापसी पर स्वागत है",
    "common.cancel": "रद्द करें",
    "common.confirm": "पुष्टि करें",
    "common.delete": "हटाएं",
    "common.error": "त्रुटि",
    "common.loading": "लोड हो रहा है...",
    "common.retry": "पुनः प्रयास करें",
    "common.unavailable": "उपलब्ध नहीं",
    "profile.accounts": "खाते और वॉलेट",
    "profile.activeSessions": "सक्रिय सत्र",
    "profile.changePassword": "पासवर्ड बदलें",
    "profile.currentPassword": "वर्तमान पासवर्ड",
    "profile.dayStreak": "दिन की स्ट्रीक",
    "profile.defaultName": "Finora उपयोगकर्ता",
    "profile.editProfile": "प्रोफ़ाइल संपादित करें",
    "profile.entries": "प्रविष्टियाँ",
    "profile.fullName": "पूरा नाम",
    "profile.goals": "लक्ष्य",
    "profile.helpSupport": "सहायता और समर्थन",
    "profile.logOut": "लॉग आउट",
    "profile.logoutAllDevices": "सभी डिवाइस से लॉग आउट करें",
    "profile.newPassword": "नया पासवर्ड",
    "profile.noActiveSessions": "कोई सक्रिय सत्र नहीं",
    "profile.notSignedIn": "साइन इन नहीं है",
    "profile.openingBalance": "प्रारंभिक शेष",
    "profile.passwordUpdated": "पासवर्ड अपडेट हो गया",
    "profile.premium": "Finora प्रीमियम",
    "profile.privacy": "गोपनीयता और सुरक्षा",
    "profile.profileUpdated": "प्रोफ़ाइल अपडेट हो गई",
    "profile.revokeSession": "सत्र समाप्त करें",
    "profile.saveProfile": "प्रोफ़ाइल सहेजें",
    "profile.securitySessions": "सुरक्षा और सत्र",
    "profile.splitUdhaar": "स्प्लिट और उधार",
    "profile.title": "प्रोफ़ाइल",
    "profile.updatePassword": "पासवर्ड अपडेट करें",
    "settings.accountDeleted": "खाता हटा दिया गया",
    "settings.appLock": "ऐप लॉक",
    "settings.appLockOff": "पिन लॉक बंद है",
    "settings.appLockOn": "पिन लॉक से सुरक्षित",
    "settings.cloudBackup": "क्लाउड बैकअप",
    "settings.currency": "मुद्रा",
    "settings.deleteAccount": "खाता हटाएं",
    "settings.deleteAccountConfirm": "यह आपका Finora खाता और वित्तीय डेटा स्थायी रूप से हटा देगा। इसे पूर्ववत नहीं किया जा सकता।",
    "settings.deleteAccountTitle": "खाता हटाएं?",
    "settings.exportCsv": "CSV निर्यात करें",
    "settings.exportCsvSub": "Excel-संगत CSV के रूप में लेनदेन डाउनलोड करें",
    "settings.exportPdf": "PDF निर्यात करें",
    "settings.exportPdfSub": "प्रिंट करने योग्य PDF स्टेटमेंट बनाएं",
    "settings.hideBalance": "बैलेंस छुपाएं",
    "settings.hideBalanceSub": "होम और सारांश स्क्रीन पर राशि छुपाएं",
    "settings.language": "भाषा",
    "settings.languageUpdated": "भाषा अपडेट हो गई",
    "settings.notifications": "सूचनाएं",
    "settings.notificationsOff": "रिमाइंडर और अलर्ट म्यूट हैं",
    "settings.notificationsOn": "बिल, बजट और सुरक्षा अलर्ट चालू हैं",
    "settings.privacyPolicy": "गोपनीयता नीति",
    "settings.privacyPolicySub": "आपका वित्तीय डेटा एन्क्रिप्टेड और सुरक्षित रहता है।",
    "settings.selectLanguage": "भाषा चुनें",
    "settings.subscription": "सदस्यता",
    "settings.title": "सेटिंग्स",
    "settings.upiTracking": "UPI ट्रैकिंग",
    "settings.upiTrackingSub": "UPI लेनदेन पहचानें और वर्गीकृत करें",
    "tabs.billing": "बिल",
    "tabs.finoAi": "Fino AI",
    "tabs.home": "होम",
    "tabs.insights": "इनसाइट्स",
  },
};

interface LanguageStoreState {
  language: SupportedLanguage;
  initialized: boolean;
  initLanguage: () => Promise<SupportedLanguage>;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
}

export const useLanguageStore = create<LanguageStoreState>((set, get) => ({
  language: "en",
  initialized: false,

  initLanguage: async () => {
    if (get().initialized) return get().language;
    try {
      const saved = await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY);
      if (saved === "en" || saved === "hi") {
        set({ language: saved, initialized: true });
        return saved;
      }
    } catch {
      // Ignore storage read failures and keep default language
    }
    set({ initialized: true });
    return get().language;
  },

  setLanguage: async (lang: SupportedLanguage) => {
    set({ language: lang, initialized: true });
    try {
      await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write failures
    }
  },
}));

export function translate(key: string, language: SupportedLanguage = "en"): string {
  return TRANSLATIONS[language]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}

export function useTranslation() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const t = (key: string): string => translate(key, language);

  return {
    t,
    language,
    setLanguage,
  };
}
