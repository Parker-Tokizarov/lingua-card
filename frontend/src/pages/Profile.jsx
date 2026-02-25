import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelegram } from '../hooks/useTelegram';
import { useApi } from '../hooks/useApi';
import './Profile.css';

function Profile() {
  const navigate = useNavigate();
  const { user, hapticFeedback } = useTelegram();
  const { api } = useApi();
  
  const [stats, setStats] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, achievementsData] = await Promise.all([
        api.getStats(),
        api.getAchievements()
      ]);
      setStats(statsData.stats);
      setAchievements(achievementsData.achievements || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    hapticFeedback('medium');
    const tg = window.Telegram.WebApp;
    if (tg.shareInChat) {
      tg.shareInChat(`Я изучаю иностранные языки в LinguaCard! 📚\nМоя статистика:\n• Выучено слов: ${stats?.learnedWords || 0}\n• Дней подряд: ${stats?.streak || 0}`);
    }
  };

  return (
    <div className="page profile-page">
      <header className="profile-header">
        <div className="user-avatar">
          <span>{user?.firstName?.[0] || '👤'}</span>
        </div>
        <h2>{user?.firstName || 'Пользователь'}</h2>
        <p className="text-muted">@{user?.username || 'username'}</p>
      </header>

      {/* Основная статистика */}
      {stats && (
        <div className="stats-summary">
          <div className="stat-item">
            <span className="stat-value">{stats.totalWords}</span>
            <span className="stat-label">Слов всего</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{stats.learnedWords}</span>
            <span className="stat-label">Выучено</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{stats.streak}</span>
            <span className="stat-label">Дней подряд</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{stats.dueWords}</span>
            <span className="stat-label">К повторению</span>
          </div>
        </div>
      )}

      {/* Календарь активности */}
      {stats?.activity && (
        <section className="activity-section">
          <h3>Активность за неделю</h3>
          <div className="activity-calendar">
            {stats.activity.map((day, i) => (
              <div key={i} className="activity-day">
                <div 
                  className={`activity-bar ${day.count > 0 ? 'active' : ''}`}
                  style={{ 
                    height: `${Math.max(20, Math.min(100, day.count * 10))}%`,
                    background: day.count > 10 ? 'var(--success)' : day.count > 5 ? 'var(--primary)' : 'var(--tg-theme-hint-color)'
                  }}
                ></div>
                <span className="activity-day-name">
                  {['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][new Date(day.date).getDay()]}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Достижения */}
      <section className="achievements-section">
        <div className="section-header">
          <h3>🏆 Достижения</h3>
          <span className="achievements-count">
            {achievements.filter(a => a.unlocked).length} / {achievements.length}
          </span>
        </div>
        
        <div className="achievements-grid">
          {achievements.map((achievement) => (
            <div 
              key={achievement.id}
              className={`achievement-card ${achievement.unlocked ? 'unlocked' : 'locked'}`}
            >
              <span className="achievement-icon">{achievement.icon}</span>
              <div className="achievement-info">
                <h4>{achievement.name}</h4>
                <p>{achievement.description}</p>
                {!achievement.unlocked && (
                  <div className="achievement-progress">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${(achievement.progress / achievement.target) * 100}%` }}
                      ></div>
                    </div>
                    <span>{achievement.progress} / {achievement.target}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Настройки */}
      <section className="settings-section">
        <h3>⚙️ Настройки</h3>
        <div className="settings-list">
          <button className="settings-item" onClick={() => navigate('/decks')}>
            <span className="settings-icon">📚</span>
            <span>Наборы слов</span>
            <span className="settings-arrow">→</span>
          </button>
          <button className="settings-item" onClick={() => navigate('/challenge')}>
            <span className="settings-icon">🏆</span>
            <span>Челленджи</span>
            <span className="settings-arrow">→</span>
          </button>
          <button className="settings-item" onClick={handleShare}>
            <span className="settings-icon">📤</span>
            <span>Поделиться</span>
            <span className="settings-arrow">→</span>
          </button>
        </div>
      </section>
    </div>
  );
}

export default Profile;
