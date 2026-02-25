import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import pg from 'pg';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import axios from 'axios';

dotenv.config();

const { Pool } = pg;

// Создаём пул подключений к Supabase
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Middleware для валидации Telegram initData
const validateTelegramData = (req, res, next) => {
  const initData = req.headers['x-telegram-init-data'];

  if (!initData) {
    return res.status(401).json({ error: 'No Telegram data provided' });
  }

  try {
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get('hash');
    urlParams.delete('hash');

    const dataCheckString = Array.from(urlParams.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(process.env.TELEGRAM_BOT_TOKEN).digest();
    const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    if (calculatedHash !== hash) {
      return res.status(401).json({ error: 'Invalid Telegram data' });
    }

    const user = urlParams.get('user');
    req.telegramUser = user ? JSON.parse(user) : null;
    next();
  } catch (error) {
    console.error('Telegram validation error:', error);
    res.status(401).json({ error: 'Invalid Telegram data format' });
  }
};

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});

export default async (req, res) => {
  // Добавляем CORS заголовки
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Telegram-Init-Data');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Применяем middleware
  const app = express();
  app.use(cors());
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(compression());
  app.use(express.json());
  app.use(limiter);
  app.use(validateTelegramData);

  // === USERS ===
  app.post('/api/users/init', async (req, res) => {
    try {
      const { telegram_id, username, first_name, language_code } = req.telegramUser || {};
      
      if (!telegram_id) {
        return res.status(400).json({ error: 'Telegram user data required' });
      }

      const result = await pool.query(
        `INSERT INTO users (telegram_id, username, target_language)
         VALUES ($1, $2, $3)
         ON CONFLICT (telegram_id) DO UPDATE SET 
           username = EXCLUDED.username,
           last_seen = NOW()
         RETURNING *`,
        [telegram_id, username, language_code || 'en']
      );

      const token = jwt.sign(
        { telegram_id, username },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '30d' }
      );

      res.json({ user: result.rows[0], token });
    } catch (error) {
      console.error('User init error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/users/me', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const result = await pool.query('SELECT * FROM users WHERE telegram_id = $1', [telegram_id]);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // === DECKS ===
  app.get('/api/decks', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      const result = await pool.query(
        'SELECT * FROM decks WHERE user_id = $1 ORDER BY created_at DESC',
        [user_id]
      );

      res.json(result.rows);
    } catch (error) {
      console.error('Get decks error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/decks', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { name, language, level, topic } = req.body;

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      const result = await pool.query(
        `INSERT INTO decks (name, language, level, topic, user_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [name, language, level, topic, user_id]
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Create deck error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // === WORDS ===
  app.post('/api/words/add', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { word, translation, deck_id, transcription, examples } = req.body;

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const deckResult = await pool.query('SELECT id FROM decks WHERE id = $1 AND user_id = $2', [deck_id, userResult.rows[0].id]);
      if (deckResult.rows.length === 0) {
        return res.status(404).json({ error: 'Deck not found' });
      }

      const result = await pool.query(
        `INSERT INTO words (word, translation, deck_id, transcription, examples)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [word, translation, deck_id, transcription || null, examples || null]
      );

      // Создаём запись о повторении
      await pool.query(
        `INSERT INTO repetitions (user_id, word_id, ease_factor, interval, next_review_date)
         VALUES ($1, $2, 2.5, 1, NOW() + INTERVAL '1 day')`,
        [userResult.rows[0].id, result.rows[0].id]
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Add word error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // === REPETITIONS ===
  app.get('/api/repetitions/due', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      const result = await pool.query(
        `SELECT w.*, r.ease_factor, r.interval, r.next_review_date
         FROM words w
         JOIN repetitions r ON w.id = r.word_id
         JOIN decks d ON w.deck_id = d.id
         WHERE r.user_id = $1 AND r.next_review_date <= NOW()
         ORDER BY r.next_review_date ASC
         LIMIT 20`,
        [user_id]
      );

      res.json(result.rows);
    } catch (error) {
      console.error('Get due repetitions error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/repetitions/answer', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { word_id, rating } = req.body; // rating: 1=hard, 2=good, 3=easy

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      // Получаем текущие параметры повторения
      const repResult = await pool.query(
        'SELECT * FROM repetitions WHERE user_id = $1 AND word_id = $2',
        [user_id, word_id]
      );

      if (repResult.rows.length === 0) {
        return res.status(404).json({ error: 'Repetition not found' });
      }

      let { ease_factor, interval } = repResult.rows[0];

      // Алгоритм SM-2 (Anki)
      if (rating === 1) { // Hard
        ease_factor = Math.max(1.3, ease_factor - 0.2);
        interval = Math.max(1, Math.round(interval * 0.5));
      } else if (rating === 2) { // Good
        interval = Math.round(interval * ease_factor);
      } else if (rating === 3) { // Easy
        ease_factor = ease_factor + 0.15;
        interval = Math.round(interval * ease_factor * 1.3);
      }

      const nextReview = new Date();
      nextReview.setDate(nextReview.getDate() + interval);

      await pool.query(
        `UPDATE repetitions 
         SET ease_factor = $1, interval = $2, next_review_date = $3, reviews_count = reviews_count + 1
         WHERE user_id = $4 AND word_id = $5`,
        [ease_factor, interval, nextReview, user_id, word_id]
      );

      res.json({ success: true, next_review: nextReview, interval });
    } catch (error) {
      console.error('Update repetition error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // === GAMES ===
  app.get('/api/games/matching', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      const result = await pool.query(
        `SELECT w.id, w.word, w.translation
         FROM words w
         JOIN decks d ON w.deck_id = d.id
         WHERE d.user_id = $1
         ORDER BY RANDOM()
         LIMIT 10`,
        [user_id]
      );

      res.json({ pairs: result.rows });
    } catch (error) {
      console.error('Get matching game error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // === STATS ===
  app.get('/api/stats/overview', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      const stats = {};

      // Всего слов
      const wordsCount = await pool.query(
        'SELECT COUNT(*) FROM words w JOIN decks d ON w.deck_id = d.id WHERE d.user_id = $1',
        [user_id]
      );
      stats.total_words = parseInt(wordsCount.rows[0].count);

      // Выучено (interval > 30 дней)
      const learnedCount = await pool.query(
        'SELECT COUNT(*) FROM repetitions WHERE user_id = $1 AND interval > 30',
        [user_id]
      );
      stats.learned_words = parseInt(learnedCount.rows[0].count);

      // На повторении сегодня
      const dueCount = await pool.query(
        'SELECT COUNT(*) FROM repetitions WHERE user_id = $1 AND next_review_date <= NOW()',
        [user_id]
      );
      stats.due_today = parseInt(dueCount.rows[0].count);

      // Всего повторений
      const totalReviews = await pool.query(
        'SELECT COALESCE(SUM(reviews_count), 0) FROM repetitions WHERE user_id = $1',
        [user_id]
      );
      stats.total_reviews = parseInt(totalReviews.rows[0].coalesce);

      res.json(stats);
    } catch (error) {
      console.error('Get stats error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/stats/achievements', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      const achievements = [];

      // Проверка достижений
      const stats = await pool.query(
        `SELECT 
          (SELECT COUNT(*) FROM words w JOIN decks d ON w.deck_id = d.id WHERE d.user_id = $1) as total_words,
          (SELECT COALESCE(SUM(reviews_count), 0) FROM repetitions WHERE user_id = $1) as total_reviews,
          (SELECT COUNT(*) FROM repetitions WHERE user_id = $1 AND interval > 30) as learned_words`,
        [user_id]
      );

      const { total_words, total_reviews, learned_words } = stats.rows[0];

      // Достижения
      if (total_words >= 10) achievements.push({ id: 'first_10_words', name: 'Первые 10 слов', unlocked: true });
      if (total_words >= 100) achievements.push({ id: 'century', name: 'Сотня слов', unlocked: true });
      if (total_reviews >= 100) achievements.push({ id: 'dedicated', name: 'Усердный ученик', unlocked: true });
      if (learned_words >= 50) achievements.push({ id: 'scholar', name: 'Учёный', unlocked: true });

      res.json(achievements);
    } catch (error) {
      console.error('Get achievements error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // === CHALLENGES ===
  app.get('/api/challenges', async (req, res) => {
    try {
      const { telegram_id } = req.telegramUser || {};
      if (!telegram_id) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user_id = userResult.rows[0].id;

      const result = await pool.query(
        `SELECT c.*, 
         (SELECT COUNT(*) FROM challenge_participants cp WHERE cp.challenge_id = c.id) as participants_count,
         (SELECT position FROM challenge_participants WHERE challenge_id = c.id AND user_id = $1) as my_position
         FROM challenges c
         WHERE c.end_date >= NOW()
         ORDER BY c.start_date DESC`,
        [user_id]
      );

      res.json(result.rows);
    } catch (error) {
      console.error('Get challenges error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Обработка ошибок
  app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error'
    });
  });

  // 404
  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Запускаем приложение
  app(req, res);
};
