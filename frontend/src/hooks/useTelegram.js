import { useState, useCallback, useEffect } from 'react';

export function useTelegram() {
  const [user, setUser] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [theme, setTheme] = useState('light');

  const init = useCallback(async () => {
    const tg = window.Telegram.WebApp;
    
    // Готово к работе
    tg.ready();
    tg.expand();
    
    // Получаем тему
    setTheme(tg.colorScheme || 'light');
    
    // Получаем данные пользователя
    const tgUser = tg.initDataUnsafe?.user;
    
    if (tgUser) {
      setUser({
        id: tgUser.id,
        username: tgUser.username,
        firstName: tgUser.first_name,
        lastName: tgUser.last_name,
        languageCode: tgUser.language_code
      });
    }
    
    // Настраиваем цвета темы
    setupTheme(tg.themeParams);
    
    // Устанавливаем цвета хедера
    if (tg.setHeaderColor) {
      tg.setHeaderColor(getComputedStyle(document.documentElement)
        .getPropertyValue('--tg-theme-bg-color').trim());
    }
    
    setIsReady(true);
  }, []);

  const setupTheme = (themeParams) => {
    if (!themeParams) return;
    
    const root = document.documentElement;
    
    root.style.setProperty('--tg-theme-bg-color', themeParams.bg_color || '#ffffff');
    root.style.setProperty('--tg-theme-text-color', themeParams.text_color || '#000000');
    root.style.setProperty('--tg-theme-hint-color', themeParams.hint_color || '#999999');
    root.style.setProperty('--tg-theme-link-color', themeParams.link_color || '#2481cc');
    root.style.setProperty('--tg-theme-button-color', themeParams.button_color || '#2481cc');
    root.style.setProperty('--tg-theme-button-text-color', themeParams.button_text_color || '#ffffff');
    root.style.setProperty('--tg-theme-secondary-bg-color', themeParams.secondary_bg_color || '#f0f0f0');
  };

  const hapticFeedback = useCallback((type = 'light') => {
    const tg = window.Telegram.WebApp;
    if (tg.HapticFeedback) {
      switch (type) {
        case 'light':
          tg.HapticFeedback.impactOccurred('light');
          break;
        case 'medium':
          tg.HapticFeedback.impactOccurred('medium');
          break;
        case 'heavy':
          tg.HapticFeedback.impactOccurred('heavy');
          break;
        case 'success':
          tg.HapticFeedback.notificationOccurred('success');
          break;
        case 'error':
          tg.HapticFeedback.notificationOccurred('error');
          break;
        case 'warning':
          tg.HapticFeedback.notificationOccurred('warning');
          break;
        default:
          tg.HapticFeedback.impactOccurred('light');
      }
    }
  }, []);

  const closeApp = useCallback(() => {
    window.Telegram.WebApp.close();
  }, []);

  const openLink = useCallback((url) => {
    window.Telegram.WebApp.openLink(url);
  }, []);

  const shareMessage = useCallback((text) => {
    const tg = window.Telegram.WebApp;
    if (tg.switchInlineQuery) {
      tg.switchInlineQuery(text);
    }
  }, []);

  return {
    user,
    isReady,
    theme,
    init,
    hapticFeedback,
    closeApp,
    openLink,
    shareMessage
  };
}
