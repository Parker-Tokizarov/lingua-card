# LinguaCard — Telegram Mini App для изучения иностранных слов 📚

Полноценное приложение для изучения иностранных языков с интервальными повторениями (SRS), бесплатными API и социальными функциями.

## ⚡ Быстрый старт

### 1. Настройка (5 минут)

```bash
# 1. Заполните backend/.env
# 2. Настройте Supabase (инструкция: SUPABASE_SETUP.md)
# 3. Запустите install.bat
.\install.bat

# 4. Инициализируйте БД
cd backend
npm run db:init

# 5. Запустите приложение
.\start.bat
```

### 2. Публикация на Netlify (5 минут) 🚀

```bash
# Загрузка на GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/lingua-card.git
git push -u origin main

# Деплой на Netlify:
# 1. https://app.netlify.com/signup
# 2. Import an existing project → GitHub → lingua-card
# 3. Настройки: Base directory: frontend, Build command: npm run build
# 4. Добавьте переменные окружения (DATABASE_URL, TELEGRAM_BOT_TOKEN, JWT_SECRET)
```

📖 **Подробные инструкции:**
- [`БЫСТРЫЙ_ДЕПЛОЙ_NETLIFY.md`](./БЫСТРЫЙ_ДЕПЛОЙ_NETLIFY.md) — **БЫСТРЫЙ СТАРТ (5 минут)**
- [`ДЕПЛОЙ_НА_NETLIFY.md`](./ДЕПЛОЙ_НА_NETLIFY.md) — полная инструкция
- [`СУПАBASE_SETUP.md`](./SUPABASE_SETUP.md) — настройка базы данных

## 📁 Структура проекта

```
lingua-card/
├── backend/           # Node.js + Express + PostgreSQL
│   ├── src/
│   │   ├── db/       # База данных
│   │   ├── routes/   # API маршруты
│   │   ├── services/ # Бизнес-логика
│   │   └── index.js  # Точка входа
│   ├── .env
│   └── package.json
│
├── frontend/          # React + Vite
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   └── App.jsx
│   └── package.json
│
├── bot/               # Telegram Bot
│   ├── src/
│   │   └── index.js
│   └── package.json
│
└── README.md
```

## 🚀 Быстрый старт

### 1. Установка зависимостей

```bash
# Backend
cd backend
npm install

# Frontend  
cd ../frontend
npm install

# Bot
cd ../bot
npm install
```

### 2. Настройка переменных окружения

Создайте `backend/.env`:

```env
# Telegram Bot (получить у @BotFather)
TELEGRAM_BOT_TOKEN=1234567890:AABBccDDeeFFggHHiiJJkkLLmmNNooPP

# OpenAI API (опционально, для AI-примеров)
OPENAI_API_KEY=sk-...

# База данных PostgreSQL
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/lingua-card

# Server
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### 3. Установка PostgreSQL

**Windows:**
- Скачайте с https://www.postgresql.org/download/windows/
- Или используйте Docker: `docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres`

**Создайте базу данных:**
```bash
psql -U postgres
CREATE DATABASE lingua-card;
\q
```

### 4. Инициализация БД

```bash
cd backend
npm run db:init
```

### 5. Запуск приложения

**Терминал 1 - Backend:**
```bash
cd backend
npm run dev
# http://localhost:3000
```

**Терминал 2 - Frontend:**
```bash
cd frontend
npm run dev
# http://localhost:5173
```

**Терминал 3 - Bot (опционально):**
```bash
cd bot
npm run dev
```

## 📱 Подключение к Telegram

### 1. Создайте бота

1. Откройте [@BotFather](https://t.me/BotFather)
2. `/newbot` → введите имя и username
3. Сохраните токен

### 2. Настройте Menu Button

1. В @BotFather: `/mybots` → выберите бота
2. Bot Settings → Menu Button → Configure
3. Отправьте URL: `https://your-app.vercel.app`

### 3. Локальная разработка

Для тестирования Mini App локально используйте **ngrok**:

```bash
# Установите ngrok
# https://ngrok.com/download

ngrok http 5173
```

Используйте полученный HTTPS URL в настройках бота.

## 🔧 API Endpoints

| Метод | Endpoint | Описание |
|-------|----------|----------|
| POST | `/api/users/init` | Инициализация пользователя |
| GET | `/api/users/me` | Данные пользователя |
| GET | `/api/decks` | Мои наборы |
| POST | `/api/decks` | Создать набор |
| POST | `/api/words/add` | Добавить слово (с AI) |
| GET | `/api/repetitions/due` | Слова на сегодня |
| POST | `/api/repetitions/answer` | Ответ (easy/medium/hard) |
| GET | `/api/games/matching` | Начать игру |
| GET | `/api/stats/overview` | Статистика |
| GET | `/api/stats/achievements` | Достижения |
| GET | `/api/challenges` | Челленджи |

## 🤖 Команды бота

| Команда | Описание |
|---------|----------|
| `/start` | Запустить бота |
| `/help` | Справка |
| `/stats` | Статистика |
| Переслать сообщение | Добавить слова из текста |

## 📊 База данных

### Таблицы

**users** — пользователи
- id, telegram_id, username, target_language, is_premium

**decks** — наборы слов
- id, name, language, level, topic, user_id

**words** — слова
- id, deck_id, word, translation, transcription, examples (JSONB)

**repetitions** — SRS повторения
- id, user_id, word_id, ease_factor, interval, next_review_date

**challenges** — челленджи
- id, group_id, name, start_date, end_date

**activity_log** — история активности

## 🎮 Игры

### Матчинг
Сопоставьте слова с переводом на время.

### Викторина  
Выберите правильный перевод из 4 вариантов.

### Составь предложение
Соберите предложение из перемешанных слов.

## 🏆 Социальные функции

### Группы
- Создайте общий словарь для чата
- Все участники видят слова

### Челленджи
- Длительность: 3, 7, 14, 30 дней
- Таблица лидеров
- Очки за выученные слова

## 🎨 Технологии

## 🎨 Технологии

**Backend:**
- Node.js + Express
- PostgreSQL (через Supabase)
- Бесплатные API (MyMemory, LibreTranslate, Google TTS)

**Frontend:**
- React 18
- React Router v6
- Vite
- Telegram WebApp SDK

**Bot:**
- node-telegram-bot-api

**Бесплатные API (не требуют ключей):**
- MyMemory Translation — перевод
- LibreTranslate — перевод (альтернатива)
- Google TTS — озвучка
- Unsplash Source — изображения

## 📈 Монетизация

### Free
- 1000 слов в наборах
- 30 своих слов/месяц
- 10 AI-генераций/день

### Premium (299₽/мес)
- Безлимитные слова
- Безлимитные AI
- Детальная статистика
- Экспорт данных

## 🚀 Деплой

### Backend (Railway)

```bash
railway login
railway init
railway add postgres
railway up
```

### Frontend (Vercel)

```bash
npm install -g vercel
vercel --prod
```

### Переменные для продакшена

```env
DATABASE_URL=postgresql://... (от Railway)
FRONTEND_URL=https://your-app.vercel.app
NODE_ENV=production
```

## 🛠️ Разработка

### Добавить новый маршрут

1. Создайте файл в `backend/src/routes/`
2. Подключите в `backend/src/index.js`

### Добавить новую страницу

1. Создайте компонент в `frontend/src/pages/`
2. Добавьте роут в `frontend/src/App.jsx`

## 📝 Лицензия

MIT

---

**Учите языки с удовольствием! 🌍📚**
