import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Перевод текста через бесплатные API
 * @param {string} text - текст для перевода
 * @param {string} targetLang - целевой язык (en, es, de, fr, ru, etc.)
 * @param {string} sourceLang - исходный язык (по умолчанию auto)
 * @returns {Promise<string>} переведённый текст
 */
export const translateText = async (text, targetLang, sourceLang = 'auto') => {
  // Пробуем разные бесплатные API по порядку
  
  // 1. MyMemory Translation API (бесплатно, без ключа)
  try {
    const langPair = `${sourceLang}|${targetLang}`;
    const response = await axios.get(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}`,
      { timeout: 5000 }
    );
    
    if (response.data && response.data.responseData) {
      return response.data.responseData.translatedText;
    }
  } catch (error) {
    console.warn('MyMemory API failed, trying next...');
  }

  // 2. LibreTranslate (если доступен локально или публично)
  try {
    const response = await axios.post(
      'https://libretranslate.com/translate',
      {
        q: text,
        source: sourceLang === 'auto' ? 'en' : sourceLang,
        target: targetLang,
        format: 'text'
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000
      }
    );
    return response.data.translatedText;
  } catch (error) {
    console.warn('LibreTranslate API failed, using fallback');
  }

  // Fallback - возвращаем текст с пометкой (для разработки)
  return `[${targetLang}]: ${text}`;
};

/**
 * Генерация примеров использования слова
 * Используем простой шаблонный подход вместо AI
 * @param {string} word - слово
 * @param {string} translation - перевод
 * @param {string} targetLang - изучаемый язык
 * @param {string} nativeLang - родной язык пользователя
 * @returns {Promise<Array>} массив примеров [{text, translation}]
 */
export const generateExamples = async (word, translation, targetLang, nativeLang = 'ru') => {
  // Генерируем простые примеры по шаблону
  // В реальном проекте можно подключить локальную LLM или использовать заготовки
  
  const exampleTemplates = [
    {
      en: `I use "${word}" often.`,
      ru: `Я часто использую "${word}".`
    },
    {
      en: `Do you know what "${word}" means?`,
      ru: `Ты знаешь, что означает "${word}"?`
    },
    {
      en: `This is an example of "${word}".`,
      ru: `Это пример использования "${word}".`
    },
    {
      en: `Can you translate "${word}"?`,
      ru: `Можешь перевести "${word}"?`
    },
    {
      en: `I learned about "${word}" today.`,
      ru: `Я узнал о "${word}" сегодня.`
    }
  ];

  // Выбираем 3 случайных примера
  const shuffled = exampleTemplates.sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, 3);

  return selected.map(ex => ({
    text: targetLang === 'ru' ? ex.ru : ex.en,
    translation: targetLang === 'ru' ? ex.en : ex.ru
  }));
};

/**
 * Получение транскрипции слова
 * Используем простой словарь или генерируем по правилам
 * @param {string} word - слово
 * @param {string} language - язык слова
 * @returns {Promise<string>} транскрипция
 */
export const getTranscription = async (word, language) => {
  // Для английских слов - простая транскрипция
  if (language === 'en' || language === 'en-US') {
    // Простая эвристика для английской транскрипции
    // В продакшене лучше использовать CMU Dict или аналогичный словарь
    
    const simpleTranscriptions = {
      'hello': 'həˈloʊ',
      'world': 'wɜrld',
      'example': 'ɪgˈzæmpəl',
      'language': 'ˈlæŋgwɪdʒ',
      'word': 'wɜrd'
    };

    if (simpleTranscriptions[word.toLowerCase()]) {
      return simpleTranscriptions[word.toLowerCase()];
    }

    // Простая транскрипция по правилам (очень упрощённо)
    return word.toLowerCase();
  }

  return '';
};

/**
 * Получение части речи
 * @param {string} word - слово
 * @param {string} language - язык
 * @returns {Promise<string>} часть речи
 */
export const getPartOfSpeech = async (word, language) => {
  // Простые эвристики по окончанию
  const endings = {
    'tion': 'сущ.',
    'ment': 'сущ.',
    'ness': 'сущ.',
    'ity': 'сущ.',
    'ly': 'нареч.',
    'ful': 'прил.',
    'able': 'прил.',
    'ive': 'прил.',
    'ize': 'гл.',
    'ate': 'гл.'
  };

  for (const [ending, pos] of Object.entries(endings)) {
    if (word.toLowerCase().endsWith(ending)) {
      return pos;
    }
  }

  return 'сущ.'; // по умолчанию
};

/**
 * Получение URL изображения для слова
 * Используем бесплатные API
 * @param {string} word - слово
 * @returns {Promise<string|null>} URL изображения
 */
export const getImageUrl = async (word) => {
  // Используем Lorem Picsum или аналогичные бесплатные сервисы
  // Для реальных изображений по ключевым словам можно использовать Unsplash Source
  
  try {
    // Unsplash Source (бесплатно)
    const keywords = encodeURIComponent(word);
    return `https://source.unsplash.com/400x300/?${keywords}`;
  } catch (error) {
    return null;
  }
};

/**
 * Генерация аудио (TTS)
 * Используем бесплатные TTS сервисы
 * @param {string} text - текст для озвучки
 * @param {string} language - язык
 * @returns {Promise<string|null>} URL аудиофайла
 */
export const generateTTS = async (text, language) => {
  // Используем Google Translate TTS (неофициально, но работает)
  // Или VoiceRSS, RhVoice (бесплатные альтернативы)
  
  try {
    const langCode = language || 'en';
    // Google TTS через translate.google.com
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=tw-ob&q=${encodeURIComponent(text)}`;
    return url;
  } catch (error) {
    console.error('Error generating TTS:', error);
    return null;
  }
};

/**
 * Полная обработка нового слова
 * @param {string} word - слово
 * @param {string} targetLang - изучаемый язык
 * @param {string} nativeLang - родной язык
 * @returns {Promise<Object>} объект слова со всеми данными
 */
export const processNewWord = async (word, targetLang, nativeLang) => {
  // Параллельно получаем все данные
  const [translation, transcription, partOfSpeech, examples] = await Promise.all([
    translateText(word, nativeLang, targetLang),
    getTranscription(word, targetLang),
    getPartOfSpeech(word, targetLang),
    generateExamples(word, translation, targetLang, nativeLang)
  ]);

  const audioUrl = await generateTTS(word, targetLang);

  return {
    word,
    translation,
    transcription: transcription || '',
    partOfSpeech: partOfSpeech || '',
    examples,
    audioUrl: audioUrl || '',
    imageUrl: ''
  };
};

export default {
  translateText,
  generateExamples,
  getTranscription,
  getPartOfSpeech,
  getImageUrl,
  generateTTS,
  processNewWord
};
