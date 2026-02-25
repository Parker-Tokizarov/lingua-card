# 🔄 ПЕРЕЕЗД С RAILWAY НА RENDER - ИНСТРУКЦИЯ

## Для тех, у кого уже есть GitHub и Vercel

---

## 📋 ЧТО У ВАС ЕСТЬ СЕЙЧАС

✅ Код на GitHub  
✅ Фронтенд на Vercel  
❌ Railway - платный  

---

## 📋 ЧТО НУЖНО СДЕЛАТЬ

1. Создать базу данных на Render
2. Задеплоить бэкенд на Render
3. Обновить VITE_API_URL во Vercel

**Время: 10-15 минут**

---

## 🚀 ПОШАГОВАЯ ИНСТРУКЦИЯ

### ШАГ 1: БАЗА ДАННЫХ (5 минут)

1. Откройте: **https://render.com**
2. **Sign Up** через GitHub
3. Dashboard → **New +** → **PostgreSQL**
4. Заполните:
   - **Name:** `lingua-card-db`
   - **Region:** `Frankfurt, Germany`
   - **Plan:** Free
5. **Create Database**
6. Ждите 2-3 минуты
7. Скопируйте **Internal Database URL**

---

### ШАГ 2: ТАБЛИЦЫ (3 минуты)

**Способ 1: Через файл в VS Code**

1. Откройте: `backend/scripts/create_tables.sql`
2. Скопируйте всё содержимое
3. В Render: база данных → **Connect**
4. Вставьте → **Run**

**Способ 2: Через файл проекта**

1. Откройте: `SUPABASE_SETUP.md`
2. Найдите SQL скрипт
3. Скопируйте и выполните в Render

---

### ШАГ 3: БЭКЕНД (5 минут)

1. Render Dashboard → **New +** → **Web Service**
2. **Connect a repository**
3. Выберите ваш репозиторий `lingua-card`
4. Заполните:

| Поле | Значение |
|------|----------|
| **Name** | `lingua-card-backend` |
| **Region** | `Frankfurt` |
| **Root Path** | `backend` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance** | Free |

5. **Environment Variables** (добавьте все):

```
TELEGRAM_BOT_TOKEN=ваш_токен_из_BotFather
DATABASE_URL=postgresql://... (из шага 1)
FRONTEND_URL=https://lingua-card-xxx.vercel.app
NODE_ENV=production
PORT=10000
JWT_SECRET=your-secret-key-change-in-production
```

6. **Create Web Service**
7. Ждите 3-5 минут
8. Скопируйте URL: `https://lingua-card-backend-xxx.onrender.com`

---

### ШАГ 4: ПРОВЕРКА (1 минута)

Откройте в браузере:
```
https://lingua-card-backend-xxx.onrender.com/api/health
```

Должно быть:
```json
{"status":"ok"}
```

---

### ШАГ 5: ОБНОВЛЕНИЕ VERCEL (2 минуты)

1. Откройте: **https://vercel.com/dashboard**
2. Кликните на проект `lingua-card`
3. **Settings** → **Environment Variables**
4. `VITE_API_URL` → **Edit**
5. Измените на:
   ```
   https://lingua-card-backend-xxx.onrender.com/api
   ```
6. **Save**
7. **Deployments** → **Redeploy**

---

### ШАГ 6: TELEGRAM (1 минута)

1. Telegram → **@BotFather**
2. `/mybots` → ваш бот
3. **Bot Settings** → **Menu Button**
4. Отправьте URL: `https://lingua-card-xxx.vercel.app`

---

## ✅ ГОТОВО!

**Проверьте:**

1. Откройте Telegram
2. Найдите бота `@LinguaCardTestBot`
3. Нажмите **Menu Button**
4. Приложение должно открыться!

---

## 📊 ВАШИ URL

| Сервис | URL |
|--------|-----|
| **GitHub** | `https://github.com/YOUR_USERNAME/lingua-card` |
| **Vercel** | `https://lingua-card-xxx.vercel.app` |
| **Render** | `https://lingua-card-backend-xxx.onrender.com` |
| **Бот** | `@LinguaCardTestBot` |

---

## 🆘 ЕСЛИ ЧТО-ТО НЕ РАБОТАЕТ

### Бэкенд не запускается

```
Render → сервис → Logs
```

Ищите ошибки:
- `DATABASE_URL` - проверьте Connection String
- `TELEGRAM_BOT_TOKEN` - проверьте токен
- `PORT` - должен быть 10000

### Белый экран

1. Vercel → проект → **Settings** → **Environment Variables**
2. Проверьте `VITE_API_URL`:
   ```
   https://lingua-card-backend-xxx.onrender.com/api
   ```
3. **Deployments** → **Redeploy**

### Холодный старт (долгая первая загрузка)

Это нормально для бесплатного тарифа!

- Первый запрос: 30-50 секунд
- Последующие: быстро

Render "засыпает" сервисы после 15 минут бездействия.

---

## 💡 ОТЛИЧИЯ RENDER ОТ RAILWAY

| Параметр | Railway | Render (Free) |
|----------|---------|---------------|
| **Порт** | 3000 | 10000 |
| **Сон** | Нет | 15 мин бездействия |
| **RAM** | 512 MB | 512 MB |
| **БД** | Отдельно | Встроена |

**Важно:** Укажите `PORT=10000` в переменных окружения!

---

## 🎉 ПОЗДРАВЛЯЮ!

**Ваше приложение теперь на бесплатном Render!**

Никакой оплаты, работает в РФ! 🚀

---

*Версия: 1.0 | 2026*
