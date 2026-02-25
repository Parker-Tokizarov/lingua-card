import './Loading.css';

function Loading() {
  return (
    <div className="loading-container">
      <div className="loading-spinner">
        <div className="spinner"></div>
        <p className="loading-text">Загрузка...</p>
      </div>
    </div>
  );
}

export default Loading;
