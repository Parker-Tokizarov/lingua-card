import { createContext, useContext, useState, useCallback } from 'react';

const ApiContext = createContext(null);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function ApiProvider({ children }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getInitData = useCallback(() => {
    const tg = window.Telegram.WebApp;
    return tg.initData || '';
  }, []);

  const request = useCallback(async (endpoint, options = {}) => {
    setLoading(true);
    setError(null);

    try {
      const headers = {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': getInitData(),
        ...options.headers
      };

      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [getInitData]);

  const get = useCallback((endpoint) => {
    return request(endpoint, { method: 'GET' });
  }, [request]);

  const post = useCallback((endpoint, body) => {
    return request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body)
    });
  }, [request]);

  const put = useCallback((endpoint, body) => {
    return request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body)
    });
  }, [request]);

  const del = useCallback((endpoint) => {
    return request(endpoint, { method: 'DELETE' });
  }, [request]);

  // API методы
  const api = {
    // Пользователь
    initUser: () => post('/users/init'),
    getUser: () => get('/users/me'),
    updateSettings: (settings) => put('/users/settings', settings),
    setLanguage: (language) => put('/users/language', { targetLanguage: language }),

    // Наборы
    getDecks: () => get('/decks'),
    getPremadeDecks: () => get('/decks/premade'),
    createDeck: (data) => post('/decks', data),
    deleteDeck: (id) => del(`/decks/${id}`),

    // Слова
    addWord: (data) => post('/words/add', data),
    getWords: (deckId) => get(`/words/deck/${deckId}`),
    deleteWord: (id) => del(`/words/${id}`),

    // Повторения
    getDueWords: () => get('/repetitions/due'),
    submitAnswer: (wordId, rating) => post('/repetitions/answer', { wordId, rating }),
    getRepetitionStats: () => get('/repetitions/stats'),
    quickAddWord: (data) => post('/repetitions/quick-add', data),

    // Игры
    startMatching: (count) => get(`/games/matching?count=${count}`),
    submitMatching: (data) => post('/games/matching/submit', data),
    startQuiz: (count) => get(`/games/quiz?count=${count}`),
    submitQuiz: (data) => post('/games/quiz/submit', data),
    startSentence: () => get('/games/sentence'),

    // Статистика
    getStats: () => get('/stats/overview'),
    getWeeklyStats: () => get('/stats/weekly'),
    getForecast: () => get('/stats/forecast'),
    getAchievements: () => get('/stats/achievements'),

    // Челленджи
    getChallenges: () => get('/challenges'),
    createChallenge: (data) => post('/challenges/create', data),
    joinChallenge: (id) => post(`/challenges/${id}/join`),
    getLeaders: (id) => get(`/challenges/${id}/leaders`),
    getMyProgress: (id) => get(`/challenges/${id}/my-progress`),
    getGroups: () => get('/challenges/groups')
  };

  return (
    <ApiContext.Provider value={{ api, loading, error }}>
      {children}
    </ApiContext.Provider>
  );
}

export function useApi() {
  const context = useContext(ApiContext);
  if (!context) {
    throw new Error('useApi must be used within ApiProvider');
  }
  return context;
}
