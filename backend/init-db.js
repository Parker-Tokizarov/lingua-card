import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

console.log('🚀 Инициализация базы данных...\n');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const createTables = async () => {
  const client = await pool.connect();
  
  try {
    console.log('📋 Создание таблиц...\n');
    
    // Пользователи
    await client.query(`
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
    console.log('✅ users');

    // Словари
    await client.query(`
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
    console.log('✅ decks');

    // Слова
    await client.query(`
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
    console.log('✅ words');

    // Повторения
    await client.query(`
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
    console.log('✅ repetitions');

    // Группы
    await client.query(`
      CREATE TABLE IF NOT EXISTS groups (
        id SERIAL PRIMARY KEY,
        telegram_chat_id BIGINT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        shared_deck_id INTEGER REFERENCES decks(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ groups');

    // Участники групп
    await client.query(`
      CREATE TABLE IF NOT EXISTS group_members (
        id SERIAL PRIMARY KEY,
        group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        role TEXT DEFAULT 'member',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(group_id, user_id)
      )
    `);
    console.log('✅ group_members');

    // Челленджи
    await client.query(`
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
    console.log('✅ challenges');

    // Участники челленджей
    await client.query(`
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
    console.log('✅ challenge_participants');

    // История активности
    await client.query(`
      CREATE TABLE IF NOT EXISTS activity_log (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        action TEXT NOT NULL,
        details JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ activity_log');

    // Настройки пользователя
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_settings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        daily_reminder_time TEXT DEFAULT '20:00',
        daily_goal INTEGER DEFAULT 10,
        notifications_enabled BOOLEAN DEFAULT TRUE,
        theme TEXT DEFAULT 'system'
      )
    `);
    console.log('✅ user_settings');

    // Индексы
    await client.query(`CREATE INDEX IF NOT EXISTS idx_repetitions_next_review ON repetitions(next_review_date)`);
    console.log('✅ индексы');

    console.log('\n✅ ВСЕ ТАБЛИЦЫ СОЗДАНЫ!');
    console.log('🎉 База данных готова к работе!\n');
    
  } catch (error) {
    console.error('\n❌ Ошибка при создании таблиц:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

createTables().catch(console.error);
