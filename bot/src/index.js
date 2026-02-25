import TelegramBot from 'node-telegram-bot-api';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const bot = new TelegramBot(TOKEN, { polling: true });

// PostgreSQL пул
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/lingua-card',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const WEB_APP_URL = process.env.FRONTEND_URL || 'https://your-app.vercel.app';

// Главное меню
const mainKeyboard = {
  reply_markup: {
    inline_keyboard: [
      [{ text: '🎯 Начать занятие', callback_data: 'start_study' }],
      [{ text: '📚 Мои наборы', callback_data: 'decks' }, { text: '🎮 Игры', callback_data: 'games' }],
      [{ text: '🏆 Челленджи', callback_data: 'challenges' }, { text: '📊 Статистика', callback_data: 'stats' }],
      [{ text: '🌐 Открыть приложение', web_app: { url: WEB_APP_URL } }]
    ]
  }
};

// Обработка команды /start
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const user = msg.from;

  try {
    await pool.query(
      `INSERT INTO users (telegram_id, username, first_name, last_name)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT(telegram_id) DO UPDATE SET
         username = EXCLUDED.username,
         first_name = EXCLUDED.first_name,
         last_name = EXCLUDED.last_name,
         updated_at = CURRENT_TIMESTAMP`,
      [user.id, user.username, user.first_name, user.last_name]
    );

    const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [user.id]);
    const userId = userResult.rows[0]?.id;
    
    if (userId) {
      await pool.query(
        `INSERT INTO user_settings (user_id, daily_reminder_time, daily_goal)
         VALUES ($1, '20:00', 10)
         ON CONFLICT(user_id) DO NOTHING`,
        [userId]
      );
    }
  } catch (error) {
    console.error('Error saving user:', error);
  }

  const welcomeMessage = `👋 Привет, ${user.first_name}!

Добро пожаловать в *LinguaCard* — твой персональный помощник для изучения иностранных слов!

🎯 *Что я умею:*
• Помогать учить слова с интервальными повторениями
• Генерировать примеры и переводы с помощью AI
• Проводить игры для закрепления знаний
• Организовывать челленджи с друзьями

📱 *Начни прямо сейчас:*
Нажми на кнопку ниже, чтобы открыть приложение!`;

  bot.sendMessage(chatId, welcomeMessage, {
    parse_mode: 'Markdown',
    ...mainKeyboard
  });
});

// Обработка команды /help
bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;

  const helpMessage = `📖 *Помощь по LinguaCard*

*Команды:*
/start - Запустить бота
/help - Показать эту справку
/add - Добавить слово (перешли сообщение)
/stats - Показать статистику
/remind - Настроить напоминания

*Как добавить слово:*
1. Перешли мне сообщение с иностранным словом
2. Я автоматически добавлю его в твой словарь
3. Слово появится в очередях на повторение

*Как учить слова:*
Открой мини-приложение и нажми "Начать занятие"!

💡 *Совет:* Занимайся каждый день по 10-15 минут для лучшего результата!`;

  bot.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });
});

// Обработка команды /stats
bot.onText(/\/stats/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;

  try {
    const userResult = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [userId]);
    const user = userResult.rows[0];
    
    if (!user) {
      bot.sendMessage(chatId, '❌ Пользователь не найден. Нажмите /start');
      return;
    }

    const statsResult = await pool.query(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN repetitions_count >= 5 THEN 1 ELSE 0 END) as learned,
        SUM(CASE WHEN next_review_date <= NOW() THEN 1 ELSE 0 END) as due
       FROM repetitions
       WHERE user_id = $1`,
      [user.id]
    );

    const streakResult = await pool.query(
      `SELECT COUNT(DISTINCT DATE(created_at)) as streak
       FROM activity_log
       WHERE user_id = $1`,
      [user.id]
    );

    const stats = statsResult.rows[0];
    const streak = streakResult.rows[0];

    const statsMessage = `📊 *Ваша статистика*

📚 Всего слов: *${stats?.total || 0}*
✅ Выучено: *${stats?.learned || 0}*
🎯 К повторению: *${stats?.due || 0}*
🔥 Дней подряд: *${streak?.streak || 0}*

Так держать! 🎉`;

    bot.sendMessage(chatId, statsMessage, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Error getting stats:', error);
    bot.sendMessage(chatId, '❌ Ошибка при получении статистики');
  }
});

// Обработка пересланных сообщений
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;

  if (msg.text?.startsWith('/')) return;

  if (msg.forward_from || msg.forward_from_chat) {
    await handleForwardedMessage(msg);
    return;
  }

  if (msg.text) {
    await handleTextMessage(msg);
  }
});

async function handleForwardedMessage(msg) {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const forwardedText = msg.text || msg.caption;

  if (!forwardedText) return;

  try {
    const words = forwardedText.match(/\b[a-zA-Zа-яА-ЯёЁ]{4,}\b/gi) || [];
    const uniqueWords = [...new Set(words)].slice(0, 5);

    if (uniqueWords.length === 0) {
      bot.sendMessage(chatId, '❌ Не нашёл слов для добавления');
      return;
    }

    const userResult = await pool.query(
      'SELECT id, target_language, native_language FROM users WHERE telegram_id = $1',
      [userId]
    );
    const user = userResult.rows[0];
    
    if (!user) {
      bot.sendMessage(chatId, '❌ Сначала нажмите /start');
      return;
    }

    let deckResult = await pool.query(
      'SELECT * FROM decks WHERE user_id = $1 AND name = $2',
      [user.id, 'Из чата']
    );
    
    if (!deckResult.rows[0]) {
      deckResult = await pool.query(
        `INSERT INTO decks (name, description, language, user_id)
         VALUES ('Из чата', 'Слова из пересланных сообщений', $1, $2)
         RETURNING *`,
        [user.target_language, user.id]
      );
    }
    const deck = deckResult.rows[0];

    let added = 0;
    for (const word of uniqueWords) {
      const exists = await pool.query(
        'SELECT id FROM words WHERE deck_id = $1 AND LOWER(word) = LOWER($2)',
        [deck.id, word]
      );
      
      if (!exists.rows[0]) {
        await pool.query(
          `INSERT INTO words (deck_id, word, translation, transcription, examples)
           VALUES ($1, $2, $3, '', '[]'::jsonb)`,
          [deck.id, word, `[Перевод: ${word}]`]
        );
        
        const wordResult = await pool.query('SELECT lastval() as id');
        const wordId = wordResult.rows[0].id;
        
        await pool.query(
          `INSERT INTO repetitions (user_id, word_id, next_review_date)
           VALUES ($1, $2, NOW())
           ON CONFLICT(user_id, word_id) DO NOTHING`,
          [user.id, wordId]
        );
        
        added++;
      }
    }

    bot.sendMessage(chatId, `✅ Добавлено слов: *${added}* из *${uniqueWords.length}*`, {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [
          [{ text: '🎯 Учить сейчас', web_app: { url: WEB_APP_URL } }]
        ]
      }
    });

    const userResult2 = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [userId]);
    const dbUser = userResult2.rows[0];
    
    if (dbUser) {
      await pool.query(
        `INSERT INTO activity_log (user_id, action, details)
         VALUES ($1, 'word_added', $2)`,
        [dbUser.id, JSON.stringify({ source: 'telegram_bot', count: added })]
      );
    }

  } catch (error) {
    console.error('Error handling forwarded message:', error);
  }
}

async function handleTextMessage(msg) {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const text = msg.text;

  const foreignWord = text.match(/\b[a-zA-Z]{4,}\b/);
  
  if (foreignWord) {
    try {
      const userResult = await pool.query(
        'SELECT id, target_language FROM users WHERE telegram_id = $1',
        [userId]
      );
      const user = userResult.rows[0];
      
      if (!user) return;

      const exists = await pool.query(
        `SELECT id FROM words w
         JOIN decks d ON w.deck_id = d.id
         WHERE d.user_id = $1 AND LOWER(w.word) = LOWER($2)`,
        [user.id, foreignWord[0]]
      );

      if (!exists.rows[0]) {
        bot.sendMessage(chatId, 
          `🤔 Вижу иностранное слово "*${foreignWord[0]}*".\n\nХотите добавить его в словарь?`,
          {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [
                [{ text: '✅ Добавить', callback_data: `add_word_${foreignWord[0]}` }],
                [{ text: '❌ Нет', callback_data: 'cancel' }]
              ]
            }
          }
        );
      }
    } catch (error) {
      console.error('Error handling text message:', error);
    }
  }
}

// Обработка callback query
bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const userId = query.from.id;
  const data = query.data;

  if (data === 'start_study') {
    bot.sendMessage(chatId, '🎯 Открываю режим обучения...', {
      reply_markup: {
        inline_keyboard: [
          [{ text: '📱 Начать занятие', web_app: { url: `${WEB_APP_URL}/study` } }]
        ]
      }
    });
  } else if (data === 'decks') {
    bot.sendMessage(chatId, '📚 Открываю наборы слов...', {
      reply_markup: {
        inline_keyboard: [
          [{ text: '📱 Открыть наборы', web_app: { url: `${WEB_APP_URL}/decks` } }]
        ]
      }
    });
  } else if (data === 'games') {
    bot.sendMessage(chatId, '🎮 Открываю игры...', {
      reply_markup: {
        inline_keyboard: [
          [{ text: '📱 Играть', web_app: { url: `${WEB_APP_URL}/games` } }]
        ]
      }
    });
  } else if (data === 'challenges') {
    bot.sendMessage(chatId, '🏆 Открываю челленджи...', {
      reply_markup: {
        inline_keyboard: [
          [{ text: '📱 Челленджи', web_app: { url: `${WEB_APP_URL}/challenge` } }]
        ]
      }
    });
  } else if (data === 'stats') {
    bot.sendMessage(chatId, '📊 Открываю статистику...', {
      reply_markup: {
        inline_keyboard: [
          [{ text: '📱 Статистика', web_app: { url: `${WEB_APP_URL}/profile` } }]
        ]
      }
    });
  } else if (data.startsWith('add_word_')) {
    const word = data.replace('add_word_', '');
    
    try {
      const userResult = await pool.query(
        'SELECT id, target_language FROM users WHERE telegram_id = $1',
        [userId]
      );
      const user = userResult.rows[0];
      
      if (!user) return;

      let deckResult = await pool.query(
        'SELECT * FROM decks WHERE user_id = $1 AND name = $2',
        [user.id, 'Быстрые слова']
      );
      
      if (!deckResult.rows[0]) {
        deckResult = await pool.query(
          `INSERT INTO decks (name, description, language, user_id)
           VALUES ('Быстрые слова', 'Быстро добавленные слова', $1, $2)
           RETURNING *`,
          [user.target_language, user.id]
        );
      }
      const deck = deckResult.rows[0];

      await pool.query(
        `INSERT INTO words (deck_id, word, translation, transcription, examples)
         VALUES ($1, $2, $3, '', '[]'::jsonb)`,
        [deck.id, word, `[Перевод: ${word}]`]
      );

      const wordResult = await pool.query('SELECT lastval() as id');
      const wordId = wordResult.rows[0].id;

      await pool.query(
        `INSERT INTO repetitions (user_id, word_id, next_review_date)
         VALUES ($1, $2, NOW())
         ON CONFLICT(user_id, word_id) DO NOTHING`,
        [user.id, wordId]
      );

      bot.answerCallbackQuery(query.id, { text: '✅ Слово добавлено!' });
      bot.editMessageText(`✅ Слово "*${word}*" добавлено в словарь!`, {
        chat_id: chatId,
        message_id: query.message.message_id,
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: [
            [{ text: '🎯 Учить сейчас', web_app: { url: WEB_APP_URL } }]
          ]
        }
      });

    } catch (error) {
      console.error('Error adding word:', error);
      bot.answerCallbackQuery(query.id, { text: '❌ Ошибка при добавлении' });
    }
  } else if (data === 'cancel') {
    bot.deleteMessage(chatId, query.message.message_id);
  }

  bot.answerCallbackQuery(query.id);
});

// Ежедневные напоминания
async function sendDailyReminders() {
  try {
    const now = new Date();
    const currentTime = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

    const usersResult = await pool.query(
      `SELECT u.*, us.daily_reminder_time, us.notifications_enabled
       FROM users u
       JOIN user_settings us ON u.id = us.user_id
       WHERE us.notifications_enabled = TRUE`
    );

    const dueResult = await pool.query(
      `SELECT user_id, COUNT(*) as count
       FROM repetitions
       WHERE next_review_date <= NOW()
       GROUP BY user_id`
    );

    for (const user of usersResult.rows) {
      if (user.daily_reminder_time === currentTime) {
        const userDue = dueResult.rows.find(d => parseInt(d.user_id) === user.id);
        
        if (userDue && userDue.count > 0) {
          bot.sendMessage(
            user.telegram_id,
            `🎯 Время учить слова!\n\nУ вас *${userDue.count}* слов* на сегодня.\n\nОткройте приложение, чтобы начать занятие!`,
            {
              parse_mode: 'Markdown',
              reply_markup: {
                inline_keyboard: [
                  [{ text: '🎯 Начать занятие', web_app: { url: WEB_APP_URL } }]
                ]
              }
            }
          );
        }
      }
    }
  } catch (error) {
    console.error('Error sending reminders:', error);
  }
}

setInterval(sendDailyReminders, 60000);

console.log('🤖 LinguaCard Bot started...');
