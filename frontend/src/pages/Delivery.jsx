import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { deliveryService, authService } from "../utils/api";
import DelivarySidebar from "../components/DelivarySidebar";

const Delivery = () => {
  const [availableOrders, setAvailableOrders] = useState([]);
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    available: 0,
    assigned: 0,
    delivered: 0,
    todayDeliveries: 0
  });
  const [userData, setUserData] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("");
  const [activeSection, setActiveSection] = useState("dashboard");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();

  // Fetch user data and orders
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setUserData(authService.getCurrentUser());
        
        // Fetch all types of orders
        const availableResponse = await deliveryService.getAvailableOrders();
        const assignedResponse = await deliveryService.getAssignedOrders();
        const historyResponse = await deliveryService.getDeliveryHistory();
        
        setAvailableOrders(availableResponse.data.orders || []);
        setAssignedOrders(assignedResponse.data.orders || []);
        setDeliveredOrders(historyResponse.data.orders || []);
        
        // Calculate stats
        const todayDeliveries = (historyResponse.data.orders || []).filter(order => {
          const deliveredDate = new Date(order.deliveryInfo.deliveredAt);
          const today = new Date();
          return deliveredDate.setHours(0, 0, 0, 0) === today.setHours(0, 0, 0, 0);
        }).length;
        
        setStats({
          available: availableResponse.data.count || 0,
          assigned: assignedResponse.data.count || 0,
          delivered: historyResponse.data.count || 0,
          todayDeliveries
        });
        
        setLoading(false);
      } catch (err) {
        console.error("Error fetching delivery data:", err);
        setError("Failed to load delivery data. Please try again.");
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
  
  // Handle assigning an order to delivery staff
  const handleAssignDelivery = async (orderId) => {
    try {
      setLoading(true);
      await deliveryService.assignDelivery(orderId);
      
      // Refresh data after assignment
      const availableResponse = await deliveryService.getAvailableOrders();
      const assignedResponse = await deliveryService.getAssignedOrders();
      
      setAvailableOrders(availableResponse.data.orders || []);
      setAssignedOrders(assignedResponse.data.orders || []);
      
      setStats(prev => ({
        ...prev,
        available: availableResponse.data.count || 0,
        assigned: assignedResponse.data.count || 0
      }));
      
      setLoading(false);
      setShowModal(false);
    } catch (err) {
      console.error("Error assigning order:", err);
      setError("Failed to assign order. Please try again.");
      setLoading(false);
    }
  };
  
  // Handle marking an order as delivered
  const handleMarkDelivered = async (orderId) => {
    try {
      setLoading(true);
      await deliveryService.markDelivered(orderId, deliveryNote);
      
      // Refresh data after delivery completion
      const assignedResponse = await deliveryService.getAssignedOrders();
      const historyResponse = await deliveryService.getDeliveryHistory();
      
      setAssignedOrders(assignedResponse.data.orders || []);
      setDeliveredOrders(historyResponse.data.orders || []);
      
      const todayDeliveries = (historyResponse.data.orders || []).filter(order => {
        const deliveredDate = new Date(order.deliveryInfo.deliveredAt);
        const today = new Date();
        return deliveredDate.setHours(0, 0, 0, 0) === today.setHours(0, 0, 0, 0);
      }).length;
      
      setStats(prev => ({
        ...prev,
        assigned: assignedResponse.data.count || 0,
        delivered: historyResponse.data.count || 0,
        todayDeliveries
      }));
      
      setLoading(false);
      setDeliveryNote("");
      setShowModal(false);
    } catch (err) {
      console.error("Error marking order as delivered:", err);
      setError("Failed to complete delivery. Please try again.");
      setLoading(false);
    }
  };
  
  // Open modal for order actions
  const openModal = (type, order) => {
    setSelectedOrder(order);
    setModalType(type);
    setShowModal(true);
  };

  // Format date to readable string
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };
  
  // Handle logout
  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };
  
  // Loading indicator
  if (loading && !availableOrders.length && !assignedOrders.length && !deliveredOrders.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-600 border-opacity-50 mx-auto mb-4"></div>
          <p className="text-blue-600 font-medium">Loading dashboard data...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0">
        <DelivarySidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <h1 className="text-2xl font-bold text-gray-900">Delivery Dashboard</h1>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">
                  {userData?.name ? `Welcome, ${userData.name}` : 'Welcome'}
                </span>
                <button 
                  onClick={() => setShowLogoutModal(true)}
                  className="p-2 rounded-full hover:bg-gray-200"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
          <div className="max-w-7xl mx-auto">
            {/* Navigation Tabs */}
            <div className="flex border-b border-gray-200 mb-6 bg-white rounded-t-lg shadow-sm">
              <button 
                onClick={() => setActiveSection("dashboard")}
                className={`px-6 py-3 font-medium text-sm focus:outline-none ${
                  activeSection === "dashboard" 
                    ? "border-b-2 border-blue-600 text-blue-600" 
                    : "text-gray-500 hover:text-blue-600"
                }`}
              >
                Dashboard
              </button>
              <button 
                onClick={() => setActiveSection("available")}
                className={`px-6 py-3 font-medium text-sm focus:outline-none ${
                  activeSection === "available" 
                    ? "border-b-2 border-blue-600 text-blue-600" 
                    : "text-gray-500 hover:text-blue-600"
                }`}
              >
                Available Orders
              </button>
              <button 
                onClick={() => setActiveSection("assigned")}
                className={`px-6 py-3 font-medium text-sm focus:outline-none ${
                  activeSection === "assigned" 
                    ? "border-b-2 border-blue-600 text-blue-600" 
                    : "text-gray-500 hover:text-blue-600"
                }`}
              >
                My Deliveries
              </button>
              <button 
                onClick={() => setActiveSection("history")}
                className={`px-6 py-3 font-medium text-sm focus:outline-none ${
                  activeSection === "history" 
                    ? "border-b-2 border-blue-600 text-blue-600" 
                    : "text-gray-500 hover:text-blue-600"
                }`}
              >
                History
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded">
                <p>{error}</p>
                <button 
                  onClick={() => setError(null)}
                  className="text-sm underline mt-1"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Dashboard Section */}
            {activeSection === "dashboard" && (
              <>
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                  <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500 hover:shadow-lg transition-shadow">
                    <div className="flex items-center">
                      <div className="p-3 rounded-full bg-blue-100 text-blue-600 mr-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Available Orders</p>
                        <p className="text-2xl font-bold">{stats.available}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-orange-500 hover:shadow-lg transition-shadow">
                    <div className="flex items-center">
                      <div className="p-3 rounded-full bg-orange-100 text-orange-600 mr-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Pending Deliveries</p>
                        <p className="text-2xl font-bold">{stats.assigned}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500 hover:shadow-lg transition-shadow">
                    <div className="flex items-center">
                      <div className="p-3 rounded-full bg-green-100 text-green-600 mr-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Today's Deliveries</p>
                        <p className="text-2xl font-bold">{stats.todayDeliveries}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-500 hover:shadow-lg transition-shadow">
                    <div className="flex items-center">
                      <div className="p-3 rounded-full bg-purple-100 text-purple-600 mr-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Total Deliveries</p>
                        <p className="text-2xl font-bold">{stats.delivered}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-white rounded-xl shadow-md p-6 mb-8">
                  <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
                  <div className="space-y-4">
                    {assignedOrders.slice(0, 2).map(order => (
                      <div key={order._id} className="flex items-start p-4 border border-gray-100 rounded-lg">
                        <div className="p-3 bg-orange-100 text-orange-600 rounded-full mr-4">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between">
                            <h3 className="font-medium">Order #{order.orderId}</h3>
                            <span className="text-sm text-gray-500">{formatDate(order.deliveryInfo?.assignedAt || order.createdAt)}</span>
                          </div>
                          <p className="text-sm text-gray-600">Assigned for delivery</p>
                          <button 
                            onClick={() => openModal("deliver", order)}
                            className="mt-2 text-xs bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded"
                          >
                            Complete Delivery
                          </button>
                        </div>
                      </div>
                    ))}

                    {deliveredOrders.slice(0, 2).map(order => (
                      <div key={order._id} className="flex items-start p-4 border border-gray-100 rounded-lg">
                        <div className="p-3 bg-green-100 text-green-600 rounded-full mr-4">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between">
                            <h3 className="font-medium">Order #{order.orderId}</h3>
                            <span className="text-sm text-gray-500">{formatDate(order.deliveryInfo?.deliveredAt)}</span>
                          </div>
                          <p className="text-sm text-gray-600">Delivered successfully</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-center">
                    <button
                      onClick={() => setActiveSection("assigned")}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      View All Assigned Orders →
                    </button>
                  </div>
                </div>

                {/* Orders Ready for Pickup */}
                <div className="bg-white rounded-xl shadow-md p-6">
                  <h2 className="text-xl font-semibold mb-4">Orders Ready for Pickup</h2>
                  {availableOrders.length > 0 ? (
                    <div className="space-y-4">
                      {availableOrders.slice(0, 3).map(order => (
                        <div key={order._id} className="flex items-start p-4 border border-gray-100 rounded-lg">
                          <div className="p-3 bg-blue-100 text-blue-600 rounded-full mr-4">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                            </svg>
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between">
                              <h3 className="font-medium">Order #{order.orderId}</h3>
                              <span className="text-sm text-gray-500">{formatDate(order.createdAt)}</span>
                            </div>
                            <p className="text-sm text-gray-600">
                              {order.items.length} items | By {order.salesRepId?.name || 'Sales Rep'}
                            </p>
                            <button 
                              onClick={() => openModal("assign", order)}
                              className="mt-2 text-xs bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded"
                            >
                              Pick Up Order
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-gray-500">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                      </svg>
                      <p>No orders available for pickup right now</p>
                    </div>
                  )}
                  <div className="mt-4 text-center">
                    <button
                      onClick={() => setActiveSection("available")}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      View All Available Orders →
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Available Orders Section */}
            {activeSection === "available" && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold">Available Orders for Delivery</h2>
                  <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full">
                    {availableOrders.length} Orders
                  </span>
                </div>
                
                {availableOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                      <thead>
                        <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                          <th className="py-3 px-6 text-left">Order ID</th>
                          <th className="py-3 px-6 text-left">Sales Rep</th>
                          <th className="py-3 px-6 text-left">Items</th>
                          <th className="py-3 px-6 text-center">Date</th>
                          <th className="py-3 px-6 text-center">Status</th>
                          <th className="py-3 px-6 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-gray-600 text-sm">
                        {availableOrders.map(order => (
                          <tr key={order._id} className="border-b border-gray-200 hover:bg-gray-50">
                            <td className="py-3 px-6 text-left">
                              #{order.orderId}
                            </td>
                            <td className="py-3 px-6 text-left">
                              {order.salesRepId?.name || 'N/A'}
                            </td>
                            <td className="py-3 px-6 text-left">
                              {order.items.length} items
                            </td>
                            <td className="py-3 px-6 text-center">
                              {formatDate(order.createdAt)}
                            </td>
                            <td className="py-3 px-6 text-center">
                              <span className="bg-yellow-100 text-yellow-800 py-1 px-3 rounded-full text-xs">
                                Ready for Pickup
                              </span>
                            </td>
                            <td className="py-3 px-6 text-center">
                              <button 
                                onClick={() => openModal("assign", order)}
                                className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded text-xs"
                              >
                                Assign to Me
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-10 text-gray-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                    </svg>
                    <p>No orders available for delivery at the moment</p>
                  </div>
                )}
              </div>
            )}

            {/* Assigned Orders Section */}
            {activeSection === "assigned" && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold">My Assigned Deliveries</h2>
                  <span className="bg-orange-100 text-orange-800 text-xs font-semibold px-3 py-1 rounded-full">
                    {assignedOrders.length} Deliveries
                  </span>
                </div>
                
                {assignedOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                      <thead>
                        <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                          <th className="py-3 px-6 text-left">Order ID</th>
                          <th className="py-3 px-6 text-left">Sales Rep</th>
                          <th className="py-3 px-6 text-left">Items</th>
                          <th className="py-3 px-6 text-center">Assigned At</th>
                          <th className="py-3 px-6 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-gray-600 text-sm">
                        {assignedOrders.map(order => (
                          <tr key={order._id} className="border-b border-gray-200 hover:bg-gray-50">
                            <td className="py-3 px-6 text-left">
                              #{order.orderId}
                            </td>
                            <td className="py-3 px-6 text-left">
                              {order.salesRepId?.name || 'N/A'}
                            </td>
                            <td className="py-3 px-6 text-left">
                              {order.items.map(item => (
                                <div key={item._id} className="text-xs">
                                  {item.productId?.name} x{item.quantity}
                                </div>
                              ))}
                            </td>
                            <td className="py-3 px-6 text-center">
                              {formatDate(order.deliveryInfo?.assignedAt)}
                            </td>
                            <td className="py-3 px-6 text-center">
                              <button 
                                onClick={() => openModal("deliver", order)}
                                className="bg-green-500 hover:bg-green-600 text-white py-1 px-3 rounded text-xs"
                              >
                                Mark Delivered
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-10 text-gray-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p>You don't have any orders assigned for delivery</p>
                    <button 
                      onClick={() => setActiveSection("available")}
                      className="mt-4 text-sm text-blue-600 hover:text-blue-800"
                    >
                      Browse Available Orders
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Delivery History Section */}
            {activeSection === "history" && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold">Delivery History</h2>
                  <span className="bg-green-100 text-green-800 text-xs font-semibold px-3 py-1 rounded-full">
                    {deliveredOrders.length} Completed
                  </span>
                </div>
                
                {deliveredOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                      <thead>
                        <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                          <th className="py-3 px-6 text-left">Order ID</th>
                          <th className="py-3 px-6 text-left">Sales Rep</th>
                          <th className="py-3 px-6 text-left">Items</th>
                          <th className="py-3 px-6 text-center">Delivered At</th>
                          <th className="py-3 px-6 text-left">Delivery Notes</th>
                        </tr>
                      </thead>
                      <tbody className="text-gray-600 text-sm">
                        {deliveredOrders.map(order => (
                          <tr key={order._id} className="border-b border-gray-200 hover:bg-gray-50">
                            <td className="py-3 px-6 text-left">
                              #{order.orderId}
                            </td>
                            <td className="py-3 px-6 text-left">
                              {order.salesRepId?.name || 'N/A'}
                            </td>
                            <td className="py-3 px-6 text-left">
                              {order.items.length} items
                            </td>
                            <td className="py-3 px-6 text-center">
                              {formatDate(order.deliveryInfo?.deliveredAt)}
                            </td>
                            <td className="py-3 px-6 text-left">
                              {order.deliveryInfo?.deliveryNotes || 'No notes provided'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-10 text-gray-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p>No delivery history found</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 p-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <p className="text-sm text-gray-500">
                © {new Date().getFullYear()} MilkCo Management System
              </p>
              <p className="text-sm text-gray-500 mt-2 md:mt-0">
                Delivery Management Dashboard
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Assign Order Modal */}
      {showModal && modalType === "assign" && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Confirm Order Pickup</h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="mb-6">
              <p className="mb-4">Are you sure you want to pick up this order for delivery?</p>
              
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-4">
                <div className="mb-2">
                  <span className="font-semibold">Order:</span> #{selectedOrder.orderId}
                </div>
                <div className="mb-2">
                  <span className="font-semibold">Items:</span> {selectedOrder.items.length}
                </div>
                <div className="mb-2">
                  <span className="font-semibold">Sales Rep:</span> {selectedOrder.salesRepId?.name || 'N/A'}
                </div>
                <div>
                  <span className="font-semibold">Created:</span> {formatDate(selectedOrder.createdAt)}
                </div>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleAssignDelivery(selectedOrder._id)}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-blue-400"
              >
                {loading ? "Processing..." : "Confirm Pickup"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark Delivered Modal */}
      {showModal && modalType === "deliver" && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Complete Delivery</h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="mb-6">
              <p className="mb-4">Please confirm that the order has been delivered to the customer.</p>
              
              <div className="bg-green-50 border border-green-100 rounded-lg p-4 mb-4">
                <div className="mb-2">
                  <span className="font-semibold">Order:</span> #{selectedOrder.orderId}
                </div>
                <div className="mb-2">
                  <span className="font-semibold">Items:</span> {selectedOrder.items.length}
                </div>
                <div className="mb-2">
                  <span className="font-semibold">Sales Rep:</span> {selectedOrder.salesRepId?.name || 'N/A'}
                </div>
                <div>
                  <span className="font-semibold">Pickup Time:</span> {formatDate(selectedOrder.deliveryInfo?.assignedAt)}
                </div>
              </div>
              
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="deliveryNote">
                  Delivery Notes (optional)
                </label>
                <textarea
                  id="deliveryNote"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="Enter any notes about the delivery..."
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows="3"
                ></textarea>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleMarkDelivered(selectedOrder._id)}
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-green-400"
              >
                {loading ? "Processing..." : "Mark as Delivered"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Logout Confirmation</h3>
            <p className="mb-6">Are you sure you want to logout from the system?</p>
            
            <div className="flex justify-end space-x-3">
              <button 
                onClick={() => setShowLogoutModal(false)}
                className="px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleLogout}
                className="px-6 py-3 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition-colors"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Delivery;
