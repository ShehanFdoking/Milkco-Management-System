// Layout.jsx
import React from 'react';
import { LayoutDashboard, Package, CalendarCheck2, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const DelivarySidebar = () => {
  const location = useLocation();

  const sidebarItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { id: 'availableOrders', icon: Package, label: 'Available Orders', path: '/availableorders' },
    { id: 'todayorders', icon: CalendarCheck2, label: 'Grab Orders', path: '/todayorders' },
    { id: 'graborderhistory', icon: CalendarCheck2, label: 'Grab History', path: '/graborderhistory' },
  ];

  const handleLeave = () => {
    localStorage.removeItem('delivaryToken');
    localStorage.removeItem('delivaryUser');
    window.location.href = '/login';
  };

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-blue-900 z-40 flex flex-col justify-between">
      {/* LOGO / BRAND SECTION */}
      <div>
        <div className="h-16 flex items-center px-6 border-b border-blue-600">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center">
              <img src="MilkCoLogo.png" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg">MilkCo</h1>
              <p className="text-white text-xs">Delivary person Dashboard</p>
            </div>
          </div>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="flex-1 px-4 py-6">
          <p className="text-white font-semibold uppercase tracking-wider mb-3">Navigation</p>
          <ul className="space-y-2">
            {sidebarItems.map((item) => {
              const IconComponent = item.icon;

              const isActive =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.path);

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

      {/* LEAVE BUTTON */}
      <div className="px-4 py-6 border-t border-blue-600">
        <button
          onClick={handleLeave}
          className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-red-400 hover:bg-red-500 text-white font-medium rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Leave</span>
        </button>
      </div>
    </div>
  );
};

export default DelivarySidebar;
