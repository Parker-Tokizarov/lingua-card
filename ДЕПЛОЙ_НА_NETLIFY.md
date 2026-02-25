# 🚀 ДЕПЛОЙ НА NETLIFY — ПОДРОБНАЯ ИНСТРУКЦИЯ

**LinguaCard Telegram Mini App**

---

## 📋 Что мы делаем

Переносим приложение на **Netlify** — это бесплатный хостинг, который:
- ✅ Работает в РФ без ограничений
- ✅ Хостит и frontend, и backend (serverless функции)
- ✅ Бесплатно: 100GB трафика, 300 минут билда в месяц
- ✅ Не требует карты для регистрации
- ✅ Автоматический HTTPS

---

## ⚡ БЫСТРЫЙ СТАРТ (15 минут)

### Шаг 1: Подготовка проекта

```bash
# Перейдите в папку проекта
cd C:\Users\Andre\Desktop\VS\lingua-card
```

**Проверьте, что файлы созданы:**
- ✅ `netlify.toml` — в корне проекта
- ✅ `frontend/netlify.toml` — в папке frontend
- ✅ `netlify/functions/api.js` — serverless функции
- ✅ `netlify/functions/package.json` — зависимости функций

---

### Шаг 2: Загрузка на GitHub

```bash
# Инициализация Git (если ещё не сделано)
git init

# Добавляем все файлы
git add .

# Коммит
git commit -m "Подготовка к деплою на Netlify"

# Создайте репозиторий на GitHub и добавьте remote
# Замените YOUR_USERNAME на ваш логин GitHub
git remote add origin https://github.com/YOUR_USERNAME/lingua-card.git

# Отправляем на GitHub
git push -u origin main
```

**Если уже есть репозиторий:**
```bash
git add .
git commit -m "Добавлена конфигурация Netlify"
git push
```

---

### Шаг 3: Регистрация на Netlify

1. **Перейдите на** https://app.netlify.com/signup
2. **Зарегистрируйтесь через GitHub** (кнопка "Continue with GitHub")
3. **Подтвердите email** (если потребуется)

---

### Шаг 4: Создание сайта на Netlify

#### Вариант A: Через GitHub (рекомендуется)

1. После входа нажмите **"Add new site"** → **"Import an existing project"**
2. Выберите **GitHub**
3. Найдите ваш репозиторий `lingua-card`
4. Нажмите **"Select repository"**

#### Настройки сборки:

```
Base directory: frontend
Build command: npm run build
Publish directory: dist
Functions directory: netlify/functions
```

5. Нажмите **"Deploy site"**

---

#### Вариант B: Через Netlify CLI (локальный деплой)

```bash
# Установите Netlify CLI глобально
npm install -g netlify-cli

# Авторизуйтесь
netlify login

# Перейдите в папку frontend
cd frontend

# Создайте новый сайт
netlify init

# Выберите:
# - Create & configure a new site
# - Выберите вашу команду (или создайте новую)
# - Введите уникальное имя сайта (например: lingua-card-andre)

# Задеплойте
netlify deploy --prod
```

---

### Шаг 5: Настройка переменных окружения

1. В панели Netlify перейдите в ваш сайт
2. **Site settings** → **Environment variables**
3. Добавьте переменные:

| Ключ | Значение |
|------|----------|
| `DATABASE_URL` | `postgresql://...` (из Supabase) |
| `TELEGRAM_BOT_TOKEN` | Токен бота от @BotFather |
| `JWT_SECRET` | Любая случайная строка (минимум 32 символа) |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | `https://your-site.netlify.app` |

**Где взять:**
- **DATABASE_URL**: Supabase Dashboard → Settings → Database → Connection string (URI mode)
- **TELEGRAM_BOT_TOKEN**: @BotFather в Telegram
- **JWT_SECRET**: Сгенерируйте командой: `openssl rand -base64 32` или просто случайная строка

---

### Шаг 6: Настройка Supabase

Если ещё не настроили:

1. **Перейдите на** https://supabase.com
2. Создайте новый проект
3. Скопируйте **Connection String**:
   - Settings → Database
   - Connection string → URI
   - Формат: `postgresql://postgres.[project]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres`

4. **Создайте таблицы** (выполните SQL в SQL Editor):

```sql
-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    telegram_id BIGINT UNIQUE NOT NULL,
    username VARCHAR(255),
    first_name VARCHAR(255),
    target_language VARCHAR(10) DEFAULT 'en',
    is_premium BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    last_seen TIMESTAMP DEFAULT NOW()
);

-- Таблица наборов слов
CREATE TABLE IF NOT EXISTS decks (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    language VARCHAR(10) DEFAULT 'en',
    level VARCHAR(50),
    topic VARCHAR(255),
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Таблица слов
CREATE TABLE IF NOT EXISTS words (
    id SERIAL PRIMARY KEY,
    deck_id INTEGER REFERENCES decks(id) ON DELETE CASCADE,
    word TEXT NOT NULL,
    translation TEXT NOT NULL,
    transcription TEXT,
    examples JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Таблица повторений (SRS)
CREATE TABLE IF NOT EXISTS repetitions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    word_id INTEGER REFERENCES words(id) ON DELETE CASCADE,
    ease_factor DECIMAL DEFAULT 2.5,
    interval INTEGER DEFAULT 1,
    next_review_date TIMESTAMP DEFAULT NOW(),
    reviews_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, word_id)
);

-- Таблица челленджей
CREATE TABLE IF NOT EXISTS challenges (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Участники челленджей
CREATE TABLE IF NOT EXISTS challenge_participants (
    id SERIAL PRIMARY KEY,
    challenge_id INTEGER REFERENCES challenges(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    score INTEGER DEFAULT 0,
    position INTEGER,
    UNIQUE(challenge_id, user_id)
);

-- История активности
CREATE TABLE IF NOT EXISTS activity_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    action VARCHAR(255),
    details JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Индексы для производительности
CREATE INDEX idx_users_telegram ON users(telegram_id);
CREATE INDEX idx_decks_user ON decks(user_id);
CREATE INDEX idx_words_deck ON words(deck_id);
CREATE INDEX idx_repetitions_user ON repetitions(user_id);
CREATE INDEX idx_repetitions_next_review ON repetitions(next_review_date);
```

---

### Шаг 7: Проверка работы

1. **Подождите 2-3 минуты** пока Netlify построит сайт
2. **Откройте ваш сайт**: `https://your-site.netlify.app`
3. **Проверьте API**: `https://your-site.netlify.app/api/health`

Должно вернуться:
```json
{"status":"ok","timestamp":"2024-..."}
```

---

### Шаг 8: Подключение к Telegram

1. **Откройте @BotFather** в Telegram
2. Отправьте `/mybots` → выберите вашего бота
3. **Bot Settings** → **Menu Button** → **Configure Menu Button**
4. **Отправьте URL**: `https://your-site.netlify.app`
5. **Введите название кнопки**: например, "Открыть приложение"

**Готово!** Теперь пользователи могут открыть приложение через кнопку в боте.

---

## 🔧 Обновление приложения

После изменений в коде:

```bash
# Коммит и пуш изменений
git add .
git commit -m "Описание изменений"
git push

# Netlify автоматически пересоберёт сайт за 1-2 минуты
```

Или через CLI:
```bash
netlify deploy --prod
```

---

## 📊 Мониторинг

### Логи сборки
- **Site overview** → **Deploys** → кликните на последний деплой
- Смотрите **Build log**

### Логи функций
- **Functions** → выберите функцию → **Logs**

### Аналитика
- **Analytics** (нужно включить в настройках)

---

## ⚠️ Возможные проблемы и решения

### Ошибка: "Build failed"

**Проверьте:**
1. Логи сборки в панели Netlify
2. Что `frontend/package.json` содержит правильные скрипты
3. Что `vite.config.js` настроен корректно

**Решение:**
```bash
# Протестируйте сборку локально
cd frontend
npm install
npm run build
```

---

### Ошибка: "API не отвечает"

**Проверьте:**
1. Переменные окружения добавлены в Netlify
2. `DATABASE_URL` правильный (проверьте подключение к Supabase)
3. Функции загружены: **Site overview** → **Functions**

**Решение:**
```bash
# Протестируйте функции локально
netlify dev
```

---

### Ошибка: "CORS"

**Добавьте в `netlify/functions/api.js`:**
```javascript
res.setHeader('Access-Control-Allow-Origin', '*')
```

---

### Ошибка: "Invalid Telegram data"

**Проверьте:**
1. `TELEGRAM_BOT_TOKEN` правильный
2. Frontend отправляет заголовок `X-Telegram-Init-Data`

---

### Ошибка: "Database connection failed"

**Проверьте Supabase:**
1. Проект активен
2. Connection string правильный
3. Брандмауэр не блокирует подключения

**Включение пулинга (обязательно для serverless):**
В Supabase: Settings → Database → Connection Pooling → **Enable**

Используйте пул для connection string:
```
postgresql://postgres.[project]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
```

---

## 📈 Тарифы Netlify

### Free (бесплатно)
- ✅ 100GB трафика/мес
- ✅ 300 минут билда/мес
- ✅ 125,000 вызовов функций/мес
- ✅ Неограниченные сайты
- ✅ Автоматический HTTPS

### Pro ($19/мес)
- 1TB трафика
- 1,000 минут билда
- 2M вызовов функций

**Для старта Free более чем достаточно!**

---

## 🎯 Чек-лист после деплоя

- [ ] Сайт открывается по `https://your-site.netlify.app`
- [ ] `/api/health` возвращает `{"status":"ok"}`
- [ ] Кнопка Menu Button настроена в @BotFather
- [ ] Telegram Mini App открывается в боте
- [ ] Данные сохраняются в Supabase
- [ ] SRS повторения работают

---

## 📞 Поддержка

**Документация:**
- Netlify: https://docs.netlify.com
- Supabase: https://supabase.com/docs
- Telegram Bot API: https://core.telegram.org/bots/api

**Сообщества:**
- Netlify Discord: https://discord.gg/netlify
- Supabase Discord: https://discord.gg/supabase

---

## 🎉 Поздравляю!

Ваше приложение **LinguaCard** теперь доступно пользователям Telegram!

**Ссылка для доступа:**
```
https://t.me/YOUR_BOT_USERNAME
```

**Web App URL:**
```
https://your-site.netlify.app
```

---

**Удачи в развитии проекта! 🚀**
