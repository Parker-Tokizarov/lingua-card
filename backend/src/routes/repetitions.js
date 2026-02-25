import express from 'express';
import { getDueWords, updateRepetition, getUserById, addWord } from '../services/database.js';
import { query } from '../db/index.js';

const router = express.Router();

/**
 * GET /api/repetitions/due
 * Получение слов для повторения на сегодня
 */
router.get('/due', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const dueWords = await getDueWords(user.id);
    
    res.json({
      success: true,
      words: dueWords,
      count: dueWords.length
    });
  } catch (error) {
    console.error('Get due words error:', error);
    res.status(500).json({ error: 'Failed to get due words' });
  }
});

/**
 * POST /api/repetitions/answer
 * Обработка ответа на карточке
 */
router.post('/answer', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { wordId, rating } = req.body;
    
    if (!telegramUser || !wordId || !rating) {
      return res.status(400).json({ error: 'Telegram user data, wordId, and rating required' });
    }
    
    if (!['easy', 'medium', 'hard'].includes(rating)) {
      return res.status(400).json({ error: 'Rating must be easy, medium, or hard' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const newParams = await updateRepetition(user.id, wordId, rating);
    
    if (!newParams) {
      return res.status(404).json({ error: 'Repetition not found' });
    }
    
    // Обновляем счётчик в челленджах если есть активные
    const activeChallenge = await queryOne(
      `SELECT c.* FROM challenges c
       JOIN group_members gm ON c.group_id = gm.group_id
       WHERE gm.user_id = $1 AND c.status = 'active' AND c.end_date > NOW()
       LIMIT 1`,
      [user.id]
    );
    
    if (activeChallenge && rating === 'easy') {
      await query(
        `UPDATE challenge_participants
         SET score = score + 10, words_learned = words_learned + 1
         WHERE challenge_id = $1 AND user_id = $2`,
        [activeChallenge.id, user.id]
      );
    }
    
    res.json({
      success: true,
      nextReview: newParams.nextReviewDate,
      interval: newParams.interval
    });
  } catch (error) {
    console.error('Update repetition error:', error);
    res.status(500).json({ error: 'Failed to update repetition' });
  }
});

/**
 * POST /api/repetitions/quick-add
 * Быстрое добавление слова в повторения
 */
router.post('/quick-add', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { word, translation, deckId } = req.body;
    
    if (!telegramUser || !word || !translation) {
      return res.status(400).json({ error: 'Telegram user data, word, and translation required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Находим или создаём набор "Быстрые слова"
    let deck = await query(
      'SELECT * FROM decks WHERE user_id = $1 AND name = $2',
      [user.id, 'Quick Add']
    );
    
    if (!deck.rows[0]) {
      deck = await query(
        `INSERT INTO decks (name, description, language, user_id)
         VALUES ('Quick Add', 'Быстро добавленные слова', $1, $2)
         RETURNING *`,
        [user.target_language, user.id]
      );
    }
    
    // Добавляем слово
    const newWord = await addWord({
      deckId: deck.rows[0].id,
      userId: user.id,
      word,
      translation,
      transcription: '',
      examples: [],
      audioUrl: '',
      imageUrl: ''
    });
    
    res.json({
      success: true,
      word: newWord
    });
  } catch (error) {
    console.error('Quick add error:', error);
    res.status(500).json({ error: 'Failed to quick add word' });
  }
});

/**
 * GET /api/repetitions/stats
 * Статистика повторений
 */
router.get('/stats', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const stats = await query(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN next_review_date <= NOW() THEN 1 ELSE 0 END) as due,
        SUM(CASE WHEN repetitions_count >= 5 THEN 1 ELSE 0 END) as learned,
        SUM(CASE WHEN repetitions_count > 0 AND repetitions_count < 5 THEN 1 ELSE 0 END) as learning,
        SUM(CASE WHEN repetitions_count = 0 THEN 1 ELSE 0 END) as new
       FROM repetitions
       WHERE user_id = $1`,
      [user.id]
    );
    
    res.json({
      success: true,
      stats: stats.rows[0]
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// Хелпер для одного результата
async function queryOne(text, params) {
  const result = await query(text, params);
  return result.rows[0];
}

export default router;
