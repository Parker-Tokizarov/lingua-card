# 🎯 ЗАГРУЗКА LINGUACARD В TELEGRAM MINI APP
## Полное руководство с картинками (текстовое описание)

---

## 📋 ЧТО У НАС ЕСТЬ

✅ Фронтенд исправлен (стили работают)  
✅ Бэкенд готов  
✅ Конфигурационные файлы созданы  
✅ Инструкции подготовлены

---

## 🚀 ПОШАГОВЫЙ ДЕПЛОЙ

### ЭТАП 1: GITHUB (5 минут)

#### Шаг 1.1: Создайте репозиторий

1. Откройте: **https://github.com/new**
2. Введите:
   - **Repository name:** `lingua-card`
   - **Description:** `Telegram Mini App для изучения слов`
3. **Visibility:** Public ✅
4. **НЕ ставьте** галочки на "Initialize with..."
5. Нажмите **Create repository**

#### Шаг 1.2: Загрузите код

Откройте **PowerShell** в папке проекта:

```powershell
cd C:\Users\Andre\Desktop\VS\lingua-card

# Выполните команды по порядку:
git init
git add .
git commit -m "Initial commit: LinguaCard App"
git branch -M main

# ЗАМЕНИТЕ YOUR_USERNAME НА ВАШ ЛОГИН GITHUB
git remote add origin https://github.com/YOUR_USERNAME/lingua-card.git

git push -u origin main
```

**Или запустите готовый скрипт:**
```powershell
.\deploy-github.bat
```

Следуйте инструкциям в окне терминала.

---

### ЭТАП 2: VERCEL FRONTEND (5 минут)

#### Шаг 2.1: Войдите в Vercel

1. Откройте: **https://vercel.com/new**
2. Нажмите **Continue with GitHub**
3. Авторизуйтесь через GitHub

#### Шаг 2.2: Импортируйте проект

1. Нажмите **Import Project**
2. Найдите репозиторий `lingua-card`
3. Нажмите **Import**

#### Шаг 2.3: Настройте проект

**Настройки:**

| Поле | Значение |
|------|----------|
| **Root Directory** | `frontend` (нажмите Edit) |
| **Framework Preset** | `Vite` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

#### Шаг 2.4: Добавьте переменные окружения

1. Раскройте **Environment Variables**
2. Нажмите **Add New**
3. Добавьте:

```
Name: VITE_API_URL
Value: https://your-backend.railway.app/api
```

> ⚠️ **Пока оставьте пустым** или укажите временное значение. После деплоя бэкенда обновите!

#### Шаг 2.5: Задеплойте

1. Нажмите **Deploy**
2. Дождитесь завершения (1-2 минуты)
3. Скопируйте URL приложения (например: `https://lingua-card-abc123.vercel.app`)

**✅ Фронтенд готов!**

---

### ЭТАП 3: RAILWAY BACKEND (7 минут)

#### Шаг 3.1: Войдите в Railway

1. Откройте: **https://railway.app**
2. Нажмите **Login** → **GitHub**
3. Авторизуйтесь

#### Шаг 3.2: Создайте проект

1. Нажмите **New Project**
2. Выберите **Deploy from GitHub repo**
3. Найдите репозиторий `lingua-card`
4. Нажмите на него

#### Шаг 3.3: Настройте сервис

**Configure:**

| Поле | Значение |
|------|----------|
| **Select Branch** | `main` |
| **Select Directory** | `backend` |
| **Start Command** | `npm start` |

1. Нажмите **Deploy Now**
2. Дождитесь деплоя (2-3 минуты)

#### Шаг 3.4: Добавьте переменные окружения

1. В проекте нажмите **Variables**
2. Добавьте переменные (нажмите **New Variable**):

```
TELEGRAM_BOT_TOKEN=1234567890:AABBccDDeeFFggHHiiJJkkLLmmNNooPP
```
> Получите у @BotFather

```
DATABASE_URL=postgresql://postgres.xxxxx:Password123@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
```
> Из Supabase Dashboard

```
FRONTEND_URL=https://lingua-card-abc123.vercel.app
```
> URL из Vercel

```
NODE_ENV=production
PORT=3000
```

#### Шаг 3.5: Инициализируйте базу данных

**Способ 1: Через Railway UI**

1. Откройте **Deployments**
2. Выберите последний деплой
3. Нажмите **Logs**
4. В консоли выполните (если есть доступ):
   ```
   npm run db:init
   ```

**Способ 2: Через Railway CLI**

```powershell
# Установите CLI
npm install -g @railway/cli

# Войдите
railway login

# Выполните миграцию
railway run npm run db:init
```

**✅ Бэкенд готов!**

---

### ЭТАП 4: ОБНОВЛЕНИЕ ПЕРЕМЕННЫХ (2 минуты)

#### Шаг 4.1: Обновите VITE_API_URL

1. Вернитесь в **Vercel Dashboard**
2. Выберите проект `lingua-card`
3. **Settings** → **Environment Variables**
4. Измените `VITE_API_URL` на URL бэкенда из Railway
   ```
   https://your-backend-production.up.railway.app/api
   ```
5. Нажмите **Save**

#### Шаг 4.2: Перезадеплойте фронтенд

1. **Deployments** → выберите последний деплой
2. Нажмите **Redeploy**
3. Дождитесь завершения

**✅ Всё готово!**

---

### ЭТАП 5: TELEGRAM BOT (3 минуты)

#### Шаг 5.1: Создайте бота

1. Откройте **@BotFather** в Telegram
2. Отправьте `/newbot`
3. Введите имя: `LinguaCard Test Bot`
4. Введите username: `LinguaCardTestBot` (должен оканчиваться на `bot`)
5. Скопируйте токен

#### Шаг 5.2: Добавьте токен в Railway

1. Вернитесь в **Railway Dashboard**
2. **Variables** → найдите `TELEGRAM_BOT_TOKEN`
3. Вставьте токен
4. Сохраните

#### Шаг 5.3: Настройте Menu Button

1. В @BotFather отправьте `/mybots`
2. Выберите вашего бота
3. **Bot Settings** → **Menu Button**
4. **Configure Menu Button**
5. Отправьте URL: `https://lingua-card-abc123.vercel.app`
6. Введите название: `Открыть приложение`

**✅ Бот готов!**

---

## ✅ ФИНАЛЬНАЯ ПРОВЕРКА

### Чек-лист

- [ ] Код на GitHub
- [ ] Фронтенд на Vercel
- [ ] Бэкенд на Railway
- [ ] База данных в Supabase
- [ ] Переменные окружения настроены
- [ ] Бот создан и настроен

### Тестирование

1. Откройте бота в Telegram
2. Нажмите **Menu Button** (или отправьте `/start`)
3. Должно открыться приложение
4. Попробуйте:
   - Создать набор слов
   - Добавить слово
   - Пройти тест

---

## 🆘 РЕШЕНИЕ ПРОБЛЕМ

### ❌ Белый экран

**Причина:** Неправильный API URL

**Решение:**
1. Проверьте `VITE_API_URL` во Vercel
2. Должен быть: `https://your-backend.railway.app/api`
3. Сделайте Redeploy

### ❌ Ошибка подключения к API

**Причина:** Бэкенд не доступен

**Решение:**
1. Откройте: `https://your-backend.railway.app/api/health`
2. Должно вернуться: `{"status":"ok"}`
3. Если ошибка — проверьте логи в Railway

### ❌ Ошибка базы данных

**Причина:** Таблицы не созданы

**Решение:**
1. Откройте Supabase Dashboard
2. **SQL Editor**
3. Выполните скрипт из `SUPABASE_SETUP.md`

### ❌ Бот не отвечает

**Причина:** Неправильный токен

**Решение:**
1. Проверьте `TELEGRAM_BOT_TOKEN` в Railway
2. Убедитесь, что бот не запущен локально
3. Проверьте логи бэкенда

---

## 📊 МОНИТОРИНГ

### Vercel
- **Dashboard:** https://vercel.com/dashboard
- **Analytics:** Vercel → Project → Analytics

### Railway
- **Dashboard:** https://railway.app/dashboard
- **Logs:** Project → Deployments → Logs
- **Metrics:** Project → Metrics

### Supabase
- **Dashboard:** https://app.supabase.com
- **Table Editor:** Supabase → Table Editor
- **Usage:** Settings → Database

---

## 🎉 ПОЗДРАВЛЯЮ!

Ваше приложение **LinguaCard** теперь доступно в Telegram Mini App!

**URL приложения:** `https://lingua-card-xxx.vercel.app`  
**URL бэкенда:** `https://your-backend-production.up.railway.app`  
**Бот:** `@LinguaCardTestBot`

**Успехов в развитии проекта!** 🚀

---

## 📚 ДОПОЛНИТЕЛЬНЫЕ РЕСУРСЫ

- [`ДЕПЛОЙ.md`](./ДЕПЛОЙ.md) — подробная инструкция
- [`БЫСТРЫЙ_ДЕПЛОЙ.md`](./БЫСТРЫЙ_ДЕПЛОЙ.md) — шпаргалка
- [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) — настройка БД
- [`README.md`](./README.md) — документация проекта

---

*Версия: 1.0 | 2026*
