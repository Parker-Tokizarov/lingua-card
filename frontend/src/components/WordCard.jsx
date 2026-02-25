import { useState } from 'react';
import { useTelegram } from '../hooks/useTelegram';
import './WordCard.css';

function WordCard({ word, onAnswer, showAnswer = false }) {
  const { hapticFeedback } = useTelegram();
  const [isFlipped, setIsFlipped] = useState(showAnswer);
  const [audioPlaying, setAudioPlaying] = useState(false);

  const handleFlip = () => {
    hapticFeedback('light');
    setIsFlipped(!isFlipped);
  };

  const handlePlayAudio = (e) => {
    e.stopPropagation();
    hapticFeedback('light');
    
    if (word.audio_url) {
      setAudioPlaying(true);
      const audio = new Audio(word.audio_url);
      audio.play();
      audio.onended = () => setAudioPlaying(false);
    }
  };

  const handleRating = (rating) => {
    hapticFeedback('success');
    onAnswer?.(word.id, rating);
  };

  const examples = typeof word.examples === 'string' 
    ? JSON.parse(word.examples || '[]') 
    : (word.examples || []);

  return (
    <div className="word-card" onClick={handleFlip}>
      <div className={`word-card-inner ${isFlipped ? 'flipped' : ''}`}>
        {/* Лицевая сторона */}
        <div className="word-card-front">
          <div className="word-header">
            <span className="word-pos">{word.part_of_speech}</span>
            <button 
              className="audio-btn" 
              onClick={handlePlayAudio}
              disabled={!word.audio_url}
            >
              {audioPlaying ? '🔊' : '🔈'}
            </button>
          </div>
          
          <h2 className="word-text">{word.word}</h2>
          
          {word.transcription && (
            <p className="word-transcription">[{word.transcription}]</p>
          )}
          
          <p className="word-hint">Нажмите, чтобы увидеть перевод</p>
        </div>

        {/* Обратная сторона */}
        <div className="word-card-back">
          <h3 className="word-translation">{word.translation}</h3>
          
          {examples.length > 0 && (
            <div className="word-examples">
              {examples.map((ex, i) => (
                <div key={i} className="example">
                  <p className="example-text">{ex.text}</p>
                  <p className="example-translation">{ex.translation}</p>
                </div>
              ))}
            </div>
          )}

          {showAnswer && (
            <div className="word-actions" onClick={(e) => e.stopPropagation()}>
              <button 
                className="btn-rating hard"
                onClick={() => handleRating('hard')}
              >
                Сложно
              </button>
              <button 
                className="btn-rating medium"
                onClick={() => handleRating('medium')}
              >
                Нормально
              </button>
              <button 
                className="btn-rating easy"
                onClick={() => handleRating('easy')}
              >
                Легко
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WordCard;
