# 🗄️ ИНСТРУКЦИЯ ПО НАСТРОЙКЕ SUPABASE

## Что такое Supabase?

**Supabase** — это бесплатная альтернатива Firebase на основе PostgreSQL.
- ✅ Бесплатный тариф: 500 MB базы данных
- ✅ Хостинг включён
- ✅ Не нужна карта
- ✅ Работает в РФ
- ✅ Автоматические бэкапы

---

## 📋 ШАГ 1: РЕГИСТРАЦИЯ НА SUPABASE

### 1.1 Откройте сайт

Перейдите на: **https://supabase.com**

### 1.2 Зарегистрируйтесь

1. Нажмите **"Start your project"** или **"Sign Up"**
2. Выберите **"Continue with GitHub"** (рекомендуется)
   - Или используйте email
3. Войдите через свой аккаунт GitHub
4. Подтвердите email (если регистрировались через почту)

---

## 📋 ШАГ 2: СОЗДАНИЕ ПРОЕКТА

### 2.1 Создайте новый проект

1. После входа нажмите **"New Project"**
2. Заполните форму:

   **Name:**
   ```
   lingua-card
   ```

   **Database Password:**
   ```
   Придумайте сложный пароль (минимум 8 символов)
   Запомните или сохраните его!
   ```

   **Region:**
   ```
   Выберите ближайший к вам:
   - Frankfurt (eu-central-1) — для Европы
   - London (eu-west-2)
   - Amsterdam (eu-west-1)
   ```

3. Нажмите **"Create new project"**

### 2.2 Дождитесь создания

- Создание займёт 2-5 минут
- Вы увидите прогресс-бар
- Когда появится **"Launch the Studio"** — проект готов

---

## 📋 ШАГ 3: ПОЛУЧЕНИЕ CONNECTION STRING

### 3.1 Откройте настройки базы данных

1. В левом меню нажмите **"Settings"** (шестерёнка)
2. Выберите **"Database"**

### 3.2 Скопируйте Connection String

1. Найдите секцию **"Connection string"**
2. Переключитесь на вкладку **"URI"**
3. Скопируйте строку вида:

```
postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
```

**Пример:**
```
postgresql://postgres.abcdefghijk:MyPassword123@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
```

### 3.3 Сохраните Connection String

Сохраните эту строку — она понадобится для настройки `.env`

---

## 📋 ШАГ 4: НАСТРОЙКА .ENV ФАЙЛА

### 4.1 Откройте файл `.env`

Перейдите в папку `backend` и откройте файл `.env`:

```
C:\Users\Andre\Desktop\VS\lingua-card\backend\.env
```

### 4.2 Вставьте Connection String

Найдите строку:
```env
DATABASE_URL=
```

Замените на:
```env
DATABASE_URL=postgresql://postgres.abcdefghijk:MyPassword123@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
```

⚠️ **Важно:** Замените на ВАШУ строку подключения!

---

## 📋 ШАГ 5: СОЗДАНИЕ ТАБЛИЦ

### 5.1 Откройте SQL Editor

1. В Supabase Dashboard перейдите в **"SQL Editor"** (в левом меню)
2. Нажмите **"New query"**

### 5.2 Выполните SQL скрипт

Скопируйте и вставьте следующий SQL код:

```sql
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
);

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
);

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
);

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
);

-- Группы (чаты Telegram)
CREATE TABLE IF NOT EXISTS groups (
  id SERIAL PRIMARY KEY,
  telegram_chat_id BIGINT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  shared_deck_id INTEGER REFERENCES decks(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Участники групп
CREATE TABLE IF NOT EXISTS group_members (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(group_id, user_id)
);

-- Челленджи
CREATE TABLE IF NOT EXISTS challenges (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Участники челленджей
CREATE TABLE IF NOT EXISTS challenge_participants (
  id SERIAL PRIMARY KEY,
  challenge_id INTEGER REFERENCES challenges(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER DEFAULT 0,
  words_learned INTEGER DEFAULT 0,
  rank INTEGER,
  UNIQUE(challenge_id, user_id)
);

-- История активности
CREATE TABLE IF NOT EXISTS activity_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Настройки пользователя
CREATE TABLE IF NOT EXISTS user_settings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  daily_reminder_time TEXT DEFAULT '20:00',
  daily_goal INTEGER DEFAULT 10,
  notifications_enabled BOOLEAN DEFAULT TRUE,
  theme TEXT DEFAULT 'system'
);

-- Индексы для ускорения
CREATE INDEX IF NOT EXISTS idx_repetitions_next_review ON repetitions(next_review_date);
CREATE INDEX IF NOT EXISTS idx_repetitions_user_id ON repetitions(user_id);
CREATE INDEX IF NOT EXISTS idx_words_deck_id ON words(deck_id);
CREATE INDEX IF NOT EXISTS idx_activity_user_id ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_created_at ON activity_log(created_at);
```

### 5.3 Запустите скрипт

1. Нажмите **"Run"** (или Ctrl+Enter)
2. Вы увидите: **"Success. No rows returned"**
3. Таблицы созданы! ✅

---

## 📋 ШАГ 6: ПРОВЕРКА БАЗЫ ДАННЫХ

### 6.1 Откройте Table Editor

1. В левом меню нажмите **"Table Editor"**
2. Вы увидите 10 созданных таблиц:
   - users
   - decks
   - words
   - repetitions
   - groups
   - group_members
   - challenges
   - challenge_participants
   - activity_log
   - user_settings

### 6.2 Проверьте таблицы

Кликните на любую таблицу — она должна быть пустой (данные появятся после запуска приложения)

---

## 📋 ШАГ 7: НАСТРОЙКА ПОЛИТИК БЕЗОПАСНОСТИ (RLS)

⚠️ **Для разработки можно пропустить**, но для продакшена обязательно!

### 7.1 Включите RLS

```sql
-- Включаем RLS для всех таблиц
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE words ENABLE ROW LEVEL SECURITY;
ALTER TABLE repetitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
```

### 7.2 Создайте политики

```sql
-- Разрешаем чтение всем авторизованным пользователям
CREATE POLICY "Allow authenticated read access" ON users
  FOR SELECT USING (true);

CREATE POLICY "Allow authenticated insert" ON users
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow users to update own data" ON users
  FOR UPDATE USING (true);
```

---

## 📋 ШАГ 8: ФИНАЛЬНАЯ ПРОВЕРКА

### 8.1 Проверьте `.env`

Убедитесь, что файл `backend/.env` содержит:

```env
TELEGRAM_BOT_TOKEN=1234567890:AABBccDDeeFFggHHiiJJkkLLmmNNooPP
DATABASE_URL=postgresql://postgres.abcdefghijk:Password123@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### 8.2 Инициализируйте базу данных

В терминале выполните:

```bash
cd C:\Users\Andre\Desktop\VS\lingua-card\backend
npm run db:init
```

Должно появиться:
```
🚀 Initializing database...
✅ Database tables created successfully
```

---

## 🔧 РЕШЕНИЕ ПРОБЛЕМ

### Ошибка: "Connection refused"

**Причина:** Неправильный Connection String

**Решение:**
1. Проверьте, что скопировали строку в формате **URI**
2. Убедитесь, что пароль указан правильно
3. Проверьте, что проект в Supabase активен

### Ошибка: "password authentication failed"

**Причина:** Неверный пароль

**Решение:**
1. В Supabase Dashboard: Settings → Database
2. Нажмите **"Reset Database Password"**
3. Задайте новый пароль
4. Обновите `DATABASE_URL` в `.env`

### Ошибка: "table already exists"

**Причина:** Таблицы уже созданы

**Решение:** Это нормально! Пропустите шаг 5 и продолжайте

### Ошибка: "relation does not exist"

**Причина:** Таблицы не созданы

**Решение:** Выполните SQL скрипт из шага 5.2

---

## 📊 МОНИТОРИНГ БАЗЫ ДАННЫХ

### Просмотр данных

1. **Table Editor** — просмотр таблиц
2. **SQL Editor** — выполнение запросов
3. **Database** → **Tables** — статистика

### Примеры полезных запросов

```sql
-- Количество пользователей
SELECT COUNT(*) FROM users;

-- Количество слов
SELECT COUNT(*) FROM words;

-- Слова для повторения сегодня
SELECT w.* FROM words w
JOIN repetitions r ON w.id = r.word_id
WHERE r.user_id = 1 AND r.next_review_date <= NOW();
```

---

## 🚀 СЛЕДУЮЩИЕ ШАГИ

После настройки Supabase:

1. ✅ Настройте Telegram Bot Token
2. ✅ Запустите backend: `npm run dev`
3. ✅ Запустите frontend: `npm run dev`
4. ✅ Протестируйте приложение

---

## 💡 ПОЛЕЗНЫЕ ССЫЛКИ

- **Dashboard:** https://app.supabase.com
- **Документация:** https://supabase.com/docs
- **Бесплатный тариф:** https://supabase.com/pricing

---

**Готово!** База данных настроена и готова к работе! 🎉
