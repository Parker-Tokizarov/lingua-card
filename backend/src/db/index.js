import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Создаём пул подключений
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/lingua-card',
  ssl: process.env.NODE_ENV === 'production' 
    ? { rejectUnauthorized: false } 
    : { rejectUnauthorized: false } // Включаем SSL и для разработки (требуется для Supabase)
});

// Создание таблиц
export const createTables = async () => {
  const client = await pool.connect();
  
  try {
    await client.query(`
      -- Пользователи
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        telegram_id BIGINT UNIQUE NOT NULL,
        username TEXT,
        first_name TEXT,
        last_name TEXT,
        native_language TEXT DEFAULT 'ru',
        target_language TEXT DEFAULT 'en',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_premium BOOLEAN DEFAULT FALSE,
        premium_expires_at TIMESTAMP,
        daily_ai_limit INTEGER DEFAULT 10,
        ai_used_today INTEGER DEFAULT 0,
        last_ai_reset DATE DEFAULT CURRENT_DATE
      )
    `);

    await client.query(`
      -- Словари (наборы слов)
      CREATE TABLE IF NOT EXISTS decks (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        language TEXT NOT NULL,
        level TEXT,
        topic TEXT,
        is_public BOOLEAN DEFAULT FALSE,
        is_shared BOOLEAN DEFAULT FALSE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        group_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      -- Слова
      CREATE TABLE IF NOT EXISTS words (
        id SERIAL PRIMARY KEY,
        deck_id INTEGER REFERENCES decks(id) ON DELETE CASCADE,
        word TEXT NOT NULL,
        translation TEXT NOT NULL,
        transcription TEXT,
        part_of_speech TEXT,
        examples JSONB DEFAULT '[]'::jsonb,
        image_url TEXT,
        audio_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      -- Интервальные повторения (SRS)
      CREATE TABLE IF NOT EXISTS repetitions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        word_id INTEGER REFERENCES words(id) ON DELETE CASCADE,
        ease_factor REAL DEFAULT 2.5,
        interval INTEGER DEFAULT 0,
        repetitions_count INTEGER DEFAULT 0,
        next_review_date TIMESTAMP NOT NULL,
        last_review_date TIMESTAMP,
        review_count INTEGER DEFAULT 0,
        correct_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, word_id)
      )
    `);

    await client.query(`
      -- Группы (чаты Telegram)
      CREATE TABLE IF NOT EXISTS groups (
        id SERIAL PRIMARY KEY,
        telegram_chat_id BIGINT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        shared_deck_id INTEGER REFERENCES decks(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      -- Участники групп
      CREATE TABLE IF NOT EXISTS group_members (
        id SERIAL PRIMARY KEY,
        group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        role TEXT DEFAULT 'member',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(group_id, user_id)
      )
    `);

    await client.query(`
      -- Челленджи
      CREATE TABLE IF NOT EXISTS challenges (
        id SERIAL PRIMARY KEY,
        group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        start_date TIMESTAMP NOT NULL,
        end_date TIMESTAMP NOT NULL,
        status TEXT DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      -- Участники челленджей
      CREATE TABLE IF NOT EXISTS challenge_participants (
        id SERIAL PRIMARY KEY,
        challenge_id INTEGER REFERENCES challenges(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        score INTEGER DEFAULT 0,
        words_learned INTEGER DEFAULT 0,
        rank INTEGER,
        UNIQUE(challenge_id, user_id)
      )
    `);

    await client.query(`
      -- История активности
      CREATE TABLE IF NOT EXISTS activity_log (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        action TEXT NOT NULL,
        details JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      -- Настройки пользователя
      CREATE TABLE IF NOT EXISTS user_settings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        daily_reminder_time TEXT DEFAULT '20:00',
        daily_goal INTEGER DEFAULT 10,
        notifications_enabled BOOLEAN DEFAULT TRUE,
        theme TEXT DEFAULT 'system'
      )
    `);

    -- Индексы
    await client.query(`CREATE INDEX IF NOT EXISTS idx_repetitions_next_review ON repetitions(next_review_date)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_repetitions_user_id ON repetitions(user_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_words_deck_id ON words(deck_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_activity_user_id ON activity_log(user_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_activity_created_at ON activity_log(created_at)`);

    console.log('✅ Database tables created successfully');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Хелпер для выполнения запросов
export const query = async (text, params) => {
  const result = await pool.query(text, params);
  return result;
};

// Хелпер для выполнения одного запроса с возвратом одной строки
export const queryOne = async (text, params) => {
  const result = await pool.query(text, params);
  return result.rows[0];
};

export default {
  pool,
  query,
  queryOne,
  createTables
};
