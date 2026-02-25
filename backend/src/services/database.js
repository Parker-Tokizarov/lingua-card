import { query, queryOne } from '../db/index.js';
import { calculateSRS, ratingToQuality, calculateSRSStats } from './srs.js';

/**
 * Создание или получение пользователя
 */
export const findOrCreateUser = async (telegramUser) => {
  const existing = await queryOne(
    'SELECT * FROM users WHERE telegram_id = $1',
    [telegramUser.id]
  );
  
  if (existing) {
    await query(
      `UPDATE users 
       SET username = $1, first_name = $2, last_name = $3, updated_at = CURRENT_TIMESTAMP
       WHERE telegram_id = $4`,
      [telegramUser.username, telegramUser.first_name, telegramUser.last_name, telegramUser.id]
    );
    return existing;
  }
  
  const result = await queryOne(
    `INSERT INTO users (telegram_id, username, first_name, last_name)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [telegramUser.id, telegramUser.username, telegramUser.first_name, telegramUser.last_name]
  );
  
  // Создаём настройки по умолчанию
  await query(
    `INSERT INTO user_settings (user_id, daily_reminder_time, daily_goal)
     VALUES ($1, '20:00', 10)`,
    [result.id]
  );
  
  return result;
};

/**
 * Получение пользователя по ID
 */
export const getUserById = async (userId) => {
  return await queryOne('SELECT * FROM users WHERE id = $1', [userId]);
};

/**
 * Получение пользователя по Telegram ID
 */
export const getUserByTelegramId = async (telegramId) => {
  return await queryOne('SELECT * FROM users WHERE telegram_id = $1', [telegramId]);
};

/**
 * Обновление настроек пользователя
 */
export const updateUserSettings = async (userId, settings) => {
  return await queryOne(
    `INSERT INTO user_settings (user_id, daily_reminder_time, daily_goal, notifications_enabled, theme)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT(user_id) DO UPDATE SET
       daily_reminder_time = EXCLUDED.daily_reminder_time,
       daily_goal = EXCLUDED.daily_goal,
       notifications_enabled = EXCLUDED.notifications_enabled,
       theme = EXCLUDED.theme
     RETURNING *`,
    [userId, settings.dailyReminderTime, settings.dailyGoal, settings.notificationsEnabled, settings.theme]
  );
};

/**
 * Создание нового набора слов
 */
export const createDeck = async (data) => {
  return await queryOne(
    `INSERT INTO decks (name, description, language, level, topic, is_public, user_id, group_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [data.name, data.description, data.language, data.level, data.topic, data.isPublic, data.userId, data.groupId]
  );
};

/**
 * Получение наборов пользователя
 */
export const getUserDecks = async (userId) => {
  const result = await query(
    `SELECT d.*, COUNT(w.id) as word_count
     FROM decks d
     LEFT JOIN words w ON d.id = w.deck_id
     WHERE d.user_id = $1 OR d.is_public = TRUE
     GROUP BY d.id
     ORDER BY d.created_at DESC`,
    [userId]
  );
  return result.rows;
};

/**
 * Добавление слова в набор
 */
export const addWord = async (data) => {
  const wordResult = await queryOne(
    `INSERT INTO words (deck_id, word, translation, transcription, part_of_speech, examples, image_url, audio_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [data.deckId, data.word, data.translation, data.transcription, data.partOfSpeech, JSON.stringify(data.examples), data.imageUrl, data.audioUrl]
  );
  
  // Создаём запись о повторении для пользователя
  if (data.userId) {
    await query(
      `INSERT INTO repetitions (user_id, word_id, next_review_date)
       VALUES ($1, $2, NOW())
       ON CONFLICT(user_id, word_id) DO NOTHING`,
      [data.userId, wordResult.id]
    );
  }
  
  return wordResult;
};

/**
 * Получение слов из набора
 */
export const getWordsByDeck = async (deckId) => {
  const result = await query('SELECT * FROM words WHERE deck_id = $1 ORDER BY created_at DESC', [deckId]);
  return result.rows;
};

/**
 * Получение слов для повторения на сегодня
 */
export const getDueWords = async (userId) => {
  const result = await query(
    `SELECT w.*, r.ease_factor, r.interval, r.repetitions_count, r.next_review_date
     FROM words w
     JOIN repetitions r ON w.id = r.word_id
     WHERE r.user_id = $1 AND r.next_review_date <= NOW()
     ORDER BY r.next_review_date ASC
     LIMIT 20`,
    [userId]
  );
  return result.rows;
};

/**
 * Обновление прогресса повторения
 */
export const updateRepetition = async (userId, wordId, rating) => {
  const repetition = await queryOne(
    `SELECT * FROM repetitions WHERE user_id = $1 AND word_id = $2`,
    [userId, wordId]
  );
  
  if (!repetition) {
    return null;
  }
  
  const quality = ratingToQuality(rating);
  const newParams = calculateSRS({
    easeFactor: repetition.ease_factor,
    interval: repetition.interval,
    repetitionsCount: repetition.repetitions_count
  }, quality);
  
  await query(
    `UPDATE repetitions
     SET ease_factor = $1,
         interval = $2,
         repetitions_count = $3,
         next_review_date = $4,
         last_review_date = NOW(),
         review_count = review_count + 1,
         correct_count = correct_count + $5
     WHERE user_id = $6 AND word_id = $7`,
    [newParams.easeFactor, newParams.interval, newParams.repetitionsCount, newParams.nextReviewDate, quality >= 3 ? 1 : 0, userId, wordId]
  );
  
  // Логируем активность
  await query(
    `INSERT INTO activity_log (user_id, action, details)
     VALUES ($1, 'word_reviewed', $2)`,
    [userId, JSON.stringify({ wordId, rating, newInterval: newParams.interval })]
  );
  
  return newParams;
};

/**
 * Получение статистики SRS пользователя
 */
export const getUserSRSStats = async (userId) => {
  const result = await query(
    `SELECT * FROM repetitions WHERE user_id = $1`,
    [userId]
  );
  return calculateSRSStats(result.rows);
};

/**
 * Получение прогресса пользователя
 */
export const getUserProgress = async (userId) => {
  const stats = await getUserSRSStats(userId);
  
  const activityResult = await query(
    `SELECT DATE(created_at) as date, COUNT(*) as count
     FROM activity_log
     WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '7 days'
     GROUP BY DATE(created_at)
     ORDER BY date DESC`,
    [userId]
  );
  
  const streakResult = await queryOne(
    `SELECT COUNT(DISTINCT DATE(created_at)) as streak
     FROM activity_log
     WHERE user_id = $1`,
    [userId]
  );
  
  return {
    ...stats,
    activity: activityResult.rows,
    streak: streakResult?.streak || 0
  };
};

/**
 * Создание или получение группы
 */
export const findOrCreateGroup = async (telegramChatId, title) => {
  let group = await queryOne('SELECT * FROM groups WHERE telegram_chat_id = $1', [telegramChatId]);
  
  if (!group) {
    group = await queryOne(
      `INSERT INTO groups (telegram_chat_id, title)
       VALUES ($1, $2)
       RETURNING *`,
      [telegramChatId, title]
    );
  }
  
  return group;
};

/**
 * Добавление участника в группу
 */
export const addGroupMember = async (groupId, userId, role = 'member') => {
  await query(
    `INSERT INTO group_members (group_id, user_id, role)
     VALUES ($1, $2, $3)
     ON CONFLICT(group_id, user_id) DO NOTHING`,
    [groupId, userId, role]
  );
};

/**
 * Создание челленджа
 */
export const createChallenge = async (data) => {
  return await queryOne(
    `INSERT INTO challenges (group_id, name, start_date, end_date, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.groupId, data.name, data.startDate, data.endDate, 'active']
  );
};

/**
 * Добавление участника в челлендж
 */
export const joinChallenge = async (challengeId, userId) => {
  await query(
    `INSERT INTO challenge_participants (challenge_id, user_id, score, words_learned)
     VALUES ($1, $2, 0, 0)
     ON CONFLICT(challenge_id, user_id) DO NOTHING`,
    [challengeId, userId]
  );
};

/**
 * Обновление счёта участника челленджа
 */
export const updateChallengeScore = async (challengeId, userId, scoreChange, wordsLearnedChange = 0) => {
  await query(
    `UPDATE challenge_participants
     SET score = score + $1, words_learned = words_learned + $2
     WHERE challenge_id = $3 AND user_id = $4`,
    [scoreChange, wordsLearnedChange, challengeId, userId]
  );
};

/**
 * Получение лидеров челленджа
 */
export const getChallengeLeaders = async (challengeId) => {
  const result = await query(
    `SELECT cp.*, u.first_name, u.last_name, u.username
     FROM challenge_participants cp
     JOIN users u ON cp.user_id = u.id
     WHERE cp.challenge_id = $1
     ORDER BY cp.score DESC, cp.words_learned DESC`,
    [challengeId]
  );
  return result.rows;
};

export default {
  findOrCreateUser,
  getUserById,
  getUserByTelegramId,
  updateUserSettings,
  createDeck,
  getUserDecks,
  addWord,
  getWordsByDeck,
  getDueWords,
  updateRepetition,
  getUserSRSStats,
  getUserProgress,
  findOrCreateGroup,
  addGroupMember,
  createChallenge,
  joinChallenge,
  updateChallengeScore,
  getChallengeLeaders
};
