import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelegram } from '../hooks/useTelegram';
import { useApi } from '../hooks/useApi';
import './Challenge.css';

function Challenge() {
  const navigate = useNavigate();
  const { hapticFeedback } = useTelegram();
  const { api } = useApi();
  
  const [challenges, setChallenges] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [myProgress, setMyProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadChallenges();
  }, []);

  const loadChallenges = async () => {
    try {
      const data = await api.getChallenges();
      setChallenges(data.challenges || []);
    } catch (error) {
      console.error('Failed to load challenges:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChallenge = async (durationDays) => {
    try {
      hapticFeedback('medium');
      await api.createChallenge({
        name: `${durationDays}-Day Challenge`,
        durationDays
      });
      setShowCreateModal(false);
      loadChallenges();
      hapticFeedback('success');
    } catch (error) {
      console.error('Failed to create challenge:', error);
      hapticFeedback('error');
    }
  };

  const handleJoinChallenge = async (challengeId) => {
    try {
      hapticFeedback('medium');
      await api.joinChallenge(challengeId);
      loadChallenges();
      hapticFeedback('success');
    } catch (error) {
      console.error('Failed to join challenge:', error);
      hapticFeedback('error');
    }
  };

  const handleViewLeaders = async (challengeId) => {
    try {
      const data = await api.getLeaders(challengeId);
      setLeaders(data.leaders || []);
      setSelectedChallenge(challengeId);
      
      const progress = await api.getMyProgress(challengeId);
      setMyProgress(progress.progress);
    } catch (error) {
      console.error('Failed to load leaders:', error);
    }
  };

  const handleBack = () => {
    setSelectedChallenge(null);
    setLeaders([]);
    setMyProgress(null);
  };

  if (selectedChallenge) {
    return (
      <ChallengeLeaders 
        challengeId={selectedChallenge}
        leaders={leaders}
        myProgress={myProgress}
        onBack={handleBack}
      />
    );
  }

  return (
    <div className="page challenge-page">
      <header className="page-header">
        <h1>🏆 Челленджи</h1>
        <p className="text-muted">Соревнуйтесь с друзьями</p>
      </header>

      <button 
        className="btn btn-primary btn-block mb-3"
        onClick={() => setShowCreateModal(true)}
      >
        + Создать челлендж
      </button>

      {challenges.length === 0 ? (
        <div className="empty-state">
          <span className="empty-emoji">🏅</span>
          <h3>Нет активных челленджей</h3>
          <p className="text-muted">Создайте свой первый челлендж!</p>
        </div>
      ) : (
        <div className="challenges-list">
          {challenges.map((challenge) => (
            <div key={challenge.id} className="challenge-card">
              <div className="challenge-info">
                <span className="challenge-icon">🎯</span>
                <div className="challenge-details">
                  <h4>{challenge.name}</h4>
                  <p className="challenge-meta">
                    {new Date(challenge.start_date).toLocaleDateString()} - {new Date(challenge.end_date).toLocaleDateString()}
                  </p>
                  <p className="challenge-participants">
                    👥 {challenge.participant_count} участников
                  </p>
                </div>
              </div>
              <button 
                className="btn btn-outline"
                onClick={() => handleViewLeaders(challenge.id)}
              >
                Рейтинг
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Модальное окно создания */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Создать челлендж</h2>
            <p className="text-muted mb-3">Выберите длительность:</p>
            
            <div className="duration-options">
              <button 
                className="duration-btn"
                onClick={() => handleCreateChallenge(3)}
              >
                3 дня
              </button>
              <button 
                className="duration-btn"
                onClick={() => handleCreateChallenge(7)}
              >
                7 дней
              </button>
              <button 
                className="duration-btn"
                onClick={() => handleCreateChallenge(14)}
              >
                14 дней
              </button>
              <button 
                className="duration-btn"
                onClick={() => handleCreateChallenge(30)}
              >
                30 дней
              </button>
            </div>
            
            <button 
              className="btn btn-secondary btn-block mt-3"
              onClick={() => setShowCreateModal(false)}
            >
              Отмена
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Компонент таблицы лидеров
function ChallengeLeaders({ challengeId, leaders, myProgress, onBack }) {
  return (
    <div className="page leaders-page">
      <div className="leaders-header">
        <button className="btn-back" onClick={onBack}>← Назад</button>
        <h2>🏆 Рейтинг</h2>
      </div>

      {myProgress && (
        <div className="my-progress">
          <h3>Ваш прогресс</h3>
          <div className="progress-stats">
            <div className="progress-stat">
              <span className="stat-value">{myProgress.score}</span>
              <span className="stat-label">Очки</span>
            </div>
            <div className="progress-stat">
              <span className="stat-value">{myProgress.words_learned}</span>
              <span className="stat-label">Слов</span>
            </div>
            <div className="progress-stat">
              <span className="stat-value">#{myProgress.rank}</span>
              <span className="stat-label">Место</span>
            </div>
          </div>
        </div>
      )}

      <div className="leaders-list">
        {leaders.map((leader, index) => (
          <div 
            key={leader.user_id}
            className={`leader-card ${index === 0 ? 'first' : index === 1 ? 'second' : index === 2 ? 'third' : ''}`}
          >
            <span className="leader-rank">{index + 1}</span>
            <div className="leader-info">
              <span className="leader-name">
                {leader.first_name || leader.username || 'Аноним'}
              </span>
            </div>
            <div className="leader-stats">
              <span className="leader-score">{leader.score} очков</span>
              <span className="leader-words">{leader.words_learned} слов</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Challenge;
