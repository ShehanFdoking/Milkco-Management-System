import React, { useState, useEffect } from 'react';

const MilkCoDashboard = () => {
  const [timeRemaining, setTimeRemaining] = useState(85 * 60 + 56); // 1:25:56
  const [milkRequestSent, setMilkRequestSent] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState('');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageRecipient, setMessageRecipient] = useState('');
  const [messageText, setMessageText] = useState('');
  const [currentLane, setCurrentLane] = useState(2); // Starting at lane 3 (index 2)

  const navItems = [
    { icon: '🏠', label: 'Home', active: true },
    { icon: '📅', label: 'My History', active: false },
    { icon: '📍', label: "Collector's Location", active: false },
    { icon: '📨', label: 'Messages', active: false },
    { icon: '⚙️', label: 'Settings', active: false }
  ];

  const messages = [
    {
      sender: 'John Collector',
      avatar: 'J',
      preview: `Currently collecting at Lane 0${Math.min(currentLane + 1, 5)}`,
      time: '10:24 AM'
    },
    {
      sender: 'MilkCo Quality Team',
      avatar: 'M',
      preview: 'Lane 01 & 02 completed successfully',
      time: 'Yesterday'
    },
    {
      sender: 'System',
      avatar: 'S',
      preview: 'Next collection: Lane 04',
      time: 'Monday'
    }
  ];

  // Timer effect
  useEffect(() => {
    if (timeRemaining <= 0) return;

    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          setStatusMessage('Time expired. Cannot send collection request.');
          setStatusType('error');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeRemaining]);

  // Lane simulation effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentLane(prev => (prev + 1) % 5);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMilkReady = () => {
    setMilkRequestSent(true);
    setStatusMessage('Collection request sent to collector successfully!');
    setStatusType('success');
  };

  const handleCancelRequest = () => {
    setMilkRequestSent(false);
    setStatusMessage('Collection request cancelled.');
    setStatusType('error');
  };

  const handleMessageClick = (sender) => {
    setMessageRecipient(sender);
    setShowMessageModal(true);
  };

  const handleSendMessage = () => {
    if (messageText.trim()) {
      alert(`Message sent to ${messageRecipient} successfully!`);
      setShowMessageModal(false);
      setMessageText('');
    }
  };

  const renderLaneCircle = (index) => {
    let className = "w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm transition-all duration-500 ";
    
    if (index < currentLane) {
      className += "bg-teal-600"; // completed
    } else if (index === currentLane) {
      className += "bg-green-500 shadow-lg scale-110"; // active
      className += " shadow-green-500/30";
    } else {
      className += "bg-gray-300"; // pending
    }

    return (
      <div className="flex flex-col items-center">
        <div className={className}>
          <span>{String(index + 1).padStart(2, '0')}</span>
        </div>
        <div className="text-xs text-gray-600 mt-2">Lane {String(index + 1).padStart(2, '0')}</div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 text-gray-700 flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-teal-600 to-teal-700 text-white p-4 shadow-lg">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="text-yellow-200 text-2xl">🐄</div>
            <span className="text-2xl font-bold">MilkCo</span>
          </div>
          <div className="flex items-center gap-5">
            <button className="relative hover:scale-110 transition-transform">
              🔔
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                3
              </span>
            </button>
            <button 
              onClick={() => setShowLogoutModal(true)}
              className="hover:scale-110 transition-transform"
            >
              📤
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className="w-64 bg-gradient-to-b from-teal-600 to-teal-700 text-white p-5 shadow-lg">
          <div className="text-center pb-5 border-b border-white/20 mb-5">
            <div className="w-20 h-20 rounded-full bg-green-500 text-white flex items-center justify-center text-2xl font-bold mx-auto mb-4 shadow-lg">
              F
            </div>
            <div className="text-lg font-semibold">Fernando</div>
            <div className="text-sm opacity-90">#F001</div>
          </div>
          
          <nav>
            {navItems.map((item, index) => (
              <a
                key={index}
                href="#"
                className={`flex items-center gap-3 p-3 rounded-lg transition-all mb-2 ${
                  item.active 
                    ? 'bg-white/15 transform translate-x-1' 
                    : 'hover:bg-white/15 hover:translate-x-1'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Timer and Milk Ready Section */}
          <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
            <div className="flex flex-col items-center justify-center h-full">
              <div className="text-gray-600 mb-2 text-center">Remaining time to request collection</div>
              <div className="text-4xl font-bold text-yellow-600 mb-6 font-mono">
                {formatTime(timeRemaining)}
              </div>
              
              {!milkRequestSent ? (
                <button 
                  onClick={handleMilkReady}
                  disabled={timeRemaining <= 0}
                  className="w-full p-4 bg-green-500 text-white rounded-xl font-semibold text-lg hover:bg-green-600 transition-all hover:-translate-y-1 hover:shadow-lg disabled:bg-gray-300 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none flex items-center justify-center gap-2"
                >
                  ✅ Milk Ready for Collection
                </button>
              ) : (
                <button 
                  onClick={handleCancelRequest}
                  className="w-full p-4 bg-red-500 text-white rounded-xl font-semibold text-lg hover:bg-red-600 transition-all hover:-translate-y-1 hover:shadow-lg flex items-center justify-center gap-2"
                >
                  ❌ Cancel Request
                </button>
              )}
              
              {statusMessage && (
                <div className={`mt-4 p-3 rounded-lg text-center font-medium w-full ${
                  statusType === 'success' 
                    ? 'bg-green-100 text-green-600 border border-green-200' 
                    : 'bg-red-100 text-red-600 border border-red-200'
                }`}>
                  {statusMessage}
                </div>
              )}
            </div>
          </div>

          {/* Collector Status Card */}
          <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
            <h3 className="text-xl font-semibold text-teal-600 mb-4 text-center">Collector's Location</h3>
            
            <div className="flex items-center justify-center mb-5">
              <div className="w-4 h-4 bg-green-500 rounded-full mr-3 animate-pulse"></div>
              <span className="text-lg font-semibold">Now</span>
            </div>
            
            <div className="mt-6">
              <div className="text-center mb-4 font-semibold text-gray-700">Lane Progress</div>
              <div className="flex justify-between mb-5">
                {[0, 1, 2, 3, 4].map(index => renderLaneCircle(index))}
              </div>
            </div>
          </div>

          {/* Messages Card */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
            <div className="flex justify-between items-center mb-5 pb-4 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-teal-600">Messages</h3>
              <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center text-white">
                📨
              </div>
            </div>
            
            {messages.map((message, index) => (
              <div 
                key={index}
                onClick={() => handleMessageClick(message.sender)}
                className="flex items-center p-4 border-b border-gray-100 last:border-b-0 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
              >
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold mr-4">
                  {message.avatar}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-teal-600 mb-1">{message.sender}</div>
                  <div className="text-sm text-gray-600">{message.preview}</div>
                  <div className="text-xs text-gray-500 mt-1">{message.time}</div>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white p-5 text-center">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <div className="text-yellow-200 text-xl">🐄</div>
            <span className="text-xl font-bold">MilkCo</span>
          </div>
          <div className="flex gap-5">
            <a href="#" className="hover:text-green-400 transition-colors">About Us</a>
            <a href="#" className="hover:text-green-400 transition-colors">Contact</a>
            <a href="#" className="hover:text-green-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-green-400 transition-colors">Terms of Service</a>
          </div>
        </div>
        <div className="border-t border-gray-700 pt-4 text-sm opacity-80">
          © 2023 MilkCo. All rights reserved.
        </div>
      </footer>

      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 max-w-sm mx-4 shadow-2xl">
            <h3 className="text-xl font-semibold text-teal-600 mb-4 text-center">Logout</h3>
            <p className="text-gray-600 mb-6 text-center">Are you sure you want to logout from your account?</p>
            <div className="flex justify-center gap-4">
              <button 
                onClick={() => {
                  alert('Logout successful!');
                  setShowLogoutModal(false);
                }}
                className="px-6 py-3 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition-colors"
              >
                Yes, Logout
              </button>
              <button 
                onClick={() => setShowLogoutModal(false)}
                className="px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <div className="flex justify-between items-center mb-5 pb-4 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-teal-600">Send Message</h3>
              <button 
                onClick={() => {
                  setShowMessageModal(false);
                  setMessageText('');
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✖️
              </button>
            </div>
            <div onSubmit={handleSendMessage} className="space-y-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-2">To:</label>
                <input 
                  type="text" 
                  value={messageRecipient}
                  readOnly
                  className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-2">Message:</label>
                <textarea 
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type your message here..."
                  required
                  className="w-full p-3 border border-gray-300 rounded-lg h-32 resize-y"
                />
              </div>
              <button 
                onClick={handleSendMessage}
                className="w-full p-3 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 transition-colors"
              >
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MilkCoDashboard;