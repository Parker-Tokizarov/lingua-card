# ⚡ БЫСТРЫЙ ДЕПЛОЙ НА NETLIFY (5 минут)

## Шаг 1: Загрузка на GitHub

```bash
cd C:\Users\Andre\Desktop\VS\lingua-card

git add .
git commit -m "Деплой на Netlify"
git push
```

---

## Шаг 2: Создание сайта на Netlify

1. **Перейдите на** https://app.netlify.com/signup
2. **Войдите через GitHub**
3. **Нажмите** "Add new site" → "Import an existing project"
4. **Выберите GitHub** и найдите `lingua-card`
5. **Настройки сборки:**

```
Base directory: frontend
Build command: npm run build
Publish directory: dist
Functions directory: netlify/functions
```

6. **Нажмите** "Deploy site"

---

## Шаг 3: Переменные окружения

**Site settings** → **Environment variables** → Добавьте:

| Ключ | Значение |
|------|----------|
| `DATABASE_URL` | PostgreSQL URL из Supabase |
| `TELEGRAM_BOT_TOKEN` | Токен от @BotFather |
| `JWT_SECRET` | Любая случайная строка (32+ символа) |
| `NODE_ENV` | `production` |

---

## Шаг 4: Настройка Supabase

Если ещё не настроили:

1. https://supabase.com → новый проект
2. Settings → Database → Connection string (копируйте)
3. SQL Editor → выполните SQL из `ДЕПЛОЙ_НА_NETLIFY.md` (Шаг 6)

---

## Шаг 5: Проверка

1. **Подождите 2-3 минуты** (статус: "Published")
2. **Откройте** `https://your-site.netlify.app/api/health`
3. **Должно вернуться:** `{"status":"ok"}`

---

## Шаг 6: Telegram

1. @BotFather → `/mybots` → ваш бот
2. Bot Settings → Menu Button → Configure
3. Отправьте URL: `https://your-site.netlify.app`

---

## 🎉 Готово!

Откройте бота в Telegram и нажмите кнопку меню!

---

## 📝 Обновление

```bash
git add .
git commit -m "Изменения"
git push
```

Netlify автоматически обновит сайт за 1-2 минуты.
