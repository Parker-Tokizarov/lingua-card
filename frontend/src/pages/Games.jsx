import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelegram } from '../hooks/useTelegram';
import { useApi } from '../hooks/useApi';
import './Games.css';

function Games() {
  const navigate = useNavigate();
  const { hapticFeedback } = useTelegram();
  const { api } = useApi();
  
  const [selectedGame, setSelectedGame] = useState(null);
  const [gameData, setGameData] = useState(null);
  const [gameResult, setGameResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const games = [
    {
      id: 'matching',
      name: 'Матчинг',
      description: 'Сопоставьте слова с переводом',
      icon: '🔗',
      color: '#667eea'
    },
    {
      id: 'quiz',
      name: 'Викторина',
      description: 'Выберите правильный перевод',
      icon: '❓',
      color: '#764ba2'
    },
    {
      id: 'sentence',
      name: 'Предложение',
      description: 'Составьте предложение из слов',
      icon: '📝',
      color: '#48bb78'
    }
  ];

  const startGame = async (gameId) => {
    hapticFeedback('medium');
    setSelectedGame(gameId);
    setLoading(true);

    try {
      let data;
      if (gameId === 'matching') {
        data = await api.startMatching(6);
      } else if (gameId === 'quiz') {
        data = await api.startQuiz(10);
      } else if (gameId === 'sentence') {
        data = await api.startSentence();
      }
      
      setGameData(data.gameData);
    } catch (error) {
      console.error('Failed to start game:', error);
      hapticFeedback('error');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    hapticFeedback('light');
    setSelectedGame(null);
    setGameData(null);
    setGameResult(null);
  };

  if (selectedGame && gameData) {
    return (
      <GameSession 
        gameId={selectedGame}
        gameData={gameData}
        onBack={handleBack}
        onComplete={(result) => {
          setGameResult(result);
          hapticFeedback('success');
        }}
      />
    );
  }

  return (
    <div className="page games-page">
      <header className="page-header">
        <h1>🎮 Игры</h1>
        <p className="text-muted">Закрепите знания в игре</p>
      </header>

      <div className="games-list">
        {games.map((game) => (
          <button
            key={game.id}
            className="game-card"
            onClick={() => startGame(game.id)}
            style={{ '--game-color': game.color }}
          >
            <span className="game-icon">{game.icon}</span>
            <div className="game-info">
              <h3>{game.name}</h3>
              <p>{game.description}</p>
            </div>
            <span className="game-arrow">→</span>
          </button>
        ))}
      </div>

      {loading && (
        <div className="loading-overlay">
          <div className="spinner"></div>
          <p>Загрузка игры...</p>
        </div>
      )}
    </div>
  );
}

// Компонент игровой сессии
function GameSession({ gameId, gameData, onBack, onComplete }) {
  const { hapticFeedback } = useTelegram();
  const { api } = useApi();
  const [selected, setSelected] = useState(null);
  const [matches, setMatches] = useState([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    if (gameId === 'matching') {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            finishGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, []);

  const handleCardClick = (item) => {
    hapticFeedback('light');
    
    if (!selected) {
      setSelected(item);
    } else {
      // Проверка совпадения
      const isMatch = selected.id === item.id;
      
      if (isMatch) {
        hapticFeedback('success');
        setMatches([...matches, selected.id]);
        setScore(score + 100);
        
        if (matches.length + 1 === gameData.pairs) {
          finishGame();
        }
      } else {
        hapticFeedback('error');
      }
      
      setSelected(null);
    }
  };

  const finishGame = async () => {
    try {
      if (gameId === 'matching') {
        await api.submitMatching({
          matches: gameData.words.map(w => ({
            wordId: w.id,
            translation: gameData.translations.find(t => t.id === w.id)?.text
          })),
          timeSpent: 60 - timeLeft
        });
      }
      
      onComplete({ score, accuracy: 100 });
    } catch (error) {
      console.error('Failed to submit game:', error);
    }
  };

  if (gameId === 'matching' && gameData) {
    const allItems = [...gameData.words, ...gameData.translations];
    
    return (
      <div className="game-session matching-game">
        <div className="game-header">
          <button className="btn-back" onClick={onBack}>←</button>
          <span className="game-timer">⏱️ {timeLeft}s</span>
          <span className="game-score">{score}</span>
        </div>
        
        <div className="matching-grid">
          {allItems.map((item, index) => {
            const isSelected = selected?.id === item.id;
            const isMatched = matches.includes(item.id);
            
            return (
              <button
                key={`${item.type}-${item.id}`}
                className={`matching-card ${isSelected ? 'selected' : ''} ${isMatched ? 'matched' : ''}`}
                onClick={() => !isMatched && handleCardClick(item)}
                disabled={isMatched}
              >
                {item.text}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return <div>Игра в разработке...</div>;
}

export default Games;
