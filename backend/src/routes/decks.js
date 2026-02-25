import express from 'express';
import { createDeck, getUserDecks, getUserById } from '../services/database.js';
import { query } from '../db/index.js';

const router = express.Router();

/**
 * GET /api/decks
 * Получение всех наборов пользователя
 */
router.get('/', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const decks = await getUserDecks(user.id);
    
    res.json({
      success: true,
      decks
    });
  } catch (error) {
    console.error('Get decks error:', error);
    res.status(500).json({ error: 'Failed to get decks' });
  }
});

/**
 * POST /api/decks
 * Создание нового набора
 */
router.post('/', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { name, description, language, level, topic } = req.body;
    
    if (!telegramUser || !name || !language) {
      return res.status(400).json({ error: 'Telegram user data, name, and language required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const deck = await createDeck({
      name,
      description: description || '',
      language,
      level: level || null,
      topic: topic || null,
      isPublic: false,
      userId: user.id
    });
    
    res.json({
      success: true,
      deck
    });
  } catch (error) {
    console.error('Create deck error:', error);
    res.status(500).json({ error: 'Failed to create deck' });
  }
});

/**
 * GET /api/decks/premade
 * Получение готовых наборов слов
 */
router.get('/premade', (req, res) => {
  const premadeDecks = [
    {
      id: 'a1-basic',
      name: 'A1 Basic Vocabulary',
      description: 'Базовая лексика уровня A1 (500 слов)',
      language: 'en',
      level: 'A1',
      topic: 'general',
      wordCount: 500,
      isPremade: true
    },
    {
      id: 'a2-elementary',
      name: 'A2 Elementary',
      description: 'Лексика уровня A2 (800 слов)',
      language: 'en',
      level: 'A2',
      topic: 'general',
      wordCount: 800,
      isPremade: true
    },
    {
      id: 'b1-intermediate',
      name: 'B1 Intermediate',
      description: 'Лексика уровня B1 (1200 слов)',
      language: 'en',
      level: 'B1',
      topic: 'general',
      wordCount: 1200,
      isPremade: true
    },
    {
      id: 'travel',
      name: 'Travel English',
      description: 'Слова для путешествий (300 слов)',
      language: 'en',
      level: 'A1-A2',
      topic: 'travel',
      wordCount: 300,
      isPremade: true
    },
    {
      id: 'business',
      name: 'Business English',
      description: 'Деловая лексика (500 слов)',
      language: 'en',
      level: 'B1-B2',
      topic: 'business',
      wordCount: 500,
      isPremade: true
    },
    {
      id: 'it-tech',
      name: 'IT & Tech',
      description: 'Техническая лексика (400 слов)',
      language: 'en',
      level: 'B1-C1',
      topic: 'it',
      wordCount: 400,
      isPremade: true
    }
  ];
  
  res.json({
    success: true,
    decks: premadeDecks
  });
});

/**
 * GET /api/decks/:id
 * Получение конкретного набора
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const deck = await query('SELECT * FROM decks WHERE id = $1', [id]);
    
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }
    
    res.json({
      success: true,
      deck: deck.rows[0]
    });
  } catch (error) {
    console.error('Get deck error:', error);
    res.status(500).json({ error: 'Failed to get deck' });
  }
});

/**
 * PUT /api/decks/:id
 * Обновление набора
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, isPublic } = req.body;
    
    const updatedDeck = await query(
      `UPDATE decks
       SET name = $1, description = $2, is_public = $3
       WHERE id = $4
       RETURNING *`,
      [name, description, isPublic ? 1 : 0, id]
    );
    
    res.json({
      success: true,
      deck: updatedDeck.rows[0]
    });
  } catch (error) {
    console.error('Update deck error:', error);
    res.status(500).json({ error: 'Failed to update deck' });
  }
});

/**
 * DELETE /api/decks/:id
 * Удаление набора
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await query('DELETE FROM words WHERE deck_id = $1', [id]);
    await query('DELETE FROM decks WHERE id = $1', [id]);
    
    res.json({
      success: true,
      message: 'Deck deleted'
    });
  } catch (error) {
    console.error('Delete deck error:', error);
    res.status(500).json({ error: 'Failed to delete deck' });
  }
});

export default router;
