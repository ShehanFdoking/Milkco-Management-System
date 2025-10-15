import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Home,
  ClipboardList,
  ShoppingCart,
  Menu,
  X,
  LogOut
} from 'lucide-react';

const Inventory = () => {
  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Product form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [quantity, setQuantity] = useState(0);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // Sidebar items
  const sidebarItems = [
    { id: 'dashboard', icon: Home, label: 'Dashboard' },
    { id: 'orders', icon: ShoppingCart, label: 'Orders' },
    { id: 'products', icon: Package, label: 'Products' },
    { id: 'inventoryLogs', icon: ClipboardList, label: 'Inventory Logs' },
  ];

  const handleLeave = () => {
    alert('Leaving dashboard...');
  };

  const activeTabLabel =
    sidebarItems.find((item) => item.id === activeTab)?.label || 'Manager';

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Replace with your backend URL and port
      await axios.post('http://localhost:5000/api/inventory/products', { 
        name, 
        description, 
        image, 
        quantity 
      });
      alert('Product added successfully');
      setName('');
      setDescription('');
      setImage('');
      setQuantity(0);
      
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error adding product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* BACKDROP overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-white bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <div
        className={`fixed left-0 top-0 h-full w-64 bg-blue-900 transform transition-transform duration-300 ease-in-out z-40 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center px-6 border-b border-blue-600">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center">
                <img src="MilkCoLogo.png" alt="Logo" className="w-full h-full object-cover" />
              </div>
              <div>
                <h1 className="text-white font-bold text-lg">MilkCo</h1>
                <p className="text-white text-xs">Inventory Dashboard</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6">
            <p className="text-white font-semibold uppercase tracking-wider mb-3">Navigation</p>
            <ul className="space-y-2">
              {sidebarItems.map((item) => {
                const IconComponent = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => {
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                        activeTab === item.id
                          ? 'bg-blue-700 text-white'
                          : 'text-white hover:bg-blue-600 hover:text-white'
                      }`}
                    >
                      <IconComponent className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>

      {/* MAIN LAYOUT */}
      <div className="ml-0 lg:ml-64 min-h-screen">
        {/* HEADER */}
        <header className="h-16 flex items-center justify-between sticky top-0 z-30 bg-white border-b border-gray-200 px-6">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden text-gray-500 hover:text-gray-700"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <h2 className="text-lg font-semibold text-gray-800">{activeTabLabel}</h2>

          <button
            onClick={handleLeave}
            className="flex items-center space-x-2 px-3 py-2 text-black hover:bg-blue-100 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="font-medium">Leave</span>
          </button>
        </header>

        {/* MAIN CONTENT AREA */}
        <main className="p-6">
          {activeTab === 'products' ? (
            <div className="flex justify-center items-center p-6">
              <div className="w-full max-w-md bg-white rounded shadow p-6">
                <h2 className="text-2xl font-bold mb-4">Add New Product</h2>
                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                  <input
                    type="text"
                    placeholder="Product Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="border p-2 rounded"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="border p-2 rounded"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Image URL"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    className="border p-2 rounded"
                  />
                  <input
                    type="number"
                    placeholder="Quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="border p-2 rounded"
                    min="0"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                    disabled={loading}
                  >
                    {loading ? 'Adding...' : 'Add Product'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-800">
                {activeTabLabel} Content
              </h3>
              <p className="text-gray-600 mt-2">
                This is the {activeTabLabel.toLowerCase()} section. Replace this with actual content.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Inventory;
