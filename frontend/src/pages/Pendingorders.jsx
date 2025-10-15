// PendingOrders.jsx
import React, { useState, useEffect } from "react";
import api from '../utils/api';
import { CheckCircle, XCircle, Search } from "lucide-react";
import InventorySidebar from "../components/InventorySidebar";

const Pendingorders = () => {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Add states for related data
  const [shops, setShops] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [salesRepNames, setSalesRepNames] = useState({});

  // Fetch all necessary data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch orders, products and shops in parallel
        const [ordersResponse, productsResponse, shopsResponse] = await Promise.all([
          api.get('/inventory/orders'),
          api.get('/products'),
          api.get('/shops/all')
        ]);
        
        // Try to fetch users if you have access (might need to adjust endpoint)
        let usersData = [];
        try {
          const usersResponse = await api.get('/admin/users');
          usersData = usersResponse.data.users || [];
        } catch (err) {
          console.log('Could not fetch users, will display IDs instead');
        }

        // Filter only placed orders
        const placedOrders = ordersResponse.data.filter(order => order.status === 'placed');
        
        // Set all data
        setPendingOrders(placedOrders);
        setProducts(productsResponse.data);
        setShops(shopsResponse.data.shops || []);
        setUsers(usersData);
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch sales rep names for pending orders
  useEffect(() => {
    const fetchSalesRepNames = async () => {
      const namesMap = {};
      await Promise.all(
        pendingOrders.map(async (order) => {
          try {
            const response = await api.get(`/orders/salesrep-name/${order._id}`);
            namesMap[order._id] = response.data.salesRepName || "Unknown Rep";
          } catch {
            namesMap[order._id] = "Unknown Rep";
          }
        })
      );
      setSalesRepNames(namesMap);
    };

    if (pendingOrders.length > 0) {
      fetchSalesRepNames();
    }
  }, [pendingOrders]);

  // Helper functions to get names from IDs
  const getShopName = (shopId) => {
    if (typeof shopId === "object" && shopId !== null) {
      return shopId.name || "Unknown Shop";
    }
    const shop = shops.find(s => s._id === shopId);
    return shop ? shop.name : shopId;
  };

  const getSalesRepName = (salesRepId) => {
    if (typeof salesRepId === "object" && salesRepId !== null) {
      return salesRepId.name || "Unknown Rep";
    }
    // fallback: try to find in users array
    const user = users.find(u => u._id === salesRepId);
    return user ? user.name : salesRepId;
  };

  const getProductName = (productId) => {
    if (typeof productId === "object" && productId !== null) {
      return productId.name || "Unknown Product";
    }
    const product = products.find(p => p._id === productId);
    return product ? product.name : productId;
  };

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      await api.put(`/inventory/orders/${id}/accept`);
      const updatedOrders = pendingOrders.filter(order => order._id !== id);
      setPendingOrders(updatedOrders);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReject = async (id) => {
    try {
      await api.put(`/inventory/orders/${id}/reject`);
      const updatedOrders = pendingOrders.filter(order => order._id !== id);
      setPendingOrders(updatedOrders);
    } catch (err) {
      setError(err.message);
    }
  };

  // Filter orders based on search query
  const filteredOrders = pendingOrders.filter((order) => {
    const searchLower = searchQuery.toLowerCase();
    return order.orderId?.toLowerCase().includes(searchLower) || 
           getShopName(order.shopId).toLowerCase().includes(searchLower) ||
           getSalesRepName(order.salesRepId).toLowerCase().includes(searchLower);
  });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="flex min-h-screen bg-gray-100">
      <div className="w-64">
        <InventorySidebar />
      </div>
      
      <div className="flex-1 p-6">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">Pending Orders</h3>
            <div className="relative w-1/3">
              <input
                type="text"
                placeholder="Search by Order ID, Shop, or Sales Rep..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border rounded px-3 py-2 pl-9"
              />
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full bg-white">
              <thead className="bg-blue-900 text-white">
                <tr>
                  <th className="px-6 py-3">Order ID</th>
                  <th className="px-6 py-3">Shop</th>
                  <th className="px-6 py-3">Sales Rep</th>
                  <th className="px-6 py-3">Items</th>
                  <th className="px-6 py-3">Total Price</th>
                  <th className="px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order._id} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-4">{order.orderId || order._id.substring(0,8)}</td>
                    <td className="px-6 py-4">{getShopName(order.shopId)}</td>
                    <td className="px-6 py-4">{salesRepNames[order._id] || "Loading..."}</td>
                    <td className="px-6 py-4">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="text-sm mb-1 border-b pb-1 last:border-b-0">
                          <strong>{getProductName(item.productId)}</strong><br />
                          Quantity: {item.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="px-6 py-4">Rs. {order.totalAmount?.toFixed(2)}</td>
                    <td className="px-6 py-4 space-x-2">
                      <button
                        onClick={() => handleStatusUpdate(order._id, 'accepted')}
                        className="p-1 rounded text-green-600 hover:text-green-800 hover:bg-green-100"
                        title="Accept Order"
                      >
                        <CheckCircle className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleReject(order._id)}
                        className="p-1 rounded text-red-600 hover:text-red-800 hover:bg-red-100"
                        title="Reject Order"
                      >
                        <XCircle className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredOrders.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                No pending orders found
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pendingorders;