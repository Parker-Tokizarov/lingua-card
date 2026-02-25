import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelegram } from '../hooks/useTelegram';
import { useApi } from '../hooks/useApi';
import WordCard from '../components/WordCard';
import './Study.css';

function Study() {
  const navigate = useNavigate();
  const { hapticFeedback } = useTelegram();
  const { api } = useApi();
  
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWords();
  }, []);

  const loadWords = async () => {
    try {
      const data = await api.getDueWords();
      setWords(data.words || []);
    } catch (error) {
      console.error('Failed to load words:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = async (wordId, rating) => {
    try {
      await api.submitAnswer(wordId, rating);
      
      if (currentIndex < words.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setCompleted(true);
        hapticFeedback('success');
      }
    } catch (error) {
      console.error('Failed to submit answer:', error);
      hapticFeedback('error');
    }
  };

  const handleRestart = () => {
    hapticFeedback('medium');
    navigate('/');
  };

  if (loading) {
    return (
      <div className="page study-page">
        <div className="loading-state">
          <span className="loading-emoji">📚</span>
          <p>Загружаем слова...</p>
        </div>
      </div>
    );
  }

  if (words.length === 0) {
    return (
      <div className="page study-page">
        <div className="empty-state">
          <span className="empty-emoji">🎉</span>
          <h2>Нет слов для повторения!</h2>
          <p>Вы молодец! Все слова на сегодня повторены.</p>
          <button className="btn btn-primary mt-3" onClick={handleRestart}>
            Вернуться на главную
          </button>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="page study-page">
        <div className="completed-state animate-slide-up">
          <span className="completed-emoji">🎊</span>
          <h2>Отличная работа!</h2>
          <p>Вы повторили {words.length} слов</p>
          
          <div className="completion-stats">
            <div className="completion-stat">
              <span className="stat-emoji">⏱️</span>
              <span>Молодец!</span>
            </div>
          </div>
          
          <button className="btn btn-primary btn-block mt-3" onClick={handleRestart}>
            Продолжить
          </button>
        </div>
      </div>
    );
  }

  const currentWord = words[currentIndex];
  const progress = ((currentIndex) / words.length) * 100;

  return (
    <div className="page study-page">
      <div className="study-header">
        <div className="progress-container">
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <span className="progress-text">
            {currentIndex + 1} / {words.length}
          </span>
        </div>
      </div>

      <div className="study-content">
        <WordCard
          word={currentWord}
          onAnswer={handleAnswer}
          showAnswer={true}
        />
      </div>
    </div>
  );
}

export default Study;
