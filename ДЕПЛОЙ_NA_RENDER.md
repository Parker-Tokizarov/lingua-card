# 🚀 ДЕПЛОЙ НА RENDER.COM - ПОШАГОВАЯ ИНСТРУКЦИЯ
## Бесплатная альтернатива Railway для РФ

---

## 📋 ЧТО БУДЕМ ДЕЛАТЬ

1. Создать аккаунт на Render
2. Задеплоить бэкенд
3. Подключить базу данных (PostgreSQL)
4. Настроить переменные окружения
5. Обновить Vercel с новым URL бэкенда

---

## ⏱️ ВРЕМЯ: 10-15 минут

---

## ШАГ 1: РЕГИСТРАЦИЯ НА RENDER (2 минуты)

### 1.1 Откройте Render

1. Перейдите на: **https://render.com**
2. Нажмите **Get Started for Free** (или **Sign Up**)

### 1.2 Зарегистрируйтесь

1. Нажмите **Continue with GitHub** (рекомендуется)
2. Или **Continue with Email**
3. Разрешите доступ к GitHub

### 1.3 Завершите регистрацию

1. Примите условия использования
2. Пропустите опрос (можно нажать Skip)

**✅ Вы в Dashboard Render!**

---

## ШАГ 2: СОЗДАНИЕ БАЗЫ ДАННЫХ POSTGRESQL (5 минут)

### 2.1 Создайте новую базу данных

1. В Dashboard нажмите **New +**
2. Выберите **PostgreSQL**

### 2.2 Настройте базу данных

Заполните поля:

| Поле | Значение |
|------|----------|
| **Name** | `lingua-card-db` |
| **Region** | `Frankfurt, Germany` (ближе к РФ) |
| **Database Type** | `PostgreSQL` |
| **Starter Plan** | ✅ **Free** ($0/month) |

3. Нажмите **Create Database**

### 2.3 Дождитесь создания

- Создание займёт 2-3 минуты
- Вы увидите статус: _Available_

### 2.4 Скопируйте Connection String

1. Кликните на базу данных `lingua-card-db`
2. Перейдите на вкладку **Connection Info**
3. Найдите **Internal Database URL**
4. Нажмите **Copy** рядом с ним

**Формат будет таким:**
```
postgresql://username:password@hostname:5432/lingua-card-db
```

> ⚠️ **ВАЖНО:** Сохраните этот URL в надёжное место!

---

## ШАГ 3: СОЗДАНИЕ ТАБЛИЦ В БАЗЕ ДАННЫХ (3 минуты)

### 3.1 Откройте SQL Editor

1. В странице базы данных нажмите **Connect**
2. Или используйте **pgAdmin** / **DBeaver**

### 3.2 Выполните SQL скрипт

Откройте файл `SUPABASE_SETUP.md` в вашем проекте и скопируйте SQL скрипт.

**Или выполните этот скрипт:**

```sql
-- Пользователи
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    telegram_id BIGINT UNIQUE NOT NULL,
    username VARCHAR(255),
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    language_code VARCHAR(10) DEFAULT 'ru',
    target_language VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Наборы слов
CREATE TABLE IF NOT EXISTS decks (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(telegram_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    language VARCHAR(10) DEFAULT 'en',
    is_premade BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Слова
CREATE TABLE IF NOT EXISTS words (
    id BIGSERIAL PRIMARY KEY,
    deck_id BIGINT REFERENCES decks(id) ON DELETE CASCADE,
    word VARCHAR(255) NOT NULL,
    translation VARCHAR(255) NOT NULL,
    transcription VARCHAR(255),
    part_of_speech VARCHAR(50),
    audio_url TEXT,
    examples JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Повторения (SRS)
CREATE TABLE IF NOT EXISTS repetitions (
    id BIGSERIAL PRIMARY KEY,
    word_id BIGINT REFERENCES words(id) ON DELETE CASCADE,
    user_id BIGINT REFERENCES users(telegram_id) ON DELETE CASCADE,
    interval INTEGER DEFAULT 0,
    ease_factor NUMERIC DEFAULT 2.5,
    next_review TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_review TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Игры
CREATE TABLE IF NOT EXISTS game_sessions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(telegram_id) ON DELETE CASCADE,
    game_type VARCHAR(50) NOT NULL,
    score INTEGER DEFAULT 0,
    correct_answers INTEGER DEFAULT 0,
    total_questions INTEGER DEFAULT 0,
    completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Челленджи
CREATE TABLE IF NOT EXISTS challenges (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    creator_id BIGINT REFERENCES users(telegram_id) ON DELETE SET NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Участники челленджей
CREATE TABLE IF NOT EXISTS challenge_participants (
    id BIGSERIAL PRIMARY KEY,
    challenge_id BIGINT REFERENCES challenges(id) ON DELETE CASCADE,
    user_id BIGINT REFERENCES users(telegram_id) ON DELETE CASCADE,
    score INTEGER DEFAULT 0,
    words_learned INTEGER DEFAULT 0,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(challenge_id, user_id)
);

-- Индексы для производительности
CREATE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id);
CREATE INDEX IF NOT EXISTS idx_decks_user_id ON decks(user_id);
CREATE INDEX IF NOT EXISTS idx_words_deck_id ON words(deck_id);
CREATE INDEX IF NOT EXISTS idx_repetitions_user_id ON repetitions(user_id);
CREATE INDEX IF NOT EXISTS idx_repetitions_next_review ON repetitions(next_review);
CREATE INDEX IF NOT EXISTS idx_game_sessions_user_id ON game_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_challenge_participants_challenge_id ON challenge_participants(challenge_id);
```

### 2.3 Выполните скрипт

1. Вставьте скрипт в SQL Editor
2. Нажмите **Run**
3. Проверьте, что все таблицы созданы

**✅ База данных готова!**

---

## ШАГ 4: ДЕПЛОЙ БЭКЕНДА НА RENDER (5 минут)

### 4.1 Создайте Web Service

1. В Dashboard нажмите **New +**
2. Выберите **Web Service**

### 4.2 Подключите репозиторий

1. Нажмите **Connect a repository**
2. Выберите ваш репозиторий `lingua-card`
3. Нажмите **Connect**

### 4.3 Настройте сервис

Заполните поля:

| Поле | Значение |
|------|----------|
| **Name** | `lingua-card-backend` |
| **Region** | `Frankfurt, Germany` |
| **Branch** | `main` |
| **Root Path** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | **Free** |

### 4.4 Добавьте переменные окружения

Нажмите **Advanced** → **Add Environment Variable**

Добавьте переменные:

```
Name: TELEGRAM_BOT_TOKEN
Value: 1234567890:AABBccDDeeFFggHHiiJJkkLLmmNNooPP
```
> ⚠️ Замените на ваш токен из @BotFather!

```
Name: DATABASE_URL
Value: postgresql://username:password@hostname:5432/lingua-card-db
```
> ⚠️ Замените на URL из шага 2.4!

```
Name: FRONTEND_URL
Value: https://lingua-card-xxx.vercel.app
```
> ⚠️ Замените на ваш URL из Vercel!

```
Name: NODE_ENV
Value: production
```

```
Name: PORT
Value: 10000
```
> ⚠️ Render использует порт 10000 для бесплатного тарифа!

```
Name: JWT_SECRET
Value: your-secret-key-change-in-production-abc123
```

### 4.5 Создайте сервис

1. Нажмите **Create Web Service**
2. Дождитесь деплоя (3-5 минут)
3. Вы увидите статус: **Live**

### 4.6 Скопируйте URL сервиса

1. В верхней части страницы найдите URL
2. Формат: `https://lingua-card-backend-xxx.onrender.com`
3. **Скопируйте URL**

**✅ Бэкенд задеплоен!**

---

## ШАГ 5: ПРОВЕРКА РАБОТЫ БЭКЕНДА (1 минута)

### 5.1 Откройте health endpoint

В браузере откройте:
```
https://lingua-card-backend-xxx.onrender.com/api/health
```

### 5.2 Проверьте ответ

Должно вернуться:
```json
{
  "status": "ok",
  "timestamp": "2026-02-25T..."
}
```

**✅ Бэкенд работает!**

---

## ШАГ 6: ОБНОВЛЕНИЕ VERCEL (2 минуты)

### 6.1 Откройте Vercel Dashboard

1. Перейдите: https://vercel.com/dashboard
2. Кликните на проект `lingua-card`

### 6.2 Обновите переменную окружения

1. **Settings** → **Environment Variables**
2. Найдите `VITE_API_URL` → **Edit**
3. Измените значение на URL бэкенда из Render:
   ```
   https://lingua-card-backend-xxx.onrender.com/api
   ```
   > ⚠️ Добавьте `/api` в конец URL!

4. Нажмите **Save**

### 6.3 Перезадеплойте фронтенд

1. Перейдите на вкладку **Deployments**
2. Три точки → **Redeploy**
3. Подтвердите **Redeploy**
4. Дождитесь (1-2 минуты)

**✅ Vercel обновлён!**

---

## ШАГ 7: НАСТРОЙКА TELEGRAM БОТА (2 минуты)

### 7.1 Обновите Menu Button

1. Откройте Telegram
2. **@BotFather** → `/mybots`
3. Выберите бота
4. **Bot Settings** → **Menu Button**
5. **Configure Menu Button**
6. Отправьте URL приложения из Vercel:
   ```
   https://lingua-card-xxx.vercel.app
   ```

---

## ✅ ФИНАЛЬНАЯ ПРОВЕРКА

### Чек-лист

- [ ] База данных создана на Render
- [ ] Таблицы созданы (SQL скрипт выполнен)
- [ ] Бэкенд задеплоен на Render
- [ ] Health endpoint возвращает `{"status":"ok"}`
- [ ] VITE_API_URL обновлён во Vercel
- [ ] Фронтенд перездеплоен
- [ ] Menu Button настроен

### Тестирование

1. Откройте Telegram
2. Найдите бота `@LinguaCardTestBot`
3. Нажмите **Menu Button**
4. Приложение должно открыться!
5. Попробуйте создать набор слов

---

## 🆘 РЕШЕНИЕ ПРОБЛЕМ

### ❌ Бэкенд не запускается

**Проверьте логи:**
1. Render Dashboard → ваш сервис → **Logs**
2. Ищите ошибки подключения к БД

**Частые ошибки:**
1. Неправильный `DATABASE_URL` — проверьте Connection String
2. Неправильный порт — используйте `PORT=10000`
3. Таблицы не созданы — выполните SQL скрипт

---

### ❌ Ошибка: "Connection refused"

**Причина:** База данных ещё не готова

**Решение:**
1. Подождите 2-3 минуты после создания БД
2. Проверьте статус базы: должен быть **Available**
3. Проверьте `DATABASE_URL`

---

### ❌ Белый экран во фронтенде

**Причина:** Неправильный API URL

**Решение:**
1. Vercel → проект → **Settings** → **Environment Variables**
2. Проверьте `VITE_API_URL`:
   ```
   https://lingua-card-backend-xxx.onrender.com/api
   ```
3. Сделайте **Redeploy**

---

### ❌ Бэкенд долго отвечает (холодный старт)

**Это нормально для бесплатного тарифа!**

Render "засыпает" сервисы после 15 минут бездействия.

**Решение:**
1. Первый запрос может занимать 30-50 секунд
2. Последующие — быстрые
3. Для отключения "сна" нужен платный тариф ($7/мес)

---

## 📊 МОНИТОРИНГ

### Render Dashboard
- **Logs:** render.com → сервис → Logs
- **Metrics:** render.com → сервис → Metrics
- **Database:** render.com → Database → Connect

### Vercel Dashboard
- **Deployments:** vercel.com/dashboard
- **Analytics:** Vercel → проект → Analytics

---

## 💡 ВАЖНЫЕ ЗАМЕТКИ

### Ограничения бесплатного тарифа Render:

| Параметр | Значение |
|----------|----------|
| **RAM** | 512 MB |
| **CPU** | 0.25 vCPU |
| **Bandwidth** | 100 GB/мес |
| **Build minutes** | 750 часов/мес |
| **Сон** | После 15 мин бездействия |

### Для вашего приложения этого достаточно!

- LinguaCard не требует много ресурсов
- 512 MB RAM хватит для Node.js + Express
- 100 GB bandwidth — более чем достаточно

---

## 🎉 ГОТОВО!

**Ваше приложение LinguaCard теперь на бесплатном Render!**

**📱 Фронтенд (Vercel):** `https://lingua-card-xxx.vercel.app`  
**🔧 Бэкенд (Render):** `https://lingua-card-backend-xxx.onrender.com`  
**💾 База данных:** PostgreSQL на Render  
**🤖 Бот:** `@LinguaCardTestBot`

**Успехов!** 🚀

---

## 📚 ДОПОЛНИТЕЛЬНЫЕ РЕСУРСЫ

- **Render Docs:** https://render.com/docs
- **PostgreSQL на Render:** https://render.com/docs/databases
- **Web Services:** https://render.com/docs/web-services

---

*Версия: 1.0 | 2026*
