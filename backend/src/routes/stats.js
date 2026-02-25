import express from 'express';
import { getUserProgress, getUserById } from '../services/database.js';
import { query } from '../db/index.js';

const router = express.Router();

/**
 * GET /api/stats/overview
 * Общая статистика пользователя
 */
router.get('/overview', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const stats = await query(
      `SELECT 
        (SELECT COUNT(*) FROM repetitions WHERE user_id = $1) as total_words,
        (SELECT COUNT(*) FROM repetitions WHERE user_id = $1 AND repetitions_count >= 5) as learned_words,
        (SELECT COUNT(*) FROM repetitions WHERE user_id = $1 AND next_review_date <= NOW()) as due_words,
        (SELECT COUNT(*) FROM activity_log WHERE user_id = $1) as total_activities,
        (SELECT COUNT(DISTINCT DATE(created_at)) FROM activity_log WHERE user_id = $1) as total_days
       FROM users
       WHERE id = $1`,
      [user.id]
    );
    
    const streakResult = await query(
      `SELECT COUNT(DISTINCT DATE(created_at)) as streak
       FROM activity_log
       WHERE user_id = $1`,
      [user.id]
    );
    
    const activity = await query(
      `SELECT 
        DATE(NOW() - (6 - x.day) || ' days') as date,
        COALESCE((
          SELECT COUNT(*) 
          FROM activity_log 
          WHERE user_id = $1 AND DATE(created_at) = DATE(NOW() - (6 - x.day) || ' days')
        ), 0) as count
       FROM (
         SELECT 0 as day UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6
       ) x`,
      [user.id]
    );
    
    const byLevel = await query(
      `SELECT 
        SUM(CASE WHEN repetitions_count = 0 THEN 1 ELSE 0 END) as new,
        SUM(CASE WHEN repetitions_count > 0 AND repetitions_count < 3 THEN 1 ELSE 0 END) as familiar,
        SUM(CASE WHEN repetitions_count >= 3 AND repetitions_count < 5 THEN 1 ELSE 0 END) as learning,
        SUM(CASE WHEN repetitions_count >= 5 THEN 1 ELSE 0 END) as mastered
       FROM repetitions
       WHERE user_id = $1`,
      [user.id]
    );
    
    res.json({
      success: true,
      stats: {
        totalWords: stats.rows[0]?.total_words || 0,
        learnedWords: stats.rows[0]?.learned_words || 0,
        dueWords: stats.rows[0]?.due_words || 0,
        totalActivities: stats.rows[0]?.total_activities || 0,
        streak: streakResult.rows[0]?.streak || 0,
        activity: activity.rows,
        byLevel: byLevel.rows[0]
      }
    });
  } catch (error) {
    console.error('Get overview stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

/**
 * GET /api/stats/weekly
 * Недельная статистика
 */
router.get('/weekly', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const weeklyStats = await query(
      `SELECT 
        DATE(NOW() - (6 - day) || ' days') as date,
        COALESCE(SUM(CASE WHEN action = 'word_reviewed' THEN 1 ELSE 0 END), 0) as reviews,
        COALESCE(SUM(CASE WHEN action = 'word_added' THEN 1 ELSE 0 END), 0) as words_added,
        COALESCE(SUM(CASE WHEN action = 'game_completed' THEN 1 ELSE 0 END), 0) as games
       FROM (
         SELECT 0 as day UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6
       )
       LEFT JOIN activity_log ON DATE(activity_log.created_at) = DATE(NOW() - (6 - day) || ' days')
         AND activity_log.user_id = $1
       GROUP BY day
       ORDER BY day`,
      [user.id]
    );
    
    res.json({
      success: true,
      weeklyStats: weeklyStats.rows
    });
  } catch (error) {
    console.error('Get weekly stats error:', error);
    res.status(500).json({ error: 'Failed to get weekly stats' });
  }
});

/**
 * GET /api/stats/forecast
 * Прогноз повторений на неделю
 */
router.get('/forecast', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const forecast = await query(
      `SELECT 
        DATE(next_review_date) as date,
        COUNT(*) as count
       FROM repetitions
       WHERE user_id = $1 
         AND next_review_date >= CURRENT_DATE
         AND next_review_date <= CURRENT_DATE + INTERVAL '7 days'
       GROUP BY DATE(next_review_date)
       ORDER BY date`,
      [user.id]
    );
    
    const fullForecast = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      const found = forecast.rows.find(f => f.date === dateStr);
      fullForecast.push({
        date: dateStr,
        count: found ? found.count : 0
      });
    }
    
    res.json({
      success: true,
      forecast: fullForecast
    });
  } catch (error) {
    console.error('Get forecast error:', error);
    res.status(500).json({ error: 'Failed to get forecast' });
  }
});

/**
 * GET /api/stats/achievements
 * Достижения пользователя
 */
router.get('/achievements', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const stats = await query(
      `SELECT 
        (SELECT COUNT(*) FROM repetitions WHERE user_id = $1 AND repetitions_count >= 5) as learned,
        (SELECT COUNT(DISTINCT DATE(created_at)) FROM activity_log WHERE user_id = $1) as days,
        (SELECT COUNT(*) FROM activity_log WHERE user_id = $1 AND action = 'game_completed') as games,
        (SELECT COUNT(*) FROM words WHERE deck_id IN (SELECT id FROM decks WHERE user_id = $1)) as total_words
       FROM users
       WHERE id = $1`,
      [user.id]
    );
    
    const row = stats.rows[0];
    
    const achievements = [
      {
        id: 'first_word',
        name: 'Первое слово',
        description: 'Добавьте первое слово',
        icon: '🌟',
        unlocked: row.total_words >= 1,
        progress: Math.min(row.total_words, 1),
        target: 1
      },
      {
        id: 'word_collector',
        name: 'Коллекционер слов',
        description: 'Добавьте 100 слов',
        icon: '📚',
        unlocked: row.total_words >= 100,
        progress: Math.min(row.total_words, 100),
        target: 100
      },
      {
        id: 'first_streak',
        name: 'Первая серия',
        description: 'Занимайтесь 3 дня подряд',
        icon: '🔥',
        unlocked: row.days >= 3,
        progress: Math.min(row.days, 3),
        target: 3
      },
      {
        id: 'week_streak',
        name: 'Неделя подряд',
        description: 'Занимайтесь 7 дней подряд',
        icon: '🔥🔥',
        unlocked: row.days >= 7,
        progress: Math.min(row.days, 7),
        target: 7
      },
      {
        id: 'month_streak',
        name: 'Месяц подряд',
        description: 'Занимайтесь 30 дней подряд',
        icon: '🔥🔥🔥',
        unlocked: row.days >= 30,
        progress: Math.min(row.days, 30),
        target: 30
      },
      {
        id: 'first_learned',
        name: 'Первое выученное слово',
        description: 'Выучите первое слово (5 повторений)',
        icon: '✅',
        unlocked: row.learned >= 1,
        progress: Math.min(row.learned, 1),
        target: 1
      },
      {
        id: 'hundred_learned',
        name: '100 выученных слов',
        description: 'Выучите 100 слов',
        icon: '💯',
        unlocked: row.learned >= 100,
        progress: Math.min(row.learned, 100),
        target: 100
      },
      {
        id: 'gamer',
        name: 'Игрок',
        description: 'Сыграйте 10 игр',
        icon: '🎮',
        unlocked: row.games >= 10,
        progress: Math.min(row.games, 10),
        target: 10
      }
    ];
    
    const unlockedCount = achievements.filter(a => a.unlocked).length;
    
    res.json({
      success: true,
      achievements,
      unlockedCount,
      totalCount: achievements.length
    });
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({ error: 'Failed to get achievements' });
  }
});

export default router;
