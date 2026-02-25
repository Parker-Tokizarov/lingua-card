import express from 'express';
import { findOrCreateUser, getUserById, updateUserSettings } from '../services/database.js';

const router = express.Router();

/**
 * POST /api/users/init
 * Инициализация пользователя при первом входе
 */
router.post('/init', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await findOrCreateUser(telegramUser);
    
    res.json({
      success: true,
      user: {
        id: user.id,
        telegramId: user.telegram_id,
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        nativeLanguage: user.native_language,
        targetLanguage: user.target_language,
        isPremium: user.is_premium,
        createdAt: user.created_at
      }
    });
  } catch (error) {
    console.error('User init error:', error);
    res.status(500).json({ error: 'Failed to initialize user' });
  }
});

/**
 * GET /api/users/me
 * Получение данных текущего пользователя
 */
router.get('/me', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      user: {
        id: user.id,
        telegramId: user.telegram_id,
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        nativeLanguage: user.native_language,
        targetLanguage: user.target_language,
        isPremium: user.is_premium,
        aiUsedToday: user.ai_used_today,
        dailyAiLimit: user.daily_ai_limit
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user data' });
  }
});

/**
 * PUT /api/users/settings
 * Обновление настроек пользователя
 */
router.put('/settings', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { dailyReminderTime, dailyGoal, notificationsEnabled, theme } = req.body;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const settings = await updateUserSettings(user.id, {
      dailyReminderTime,
      dailyGoal,
      notificationsEnabled,
      theme
    });
    
    res.json({
      success: true,
      settings
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

/**
 * PUT /api/users/language
 * Изменение целевого языка
 */
router.put('/language', async (req, res) => {
  try {
    const { query } = await import('../db/index.js');
    const telegramUser = req.telegramUser;
    const { targetLanguage } = req.body;
    
    if (!telegramUser || !targetLanguage) {
      return res.status(400).json({ error: 'Telegram user data and targetLanguage required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    await query('UPDATE users SET target_language = $1 WHERE id = $2', [targetLanguage, user.id]);
    
    res.json({
      success: true,
      targetLanguage
    });
  } catch (error) {
    console.error('Update language error:', error);
    res.status(500).json({ error: 'Failed to update language' });
  }
});

export default router;
