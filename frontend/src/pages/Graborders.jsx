import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Package,
  DollarSign,
  CheckCircle,
  XCircle,
  Store,
  Calendar,
  AlertCircle,
  Loader
} from 'lucide-react';
import DelivarySidebar from '../components/DelivarySidebar';
import { deliveryService } from "../utils/api";

const Graborders = () => {
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [actionType, setActionType] = useState('');
  const navigate = useNavigate();

  // Fetch assigned orders on component mount
  useEffect(() => {
    fetchAssignedOrders();
  }, []);

  const fetchAssignedOrders = async () => {
    try {
      setLoading(true);
      const response = await deliveryService.getAssignedOrders();
      const orders = response.data.orders || [];
      
      setAssignedOrders(orders);
      
      // Set the first order as current if available
      if (orders.length > 0) {
        setCurrentOrder(orders[0]);
      }
      
      setError(null);
    } catch (err) {
      console.error("Error fetching assigned orders:", err);
      setError("Failed to load assigned orders. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOrder = () => {
    setActionType('complete');
    setShowConfirmDialog(true);
  };

  const handleCancelOrder = () => {
    setActionType('cancel');
    setShowConfirmDialog(true);
  };

  const confirmAction = async () => {
    if (!currentOrder) return;
    
    setLoading(true);
    
    try {
      if (actionType === 'complete') {
        // Mark order as delivered
        await deliveryService.markDelivered(currentOrder._id, deliveryNote);
        
        // Get next order if available
        const nextOrders = assignedOrders.filter(order => order._id !== currentOrder._id);
        setAssignedOrders(nextOrders);
        
        if (nextOrders.length > 0) {
          setCurrentOrder(nextOrders[0]);
        } else {
          setCurrentOrder(null);
        }
        
      } else if (actionType === 'cancel') {
        // We'll just remove it from assigned orders for now
        // In a real app, you'd have an API call to cancel the delivery
        setAssignedOrders(assignedOrders.filter(order => order._id !== currentOrder._id));
        
        if (assignedOrders.length > 1) {
          setCurrentOrder(assignedOrders.find(order => order._id !== currentOrder._id));
        } else {
          setCurrentOrder(null);
        }
      }
      
      setError(null);
    } catch (err) {
      console.error("Error processing order action:", err);
      setError(`Failed to ${actionType} order. Please try again.`);
    } finally {
      setLoading(false);
      setShowConfirmDialog(false);
      setActionType('');
      setDeliveryNote("");
    }
  };

  const cancelAction = () => {
    setShowConfirmDialog(false);
    setActionType('');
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
  if (loading && assignedOrders.length === 0) {
    return (
      <div className="min-h-screen flex">
        <div className="w-64 bg-white shadow-md fixed h-full">
          <DelivarySidebar />
        </div>
        <div className="flex-1 ml-64 bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <Loader className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
            <p className="mt-4 text-gray-600">Loading assigned orders...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!currentOrder) {
    return (
      <div className="min-h-screen flex">
        <div className="w-64 bg-white shadow-md fixed h-full">
          <DelivarySidebar />
        </div>
        <div className="flex-1 ml-64 bg-gray-50 flex items-center justify-center">
          <div className="text-center max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
            {error && (
              <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md">
                <div className="flex items-center">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  <span>{error}</span>
                </div>
                <button 
                  onClick={fetchAssignedOrders}
                  className="mt-2 text-sm underline"
                >
                  Try again
                </button>
              </div>
            )}
            
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-600 mb-2">
              No Active Orders
            </h2>
            <p className="text-gray-500 mb-6">
              You don&apos;t have any grabbed orders at the moment.
            </p>
            
            <button
              onClick={() => navigate('/availableorders')}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg"
            >
              Browse Available Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md fixed h-full">
        <DelivarySidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 ml-64 bg-gray-50 p-6 overflow-y-auto">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 mr-2" />
              <span>{error}</span>
            </div>
            <button 
              onClick={fetchAssignedOrders}
              className="mt-2 text-sm underline"
            >
              Try again
            </button>
          </div>
        )}
        
        {/* Status Header */}
        <div className="bg-blue-900 text-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center">
                <Package className="w-6 h-6 mr-2" />
                Current Order Status
              </h1>
              <p className="mt-1 text-white">
                Order #{currentOrder.orderId || currentOrder._id.substring(0, 8)}
              </p>
            </div>
            <div className="text-right">
              <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center justify-center">
                In Progress
              </div>

              <p className="text-white text-sm mt-1">
                Assigned at{' '}
                {new Date(currentOrder.deliveryInfo?.assignedAt || currentOrder.updatedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        </div>

        {/* Order Details & Actions */}
        <div className="bg-white rounded-lg shadow-lg mb-6">
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <Store className="w-5 h-5 mr-2 text-blue-600" />
              Order Details
            </h2>

            <div className="space-y-6">
              {/* Shop Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <Store className="w-4 h-4 mr-2" />
                  Shop Information
                </h3>
                <p className="font-bold text-lg text-gray-900">
                  {typeof currentOrder.shopId === 'object' 
                    ? currentOrder.shopId.name 
                    : `Shop #${currentOrder.shopId}`}
                </p>
              </div>

              {/* Product Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <Package className="w-4 h-4 mr-2" />
                  Product Details
                </h3>
                
                <ul className="space-y-2">
                  {currentOrder.items.map((item, index) => (
                    <li key={index} className="flex justify-between items-center border-b border-gray-100 pb-2">
                      <div className="flex items-center">
                        <Package className="w-4 h-4 text-gray-400 mr-2" />
                        <span className="text-gray-800">
                          {typeof item.productId === 'object' 
                            ? item.productId.name 
                            : `Product #${item.productId}`}
                        </span>
                      </div>
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-semibold">
                        x{item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
                
                <div className="flex items-center justify-between mt-4 pt-2 border-t border-gray-200">
                  <span className="text-gray-600 font-medium">Total Amount:</span>
                  <span className="text-green-600 font-bold text-lg flex items-center">
                    {formatCurrency(currentOrder.totalAmount || 0)}
                  </span>
                </div>
              </div>

              {/* Delivery Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  Order Information
                </h3>
                <p className="text-gray-600 flex items-center">
                  <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                  Created: {new Date(currentOrder.createdAt).toLocaleDateString()}
                </p>
                <p className="text-gray-600 flex items-center mt-2">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  Created by: {typeof currentOrder.salesRepId === 'object' 
                    ? currentOrder.salesRepId.name 
                    : `Sales Rep #${currentOrder.salesRepId}`}
                </p>
              </div>

              {/* Delivery Notes */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-semibold text-blue-800 mb-3 flex items-center">
                  <FileText className="w-4 h-4 mr-2" />
                  Delivery Notes
                </h3>
                
                <textarea
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="Add any notes about this delivery (optional)..."
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows="3"
                ></textarea>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-bold text-gray-800 mb-4">
                Order Actions
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  onClick={handleCompleteOrder}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-lg flex items-center justify-center text-lg transition"
                  disabled={loading}
                >
                  {loading && actionType === 'complete' ? (
                    <>
                      <div className="animate-spin h-5 w-5 mr-2 border-2 border-white border-t-transparent rounded-full"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-6 h-6 mr-2" />
                      Complete Order
                    </>
                  )}
                </button>
                {/* <button
                  onClick={handleCancelOrder}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-6 rounded-lg flex items-center justify-center text-lg transition"
                  disabled={loading}
                >
                  {loading && actionType === 'cancel' ? (
                    <>
                      <div className="animate-spin h-5 w-5 mr-2 border-2 border-white border-t-transparent rounded-full"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <XCircle className="w-6 h-6 mr-2" />
                      Cancel Order
                    </>
                  )}
                </button> */}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              {actionType === 'complete'
                ? 'Complete Order?'
                : 'Cancel Order?'}
            </h3>
            <p className="text-gray-600 mb-6">
              {actionType === 'complete'
                ? 'Are you sure you want to mark this order as completed? This action cannot be undone.'
                : 'Are you sure you want to cancel this order? This will remove it from your active deliveries.'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={cancelAction}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium py-2 px-4 rounded-lg"
                disabled={loading}
              >
                No, Keep Order
              </button>
              <button
                onClick={confirmAction}
                className={`flex-1 font-medium py-2 px-4 rounded-lg text-white ${
                  actionType === 'complete'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="animate-spin h-4 w-4 mx-auto border-2 border-white border-t-transparent rounded-full"></div>
                  </>
                ) : (
                  actionType === 'complete' ? 'Yes, Complete' : 'Yes, Cancel'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Add this missing component if needed
const FileText = ({ className }) => {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
      <polyline points="14 2 14 8 20 8"></polyline>
      <line x1="16" y1="13" x2="8" y2="13"></line>
      <line x1="16" y1="17" x2="8" y2="17"></line>
      <polyline points="10 9 9 9 8 9"></polyline>
    </svg>
  );
};

export default Graborders;
