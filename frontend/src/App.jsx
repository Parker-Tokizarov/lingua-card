import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useTelegram } from './hooks/useTelegram';
import { ApiProvider } from './hooks/useApi.jsx';

// Страницы
import Home from './pages/Home';
import Decks from './pages/Decks';
import Study from './pages/Study';
import Games from './pages/Games';
import Profile from './pages/Profile';
import Challenge from './pages/Challenge';

// Компоненты
import BottomNav from './components/BottomNav';
import Loading from './components/Loading';

function AppContent() {
  const { init, user, isReady } = useTelegram();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initApp = async () => {
      await init();
      setLoading(false);
    };
    initApp();
  }, [init]);

  if (loading || !isReady) {
    return <Loading />;
  }

  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/decks" element={<Decks />} />
        <Route path="/study" element={<Study />} />
        <Route path="/games" element={<Games />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/challenge" element={<Challenge />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </div>
  );
}

function App() {
  return (
    <ApiProvider>
      <AppContent />
    </ApiProvider>
  );
}

export default App;
