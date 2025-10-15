import React, { useState, useEffect } from 'react';
import { Clock, MapPin, Package, DollarSign, Check, X, Store, AlertCircle } from 'lucide-react';
import DelivarySidebar from "../components/DelivarySidebar";
import { deliveryService, authService } from "../utils/api";

const Availableorders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [grabbedOrder, setGrabbedOrder] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState("");

  // Fetch available orders on component mount
  useEffect(() => {
    fetchAvailableOrders();
  }, []);

  const fetchAvailableOrders = async () => {
    try {
      setLoading(true);
      const response = await deliveryService.getAvailableOrders();
      setOrders(response.data.orders || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching available orders:", err);
      setError("Failed to load available orders. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGrabOrder = (order) => {
    setGrabbedOrder(order);
  };

  const handleSubmitDelivery = async () => {
    if (grabbedOrder) {
      try {
        setLoading(true);
        await deliveryService.assignDelivery(grabbedOrder._id);
        // Remove the grabbed order from the list
        setOrders(orders.filter(order => order._id !== grabbedOrder._id));
        setGrabbedOrder(null);
        setDeliveryNote("");
        setError(null);
      } catch (err) {
        console.error("Error assigning delivery:", err);
        setError("Failed to assign delivery. Please try again.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCancelGrab = () => {
    setGrabbedOrder(null);
    setDeliveryNote("");
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 2,
      currencyDisplay: 'symbol'
    }).format(amount).replace('LKR', 'Rs.');
  };

  // Loading state
  if (loading && orders.length === 0) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <div className="w-64 bg-white shadow-md">
          <DelivarySidebar />
        </div>
        <div className="flex-1 ml-64 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-900 mx-auto"></div>
            <p className="mt-3 text-gray-600">Loading available orders...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 fixed h-full bg-white shadow-md">
        <DelivarySidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 ml-64 container mx-auto px-6 py-8">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 mr-2" />
              <span>{error}</span>
            </div>
            <button 
              onClick={fetchAvailableOrders}
              className="mt-2 text-sm underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Grabbed Order Section */}
        {grabbedOrder && (
          <div className="mb-8 bg-white rounded-lg shadow-lg border-l-4 border-green-500">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-green-600 flex items-center">
                  <Check className="w-6 h-6 mr-2" />
                  Order Grabbed - Ready for Delivery
                </h2>
                <button
                  onClick={handleCancelGrab}
                  className="text-red-500 hover:text-red-700 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-start">
                    <Store className="w-5 h-5 text-gray-500 mt-1 mr-3 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-gray-800">
                        {typeof grabbedOrder.shopId === 'object' 
                          ? grabbedOrder.shopId.name 
                          : `Shop #${grabbedOrder.shopId}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <Package className="w-5 h-5 text-gray-500 mr-3 flex-shrink-0" />
                    <div>
                      <p className="text-gray-800 font-medium">Order Items:</p>
                      <ul className="space-y-1 mt-1">
                        {grabbedOrder.items.map((item, index) => (
                          <li key={index} className="text-sm text-gray-600">
                            {typeof item.productId === 'object' 
                              ? item.productId.name 
                              : `Product #${item.productId}`} 
                            <span className="text-gray-500">
                              (Qty: {item.quantity})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <span className="text-green-600 font-bold text-lg">
                      {formatCurrency(grabbedOrder.totalAmount || 0)}
                    </span>
                  </div>

                  <div className="flex items-center">
                    <Clock className="w-5 h-5 text-gray-500 mr-3" />
                    <span className="text-gray-600">
                      Order date: {new Date(grabbedOrder.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Delivery Notes (optional)
                    </label>
                    <textarea
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Add any notes about this delivery..."
                      rows="3"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleSubmitDelivery}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-3 rounded-lg transition-colors duration-200 flex items-center justify-center text-sm"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <div className="animate-spin h-4 w-4 mr-2 border-2 border-white border-t-transparent rounded-full"></div>
                          Processing...
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4 mr-1" />
                          Accept Delivery
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Available Orders Section */}
        <div className="bg-white rounded-lg shadow-lg">
          <div className="bg-blue-900 p-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-white flex items-center">
              <Package className="w-6 h-6 mr-2 text-white" />
              Available Orders ({orders.length})
            </h2>
          </div>

          {orders.length === 0 ? (
            <div className="p-12 text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-500 mb-2">No Orders Available</h3>
              <p className="text-gray-400">Check back later for new delivery opportunities!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {orders.map((order) => (
                <div key={order._id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start">
                        <Store className="w-5 h-5 text-gray-500 mt-1 mr-3 flex-shrink-0" />
                        <div>
                          <h3 className="font-bold text-gray-800 text-lg">
                            {typeof order.shopId === 'object' 
                              ? order.shopId.name 
                              : `Shop #${order.shopId}`}
                          </h3>
                          <p className="text-gray-600 text-sm mt-1">
                            Order #{order.orderId || order._id.substring(0, 8)}
                          </p>
                        </div>
                      </div>

                      <div className="ml-8 space-y-2">
                        <p className="text-gray-700 font-medium">Order Items:</p>
                        <ul className="space-y-1">
                          {order.items.map((item, index) => (
                            <li key={index} className="flex items-center">
                              <Package className="w-4 h-4 text-gray-500 mr-2" />
                              <span className="text-gray-800">
                                {typeof item.productId === 'object' 
                                  ? item.productId.name 
                                  : `Product #${item.productId}`} 
                                <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-xs font-semibold ml-2">
                                  x{item.quantity}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="flex items-center mt-2">
                          <span className="text-green-600 font-bold text-lg">
                            {formatCurrency(order.totalAmount || 0)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => handleGrabOrder(order)}
                        disabled={grabbedOrder !== null || loading}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-2 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Grab Order
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Availableorders;
