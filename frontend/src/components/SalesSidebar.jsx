// Layout.jsx
import React from 'react';
import { Home, ShoppingCart, Users, BarChart3, LogOut } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authService } from '../utils/api';

const SalesSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Updated sidebar items with correct navigation paths
  const sidebarItems = [
    { id: 'dashboard', icon: Home, label: 'Dashboard', path: '/salesrep' },
    { id: 'orders', icon: ShoppingCart, label: 'Orders', path: '/orders' },
    { id: 'shops', icon: Users, label: 'Shops', path: '/Shops' },
    { id: 'leaderboard', icon: BarChart3, label: 'Leaderboard', path: '/leaderboard' },
  ];

  const handleLeave = () => {
    // Use the authService to properly log out
    authService.logout();
    navigate('/login');
  };

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-blue-900 z-40 flex flex-col justify-between">
      {/* LOGO / BRAND SECTION */}
      <div>
        <div className="h-16 flex items-center px-6 border-b border-blue-600">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center">
              <img src="/MilkCoLogo.png" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg">MilkCo</h1>
              <p className="text-white text-xs">Sales Rep Dashboard</p>
            </div>
          </div>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="flex-1 px-4 py-6">
          <p className="text-white font-semibold uppercase tracking-wider mb-3">Navigation</p>
          <ul className="space-y-2">
            {sidebarItems.map((item) => {
              const IconComponent = item.icon;

              // Active tab highlighting based on current location
              const isActive = location.pathname === item.path;

              return (
                <li key={item.id}>
                  <Link
                    to={item.path}
                    className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                      isActive
                        ? 'bg-blue-700 text-white'
                        : 'text-white hover:bg-blue-600 hover:text-white'
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* LOGOUT BUTTON */}
      <div className="px-4 py-6 border-t border-blue-600">
        <button
          onClick={handleLeave}
          className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-red-400 hover:bg-red-500 text-white font-medium rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default SalesSidebar;
