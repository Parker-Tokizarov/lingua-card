import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelegram } from '../hooks/useTelegram';
import { useApi } from '../hooks/useApi';
import './Decks.css';

function Decks() {
  const navigate = useNavigate();
  const { hapticFeedback } = useTelegram();
  const { api } = useApi();
  
  const [decks, setDecks] = useState([]);
  const [premadeDecks, setPremadeDecks] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDecks();
  }, []);

  const loadDecks = async () => {
    try {
      const [userDecks, premade] = await Promise.all([
        api.getDecks(),
        api.getPremadeDecks()
      ]);
      setDecks(userDecks.decks || []);
      setPremadeDecks(premade.decks || []);
    } catch (error) {
      console.error('Failed to load decks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDeck = async () => {
    if (!newDeckName.trim()) {
      hapticFeedback('warning');
      return;
    }

    try {
      hapticFeedback('medium');
      await api.createDeck({
        name: newDeckName,
        language: 'en',
        description: 'Мой набор слов'
      });
      
      setNewDeckName('');
      setShowAddModal(false);
      loadDecks();
      hapticFeedback('success');
    } catch (error) {
      console.error('Failed to create deck:', error);
      hapticFeedback('error');
    }
  };

  const handleDeleteDeck = async (deckId) => {
    if (!confirm('Удалить этот набор?')) return;
    
    try {
      hapticFeedback('medium');
      await api.deleteDeck(deckId);
      loadDecks();
      hapticFeedback('success');
    } catch (error) {
      console.error('Failed to delete deck:', error);
      hapticFeedback('error');
    }
  };

  return (
    <div className="page decks-page">
      <header className="page-header">
        <h1>📚 Мои наборы</h1>
        <p className="text-muted">Управляйте своими наборами слов</p>
      </header>

      {/* Кнопка создания */}
      <button 
        className="btn btn-primary btn-block mb-3"
        onClick={() => setShowAddModal(true)}
      >
        + Создать набор
      </button>

      {/* Наборы пользователя */}
      <section className="decks-section">
        <h3>Мои наборы</h3>
        {decks.length === 0 ? (
          <div className="empty-state">
            <span className="empty-emoji">📭</span>
            <p>Пока нет наборов</p>
            <p className="text-muted">Создайте свой первый набор!</p>
          </div>
        ) : (
          <div className="decks-list">
            {decks.map((deck) => (
              <div key={deck.id} className="deck-card">
                <div className="deck-info">
                  <span className="deck-icon">📖</span>
                  <div className="deck-details">
                    <h4>{deck.name}</h4>
                    <p className="deck-meta">
                      {deck.word_count || 0} слов • {deck.language}
                    </p>
                  </div>
                </div>
                <button 
                  className="btn-delete"
                  onClick={() => handleDeleteDeck(deck.id)}
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Готовые наборы */}
      <section className="decks-section">
        <h3>Готовые наборы</h3>
        <div className="premade-decks">
          {premadeDecks.map((deck) => (
            <div key={deck.id} className="deck-card premade">
              <div className="deck-info">
                <span className="deck-icon">{deck.level === 'A1' ? '🌟' : deck.level === 'A2' ? '📗' : '📘'}</span>
                <div className="deck-details">
                  <h4>{deck.name}</h4>
                  <p className="deck-meta">
                    {deck.wordCount} слов • {deck.topic}
                  </p>
                </div>
              </div>
              <button className="btn btn-outline btn-sm">
                Добавить
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Модальное окно создания */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Новый набор</h2>
            <input
              type="text"
              className="input mb-3"
              placeholder="Название набора"
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              autoFocus
            />
            <div className="modal-actions">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowAddModal(false)}
              >
                Отмена
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleCreateDeck}
              >
                Создать
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Decks;
