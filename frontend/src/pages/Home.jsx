import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelegram } from '../hooks/useTelegram';
import { useApi } from '../hooks/useApi';
import './Home.css';

function Home() {
  const navigate = useNavigate();
  const { user, hapticFeedback } = useTelegram();
  const { api, loading } = useApi();
  const [stats, setStats] = useState(null);
  const [dueCount, setDueCount] = useState(0);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [statsData, dueData] = await Promise.all([
        api.getStats(),
        api.getDueWords()
      ]);
      
      setStats(statsData.stats);
      setDueCount(dueData.count || dueData.words?.length || 0);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleStartStudy = () => {
    hapticFeedback('medium');
    navigate('/study');
  };

  const handleStartGame = () => {
    hapticFeedback('medium');
    navigate('/games');
  };

  return (
    <div className="page home-page">
      <header className="page-header">
        <div className="header-greeting">
          <span className="greeting-emoji">👋</span>
          <div>
            <h1>Привет, {user?.firstName || 'друг'}!</h1>
            <p className="text-muted">Готов учить слова сегодня?</p>
          </div>
        </div>
      </header>

      {/* Главная карточка - повторения */}
      <div className="study-card animate-slide-up">
        <div className="study-card-header">
          <span className="study-icon">🎯</span>
          <div className="study-info">
            <h3>Повторить сегодня</h3>
            <p className="study-count">{dueCount} слов</p>
          </div>
        </div>
        
        {dueCount > 0 ? (
          <button className="btn btn-primary btn-block" onClick={handleStartStudy}>
            Начать занятие
          </button>
        ) : (
          <div className="all-done">
            <span className="done-emoji">✅</span>
            <p>Все слова повторены!</p>
            <button className="btn btn-secondary btn-block mt-2" onClick={handleStartGame}>
              Сыграть в игру
            </button>
          </div>
        )}
      </div>

      {/* Статистика */}
      {stats && (
        <div className="stats-grid animate-fade-in">
          <div className="stat-card">
            <span className="stat-icon">📚</span>
            <div className="stat-value">{stats.totalWords}</div>
            <div className="stat-label">Всего слов</div>
          </div>
          
          <div className="stat-card">
            <span className="stat-icon">✅</span>
            <div className="stat-value">{stats.learnedWords}</div>
            <div className="stat-label">Выучено</div>
          </div>
          
          <div className="stat-card">
            <span className="stat-icon">🔥</span>
            <div className="stat-value">{stats.streak}</div>
            <div className="stat-label">Дней подряд</div>
          </div>
        </div>
      )}

      {/* Быстрые действия */}
      <div className="quick-actions">
        <h3>Быстрые действия</h3>
        <div className="action-buttons">
          <button className="action-btn" onClick={() => navigate('/decks')}>
            <span className="action-icon">📖</span>
            <span>Наборы</span>
          </button>
          <button className="action-btn" onClick={handleStartGame}>
            <span className="action-icon">🎮</span>
            <span>Игры</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/challenge')}>
            <span className="action-icon">🏆</span>
            <span>Челлендж</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/profile')}>
            <span className="action-icon">📊</span>
            <span>Статистика</span>
          </button>
        </div>
      </div>

      {/* Прогресс по уровням */}
      {stats?.byLevel && (
        <div className="level-progress">
          <h3>Прогресс</h3>
          <div className="progress-bars">
            <div className="progress-item">
              <div className="progress-label">
                <span>🆕 Новые</span>
                <span>{stats.byLevel.new}</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill new"
                  style={{ width: `${Math.min(100, (stats.byLevel.new / Math.max(1, stats.totalWords)) * 100)}%` }}
                ></div>
              </div>
            </div>
            
            <div className="progress-item">
              <div className="progress-label">
                <span>📖 Знакомые</span>
                <span>{stats.byLevel.familiar}</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill familiar"
                  style={{ width: `${Math.min(100, (stats.byLevel.familiar / Math.max(1, stats.totalWords)) * 100)}%` }}
                ></div>
              </div>
            </div>
            
            <div className="progress-item">
              <div className="progress-label">
                <span>📚 Учим</span>
                <span>{stats.byLevel.learning}</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill learning"
                  style={{ width: `${Math.min(100, (stats.byLevel.learning / Math.max(1, stats.totalWords)) * 100)}%` }}
                ></div>
              </div>
            </div>
            
            <div className="progress-item">
              <div className="progress-label">
                <span>⭐ Выучено</span>
                <span>{stats.byLevel.mastered}</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill mastered"
                  style={{ width: `${Math.min(100, (stats.byLevel.mastered / Math.max(1, stats.totalWords)) * 100)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
