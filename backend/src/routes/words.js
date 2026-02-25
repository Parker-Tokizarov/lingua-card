import express from 'express';
import { addWord, getWordsByDeck, getUserById } from '../services/database.js';
import { processNewWord } from '../services/ai.js';
import { query } from '../db/index.js';

const router = express.Router();

/**
 * POST /api/words/add
 * Добавление нового слова с AI-обработкой
 */
router.post('/add', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { deckId, word, skipAI = false } = req.body;
    
    if (!telegramUser || !deckId || !word) {
      return res.status(400).json({ error: 'Telegram user data, deckId, and word required' });
    }
    
    const user = await getUserById(telegramUser.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Проверяем лимит AI
    if (!skipAI && user.ai_used_today >= user.daily_ai_limit && !user.is_premium) {
      return res.status(429).json({ 
        error: 'AI limit reached',
        message: 'Daily AI limit reached. Upgrade to Premium for unlimited AI.'
      });
    }
    
    // Обрабатываем слово через AI
    const wordData = await processNewWord(word, user.target_language, user.native_language);
    
    // Добавляем слово в БД
    const newWord = await addWord({
      deckId,
      userId: user.id,
      ...wordData
    });
    
    // Увеличиваем счётчик использования AI
    if (!skipAI) {
      await query('UPDATE users SET ai_used_today = ai_used_today + 1 WHERE id = $1', [user.id]);
    }
    
    res.json({
      success: true,
      word: newWord
    });
  } catch (error) {
    console.error('Add word error:', error);
    res.status(500).json({ error: 'Failed to add word' });
  }
});

/**
 * POST /api/words/bulk-import
 * Массовый импорт слов из текста
 */
router.post('/bulk-import', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { deckId, text } = req.body;
    
    if (!telegramUser || !deckId || !text) {
      return res.status(400).json({ error: 'Telegram user data, deckId, and text required' });
    }
    
    // Извлекаем слова из текста (простая эвристика)
    const words = text.match(/\b[a-zA-Zа-яА-ЯёЁ]{3,}\b/g) || [];
    const uniqueWords = [...new Set(words)].slice(0, 10); // Максимум 10 слов
    
    res.json({
      success: true,
      words: uniqueWords,
      message: `Found ${uniqueWords.length} words to import`
    });
  } catch (error) {
    console.error('Bulk import error:', error);
    res.status(500).json({ error: 'Failed to import words' });
  }
});

/**
 * GET /api/words/deck/:deckId
 * Получение слов из набора
 */
router.get('/deck/:deckId', async (req, res) => {
  try {
    const { deckId } = req.params;
    
    const words = await getWordsByDeck(deckId);
    
    res.json({
      success: true,
      words
    });
  } catch (error) {
    console.error('Get words error:', error);
    res.status(500).json({ error: 'Failed to get words' });
  }
});

/**
 * GET /api/words/:id
 * Получение конкретного слова
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const word = await query('SELECT * FROM words WHERE id = $1', [id]);
    
    if (!word) {
      return res.status(404).json({ error: 'Word not found' });
    }
    
    res.json({
      success: true,
      word
    });
  } catch (error) {
    console.error('Get word error:', error);
    res.status(500).json({ error: 'Failed to get word' });
  }
});

/**
 * PUT /api/words/:id
 * Обновление слова
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { word, translation, transcription, examples } = req.body;
    
    const updatedWord = await query(
      `UPDATE words
       SET word = $1, translation = $2, transcription = $3, examples = $4
       WHERE id = $5
       RETURNING *`,
      [word, translation, transcription, JSON.stringify(examples), id]
    );
    
    res.json({
      success: true,
      word: updatedWord.rows[0]
    });
  } catch (error) {
    console.error('Update word error:', error);
    res.status(500).json({ error: 'Failed to update word' });
  }
});

/**
 * DELETE /api/words/:id
 * Удаление слова
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await query('DELETE FROM repetitions WHERE word_id = $1', [id]);
    await query('DELETE FROM words WHERE id = $1', [id]);
    
    res.json({
      success: true,
      message: 'Word deleted'
    });
  } catch (error) {
    console.error('Delete word error:', error);
    res.status(500).json({ error: 'Failed to delete word' });
  }
});

export default router;
