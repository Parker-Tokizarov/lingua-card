import express from 'express';
import { 
  createChallenge, 
  joinChallenge, 
  getChallengeLeaders, 
  updateChallengeScore,
  getUserById,
  findOrCreateGroup,
  addGroupMember
} from '../services/database.js';
import { query } from '../db/index.js';

const router = express.Router();

/**
 * GET /api/challenges
 * Получение активных челленджей пользователя
 */
router.get('/', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const challenges = await query(
      `SELECT c.*, g.title as group_title,
          (SELECT COUNT(*) FROM challenge_participants WHERE challenge_id = c.id) as participant_count
       FROM challenges c
       JOIN groups g ON c.group_id = g.id
       JOIN group_members gm ON g.id = gm.group_id
       WHERE gm.user_id = $1 AND c.status = 'active'
       ORDER BY c.end_date DESC`,
      [user.id]
    );
    
    res.json({
      success: true,
      challenges: challenges.rows
    });
  } catch (error) {
    console.error('Get challenges error:', error);
    res.status(500).json({ error: 'Failed to get challenges' });
  }
});

/**
 * POST /api/challenges/create
 * Создание нового челленджа
 */
router.post('/create', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { groupId, name, durationDays = 7 } = req.body;
    
    if (!telegramUser || !groupId) {
      return res.status(400).json({ error: 'Telegram user data and groupId required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const group = await query('SELECT * FROM groups WHERE id = $1', [groupId]);
    
    if (!group.rows[0]) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + durationDays);
    
    const challenge = await createChallenge({
      groupId,
      name: name || `${durationDays}-Day Challenge`,
      startDate,
      endDate
    });
    
    await joinChallenge(challenge.id, user.id);
    
    res.json({
      success: true,
      challenge
    });
  } catch (error) {
    console.error('Create challenge error:', error);
    res.status(500).json({ error: 'Failed to create challenge' });
  }
});

/**
 * POST /api/challenges/:id/join
 * Присоединение к челленджу
 */
router.post('/:id/join', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { id } = req.params;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const challenge = await query('SELECT * FROM challenges WHERE id = $1', [id]);
    
    if (!challenge.rows[0]) {
      return res.status(404).json({ error: 'Challenge not found' });
    }
    
    if (challenge.rows[0].status !== 'active') {
      return res.status(400).json({ error: 'Challenge is not active' });
    }
    
    await joinChallenge(id, user.id);
    
    res.json({
      success: true,
      message: 'Joined challenge successfully'
    });
  } catch (error) {
    console.error('Join challenge error:', error);
    res.status(500).json({ error: 'Failed to join challenge' });
  }
});

/**
 * GET /api/challenges/:id/leaders
 * Таблица лидеров челленджа
 */
router.get('/:id/leaders', async (req, res) => {
  try {
    const { id } = req.params;
    
    const leaders = await getChallengeLeaders(id);
    
    res.json({
      success: true,
      leaders
    });
  } catch (error) {
    console.error('Get leaders error:', error);
    res.status(500).json({ error: 'Failed to get leaders' });
  }
});

/**
 * POST /api/challenges/:id/score
 * Обновление счёта в челлендже
 */
router.post('/:id/score', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { id } = req.params;
    const { scoreChange, wordsLearnedChange } = req.body;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    await updateChallengeScore(id, user.id, scoreChange || 0, wordsLearnedChange || 0);
    
    res.json({
      success: true,
      message: 'Score updated'
    });
  } catch (error) {
    console.error('Update score error:', error);
    res.status(500).json({ error: 'Failed to update score' });
  }
});

/**
 * GET /api/challenges/:id/my-progress
 * Мой прогресс в челлендже
 */
router.get('/:id/my-progress', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { id } = req.params;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const progress = await query(
      `SELECT cp.*, 
          (SELECT COUNT(*) FROM challenge_participants WHERE challenge_id = cp.challenge_id) as total_participants,
          (SELECT COUNT(*) FROM challenge_participants WHERE challenge_id = cp.challenge_id AND score > cp.score) as rank_minus_one
       FROM challenge_participants cp
       WHERE cp.challenge_id = $1 AND cp.user_id = $2`,
      [id, user.id]
    );
    
    if (!progress.rows[0]) {
      return res.status(404).json({ error: 'Not participating in this challenge' });
    }
    
    res.json({
      success: true,
      progress: {
        ...progress.rows[0],
        rank: progress.rows[0].rank_minus_one + 1
      }
    });
  } catch (error) {
    console.error('Get progress error:', error);
    res.status(500).json({ error: 'Failed to get progress' });
  }
});

/**
 * GET /api/challenges/groups
 * Получение групп пользователя
 */
router.get('/groups', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    
    if (!telegramUser) {
      return res.status(400).json({ error: 'Telegram user data required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const groups = await query(
      `SELECT g.*, gm.role
       FROM groups g
       JOIN group_members gm ON g.id = gm.group_id
       WHERE gm.user_id = $1`,
      [user.id]
    );
    
    res.json({
      success: true,
      groups: groups.rows
    });
  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({ error: 'Failed to get groups' });
  }
});

/**
 * POST /api/challenges/groups/create
 * Создание группы из Telegram чата
 */
router.post('/groups/create', async (req, res) => {
  try {
    const telegramUser = req.telegramUser;
    const { telegramChatId, title } = req.body;
    
    if (!telegramUser || !telegramChatId || !title) {
      return res.status(400).json({ error: 'Telegram user data, chatId, and title required' });
    }
    
    const user = await getUserById(telegramUser.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const group = await findOrCreateGroup(telegramChatId, title);
    
    const deck = await query(
      `INSERT INTO decks (name, description, language, is_shared, group_id)
       VALUES ($1, $2, $3, TRUE, $4)
       RETURNING *`,
      [`${title} - Shared Words`, 'Common vocabulary for this group', 'en', group.id]
    );
    
    await query('UPDATE groups SET shared_deck_id = $1 WHERE id = $2', [deck.rows[0].id, group.id]);
    
    await addGroupMember(group.id, user.id, 'admin');
    
    res.json({
      success: true,
      group
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

export default router;
