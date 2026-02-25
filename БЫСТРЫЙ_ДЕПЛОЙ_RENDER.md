# ⚡ БЫСТРЫЙ ДЕПЛОЙ НА RENDER - ШПАРГАЛКА

## Для VS Code

---

## 1️⃣ БАЗА ДАННЫХ (5 минут)

1. **https://render.com** → Sign Up (через GitHub)
2. **New +** → **PostgreSQL**
3. Настройки:
   - **Name:** `lingua-card-db`
   - **Region:** `Frankfurt, Germany`
   - **Plan:** Free
4. **Create Database** (ждать 2-3 мин)
5. **Connection Info** → скопировать **Internal Database URL**

---

## 2️⃣ СОЗДАНИЕ ТАБЛИЦ (3 минуты)

1. Открыть `SUPABASE_SETUP.md` в VS Code
2. Скопировать SQL скрипт
3. В Render: база данных → **Connect**
4. Вставить скрипт → **Run**

**Или используйте файл:** `scripts/create_tables.sql` в проекте

---

## 3️⃣ БЭКЕНД (5 минут)

1. Render Dashboard → **New +** → **Web Service**
2. **Connect a repository** → выбрать `lingua-card`
3. Настройки:

| Поле | Значение |
|------|----------|
| **Name** | `lingua-card-backend` |
| **Region** | `Frankfurt, Germany` |
| **Root Path** | `backend` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | Free |

4. **Environment Variables:**

```
TELEGRAM_BOT_TOKEN=ваш_токен
DATABASE_URL=postgresql://... (из шага 1)
FRONTEND_URL=https://lingua-card-xxx.vercel.app
NODE_ENV=production
PORT=10000
JWT_SECRET=your-secret-key-change-in-production
```

5. **Create Web Service**
6. Ждать 3-5 минут
7. Скопировать URL: `https://lingua-card-backend-xxx.onrender.com`

---

## 4️⃣ ПРОВЕРКА (1 минута)

Открыть в браузере:
```
https://lingua-card-backend-xxx.onrender.com/api/health
```

Должно быть: `{"status":"ok"}`

---

## 5️⃣ ОБНОВЛЕНИЕ VERCEL (2 минуты)

1. **https://vercel.com/dashboard**
2. Проект `lingua-card` → **Settings** → **Environment Variables**
3. Изменить `VITE_API_URL`:
   ```
   https://lingua-card-backend-xxx.onrender.com/api
   ```
4. **Save**
5. **Deployments** → **Redeploy**

---

## 6️⃣ TELEGRAM BOT (2 минуты)

1. Telegram → **@BotFather**
2. `/mybots` → выбрать бота
3. **Bot Settings** → **Menu Button**
4. Отправить URL: `https://lingua-card-xxx.vercel.app`

---

## ✅ ГОТОВО!

**Фронтенд:** `https://lingua-card-xxx.vercel.app`  
**Бэкенд:** `https://lingua-card-backend-xxx.onrender.com`  
**Бот:** `@LinguaCardTestBot`

---

## 🆘 ЕСЛИ ЧТО-ТО НЕ ТАК

| Проблема | Решение |
|----------|---------|
| Бэкенд не запускается | Проверить логи в Render → Logs |
| Ошибка БД | Проверить DATABASE_URL |
| Белый экран | Проверить VITE_API_URL во Vercel |
| Холодный старт | Первый запрос 30-50 сек (нормально для Free) |

---

*Версия: 1.0 | 2026*
