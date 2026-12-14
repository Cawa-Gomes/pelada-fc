import React from 'react';
import { NavLink } from 'react-router-dom';
import { Calendar, Coins, Receipt, User } from 'lucide-react';

const TABS = [
  { name: 'Jogos', path: '/jogos', icon: Calendar },
  { name: 'Vaquinha', path: '/vaquinha', icon: Coins },
  { name: 'Pagamentos', path: '/pagamentos', icon: Receipt },
  { name: 'Perfil', path: '/perfil', icon: User },
];

const BottomNav = () => {
  return (
    <div className="bottom-nav-wrap">
      <nav className="bottom-nav" aria-label="Navegação principal">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={22} strokeWidth={2.2} />
              <span>{tab.name}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};

export default React.memo(BottomNav);
