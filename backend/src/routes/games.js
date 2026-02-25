import express from 'express';
import { getUserById } from '../services/database.js';
import { query } from '../db/index.js';

const router = express.Router();

/**
 * GET /api/games/matching
 * Игра "Матчинг" - сопоставление слов и переводов
 */
router.get('/matching', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { count = 6 } = req.query;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const words = await query(
      `SELECT w.id, w.word, w.translation
       FROM words w
       JOIN repetitions r ON w.id = r.word_id
       WHERE r.user_id = $1
       ORDER BY RANDOM()
       LIMIT $2`,
      [user.id, parseInt(count)]
    );
    
    if (words.rows.length < 2) {
      return res.json({
        success: true,
        message: 'Not enough words. Add more words to play.',
        gameData: null
      });
    }
    
    const pairs = words.rows.map(w => ({
      id: w.id,
      word: w.word,
      translation: w.translation
    }));
    
    const wordList = pairs.map(p => ({ id: p.id, text: p.word, type: 'word' }));
    const translationList = pairs.map(p => ({ id: p.id, text: p.translation, type: 'translation' }));
    
    const shuffle = (array) => array.sort(() => Math.random() - 0.5);
    
    res.json({
      success: true,
      gameData: {
        type: 'matching',
        pairs: pairs.length,
        words: shuffle(wordList),
        translations: shuffle(translationList),
        timeLimit: 60
      }
    });
  } catch (error) {
    console.error('Matching game error:', error);
    res.status(500).json({ error: 'Failed to start matching game' });
  }
});

/**
 * POST /api/games/matching/submit
 * Отправка результата игры "Матчинг"
 */
router.post('/matching/submit', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { matches, timeSpent } = req.body;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    let correct = 0;
    let incorrect = 0;
    
    for (const match of matches) {
      const word = await query('SELECT translation FROM words WHERE id = $1', [match.wordId]);
      if (word.rows[0] && word.rows[0].translation === match.translation) {
        correct++;
      } else {
        incorrect++;
      }
    }
    
    const accuracy = matches.length > 0 ? Math.round((correct / matches.length) * 100) : 0;
    const score = correct * 100 + Math.max(0, 60 - timeSpent) * 10;
    
    await query(
      `INSERT INTO activity_log (user_id, action, details)
       VALUES ($1, 'game_completed', $2)`,
      [user.id, JSON.stringify({ game: 'matching', score, accuracy, timeSpent, correct, incorrect })]
    );
    
    res.json({
      success: true,
      result: { correct, incorrect, accuracy, score, timeSpent }
    });
  } catch (error) {
    console.error('Matching submit error:', error);
    res.status(500).json({ error: 'Failed to submit matching game' });
  }
});

/**
 * GET /api/games/quiz
 * Игра "Викторина" - выбор правильного перевода
 */
router.get('/quiz', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { count = 10 } = req.query;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const words = await query(
      `SELECT w.id, w.word, w.translation
       FROM words w
       JOIN repetitions r ON w.id = r.word_id
       WHERE r.user_id = $1
       ORDER BY RANDOM()
       LIMIT $2`,
      [user.id, parseInt(count)]
    );
    
    if (words.rows.length < 4) {
      return res.json({
        success: true,
        message: 'Not enough words. Add at least 4 words to play.',
        gameData: null
      });
    }
    
    const allTranslations = await query(
      `SELECT DISTINCT translation FROM words WHERE deck_id IN (
        SELECT id FROM decks WHERE user_id = $1
      )`,
      [user.id]
    );
    
    const questions = words.rows.map(word => {
      const wrongAnswers = allTranslations.rows
        .filter(t => t.translation !== word.translation)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(t => t.translation);
      
      const options = [...wrongAnswers, word.translation].sort(() => Math.random() - 0.5);
      
      return {
        wordId: word.id,
        word: word.word,
        correctAnswer: word.translation,
        options
      };
    });
    
    res.json({
      success: true,
      gameData: {
        type: 'quiz',
        questions
      }
    });
  } catch (error) {
    console.error('Quiz game error:', error);
    res.status(500).json({ error: 'Failed to start quiz game' });
  }
});

/**
 * POST /api/games/quiz/submit
 * Отправка результата викторины
 */
router.post('/quiz/submit', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { answers } = req.body;
    
    if (!telegramUser || !answers) {
      return res.status(400).json({ error: 'Telegram user data and answers required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    let correct = 0;
    const results = [];
    
    for (const answer of answers) {
      const word = await query('SELECT translation FROM words WHERE id = $1', [answer.wordId]);
      const isCorrect = word.rows[0] && word.rows[0].translation === answer.selectedAnswer;
      if (isCorrect) correct++;
      
      results.push({
        wordId: answer.wordId,
        correct: isCorrect,
        selectedAnswer: answer.selectedAnswer,
        correctAnswer: word.rows[0]?.translation
      });
    }
    
    const accuracy = answers.length > 0 ? Math.round((correct / answers.length) * 100) : 0;
    const score = correct * 100;
    
    await query(
      `INSERT INTO activity_log (user_id, action, details)
       VALUES ($1, 'game_completed', $2)`,
      [user.id, JSON.stringify({ game: 'quiz', score, accuracy, correct, total: answers.length })]
    );
    
    res.json({
      success: true,
      result: { correct, total: answers.length, accuracy, score, details: results }
    });
  } catch (error) {
    console.error('Quiz submit error:', error);
    res.status(500).json({ error: 'Failed to submit quiz' });
  }
});

/**
 * GET /api/games/sentence
 * Игра "Составь предложение"
 */
router.get('/sentence', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const wordsWithExamples = await query(
      `SELECT w.id, w.word, w.examples
       FROM words w
       WHERE w.deck_id IN (SELECT id FROM decks WHERE user_id = $1)
       AND w.examples IS NOT NULL AND w.examples != '[]'::jsonb
       ORDER BY RANDOM()
       LIMIT 5`,
      [user.id]
    );
    
    if (wordsWithExamples.rows.length === 0) {
      return res.json({
        success: true,
        message: 'No words with examples available.',
        gameData: null
      });
    }
    
    const questions = wordsWithExamples.rows.map(w => {
      const examples = typeof w.examples === 'string' ? JSON.parse(w.examples) : w.examples;
      const example = examples[0] || { text: w.word };
      const words = example.text.split(' ').filter(w => w.length > 0);
      const shuffled = [...words].sort(() => Math.random() - 0.5);
      
      return {
        wordId: w.id,
        targetWord: w.word,
        correctSentence: example.text,
        shuffledWords: shuffled
      };
    });
    
    res.json({
      success: true,
      gameData: {
        type: 'sentence',
        questions
      }
    });
  } catch (error) {
    console.error('Sentence game error:', error);
    res.status(500).json({ error: 'Failed to start sentence game' });
  }
});

export default router;
