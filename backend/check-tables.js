import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 1, // Один подключение для стабильности
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

const checkTables = async () => {
  try {
    console.log('📊 Проверка таблиц...\n');
    
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('Существующие таблицы:');
    result.rows.forEach(row => console.log(`  - ${row.table_name}`));
    console.log();
    
    if (result.rows.length >= 10) {
      console.log('✅ Все таблицы созданы!');
    } else {
      console.log('⚠️  Некоторые таблицы отсутствуют');
    }
    
  } catch (error) {
    console.error('❌ Ошибка:', error.message);
  } finally {
    await pool.end();
  }
};

checkTables();
