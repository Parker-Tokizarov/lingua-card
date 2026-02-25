import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

console.log('🔍 Проверка подключения к Supabase...\n');
console.log('DATABASE_URL:', process.env.DATABASE_URL ? 'указан' : 'НЕ указан');
console.log('URL (первые 50 символов):', process.env.DATABASE_URL?.substring(0, 50) + '...');
console.log();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

pool.query('SELECT NOW() as current_time, version() as db_version')
  .then((result) => {
    console.log('✅ ПОДКЛЮЧЕНИЕ УСПЕШНО!');
    console.log('Время сервера:', result.rows[0].current_time);
    console.log('Версия PostgreSQL:', result.rows[0].db_version);
    console.log();
    console.log('🎉 База данных готова к работе!');
    return pool.end();
  })
  .catch((error) => {
    console.error('❌ ОШИБКА ПОДКЛЮЧЕНИЯ:');
    console.error('Код:', error.code);
    console.error('Сообщение:', error.message);
    console.error();
    console.log('Возможные причины:');
    console.log('1. Неверный пароль');
    console.log('2. Проект в Supabase на паузе');
    console.log('3. Неверный Connection String');
    console.log();
    console.log('Проверьте:');
    console.log('- Откройте https://app.supabase.com');
    console.log('- Settings → Database → Connection string (URI)');
    console.log('- Скопируйте полную строку и вставьте в .env');
    pool.end();
  });
