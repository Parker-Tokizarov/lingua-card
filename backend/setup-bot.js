import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const WEB_APP_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

async function setupBot() {
  try {
    console.log('🔧 Настройка бота...\n');
    console.log('Bot Token:', BOT_TOKEN ? 'указан' : 'НЕ указан');
    console.log('Web App URL:', WEB_APP_URL);
    console.log();

    // 1. Проверка бота
    const botInfo = await axios.get(`https://api.telegram.org/bot${BOT_TOKEN}/getMe`);
    console.log('✅ Бот:', botInfo.data.result.first_name, '@' + botInfo.data.result.username);
    console.log();

    // 2. Установка Menu Button
    await axios.post(`https://api.telegram.org/bot${BOT_TOKEN}/setChatMenuButton`, {
      menu_button: {
        type: 'web_app',
        text: '🚀 Открыть приложение',
        web_app: {
          url: WEB_APP_URL
        }
      }
    });
    console.log('✅ Menu Button установлен');

    // 3. Установка команд бота
    await axios.post(`https://api.telegram.org/bot${BOT_TOKEN}/setMyCommands`, {
      commands: [
        { command: 'start', description: 'Запустить бота' },
        { command: 'help', description: 'Помощь' },
        { command: 'stats', description: 'Статистика' }
      ]
    });
    console.log('✅ Команды бота установлены');

    // 4. Получение ссылки на бота
    const botLink = `https://t.me/${botInfo.data.result.username}`;
    console.log();
    console.log('🔗 Ссылка на бота:', botLink);
    console.log();
    console.log('🎉 Бот настроен!');
    console.log();
    console.log('📱 Откройте бота в Telegram и нажмите Menu Button слева от поля ввода');

  } catch (error) {
    console.error('❌ Ошибка настройки:', error.response?.data || error.message);
  }
}

setupBot();
