import { NavLink } from 'react-router-dom';
import { useTelegram } from '../hooks/useTelegram';
import './BottomNav.css';

function BottomNav() {
  const { hapticFeedback } = useTelegram();

  const handleNavClick = () => {
    hapticFeedback('light');
  };

  const navItems = [
    { path: '/', icon: '🏠', label: 'Главная' },
    { path: '/decks', icon: '📚', label: 'Наборы' },
    { path: '/study', icon: '🎯', label: 'Учить' },
    { path: '/games', icon: '🎮', label: 'Игры' },
    { path: '/profile', icon: '👤', label: 'Профиль' }
  ];

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          onClick={handleNavClick}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default BottomNav;
