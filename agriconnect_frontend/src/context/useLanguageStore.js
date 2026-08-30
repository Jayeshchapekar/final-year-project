import { create } from 'zustand';
import { translations } from '../utils/translations';

const SAVED_LANG_KEY = 'agriconnect_selected_language';

export const useLanguageStore = create((set, get) => ({
  language: localStorage.getItem(SAVED_LANG_KEY) || 'English',

  setLanguage: (newLanguage) => {
    localStorage.setItem(SAVED_LANG_KEY, newLanguage);
    set({ language: newLanguage });
  },

  /**
   * Translate a key into the currently selected language.
   * Falls back to English, then to the key itself if not found.
   */
  t: (key) => {
    const currentLang = get().language || 'English';
    const langDict = translations[currentLang] || translations.English;
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English
    return translations.English?.[key] || key;
  },
}));
