// Import React and necessary hooks
import React, { useEffect, useState } from "react";

// Import custom components and services
import SalesSidebar from "../components/SalesSidebar";
import { salesRepService, authService, inventoryService } from "../utils/api";

// Import chart components from recharts
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// Main SalesRep Component
const SalesRep = () => {
  // State variables
  const [orders, setOrders] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState(null);
  const [todayStats, setTodayStats] = useState({
    orderCount: 0,
    totalSales: 0,
  });
  const [productDistribution, setProductDistribution] = useState([]);
  const [shopNames, setShopNames] = useState({});

  // Fetch data from backend on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Get current user
        const user = authService.getCurrentUser();
        setUserData(user);

        // Get order history - ensure we're getting populated data
        const ordersResponse = await salesRepService.getOrderHistory();
        // Add a request to fetch products for reference
        const productsResponse = await inventoryService.getProducts();
        const products = productsResponse.data?.products || productsResponse.data || [];
        
        const orderData = ordersResponse.data || [];
        setOrders(orderData);

        // Process today's stats
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayOrders = orderData.filter((order) => {
          const orderDate = new Date(order.createdAt);
          return orderDate >= today;
        });

        setTodayStats({
          orderCount: todayOrders.length,
          totalSales: todayOrders.reduce(
            (sum, order) => sum + (order.totalAmount || 0),
            0
          ),
        });

        // Prepare chart data: total sales by shop
        const shopTotals = {};
        orderData.forEach((order) => {
          // Get proper shop name
          const shopName =
            typeof order.shopId === "object" && order.shopId !== null
              ? order.shopId.name
              : order.shopId || "Unknown Shop";

          if (!shopTotals[shopName]) {
            shopTotals[shopName] = order.totalAmount || 0;
          } else {
            shopTotals[shopName] += order.totalAmount || 0;
          }
        });

        // Convert to array format for Recharts
        const chartArr = Object.entries(shopTotals).map(
          ([shopName, totalAmount]) => ({
            shopName,
            totalAmount,
          })
        );

        // Sort by highest totalAmount
        chartArr.sort((a, b) => b.totalAmount - a.totalAmount);
        setChartData(chartArr);

        // Generate product distribution data - improved product name resolution
        const productMap = {};

        orderData.forEach((order) => {
          order.items.forEach((item) => {
            // Better product name resolution
            let productName;
            if (typeof item.productId === "object" && item.productId !== null) {
              productName = item.productId.name;
            } else {
              // Try to find product name from products list
              const product = products.find(p => p._id === item.productId);
              productName = product ? product.name : `Product ${item.productId?.substring(0, 6) || "Unknown"}`;
            }

            if (productMap[productName]) {
              productMap[productName] += item.quantity;
            } else {
              productMap[productName] = item.quantity;
            }
          });
        });

        const productData = Object.entries(productMap)
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5); // Top 5 products

        setProductDistribution(productData);

        setError(null);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError("Failed to load dashboard data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch shop names by order ID
  useEffect(() => {
    const fetchShopNames = async () => {
      const namesMap = {};
      await Promise.all(
        orders.map(async (order) => {
          try {
            const name = await orderService.getShopNameByOrderId(order._id);
            namesMap[order._id] = name || "Unknown Shop";
          } catch {
            namesMap[order._id] = "Unknown Shop";
          }
        })
      );
      setShopNames(namesMap);
    };
    if (orders.length > 0) fetchShopNames();
  }, [orders]);

  // Format currency values
  const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 2,
      currencyDisplay: "symbol",
    })
      .format(value)
      .replace("LKR", "Rs.");
  };

  // Colors for pie chart
  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"];

  // Loading indicator
  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <div className="w-64">
          <SalesSidebar />
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-900 mx-auto"></div>
            <p className="mt-3 text-gray-600">Loading dashboard data...</p>
          </div>
        </div>
      </div>
    );
  }

  // Helper functions to ensure proper display of IDs and names
  const getOrderId = (order) => {
    return order.orderId || (order._id ? order._id.substring(0, 8) + "..." : "Unknown");
  };

  const getShopName = (shopId) => {
    if (typeof shopId === "object" && shopId !== null) {
      return shopId.name;
    }
    return shopId || "Unknown Shop";
  };

  const getProductName = (productId) => {
    if (typeof productId === "object" && productId !== null) {
      return productId.name || "Unknown Product";
    }
    return productId || "Unknown Product";
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64">
        <SalesSidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8 overflow-y-auto">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4">
            <p>{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="text-sm underline"
            >
              Retry
            </button>
          </div>
        )}

        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          Sales Dashboard
        </h1>
        <p className="text-gray-600 mb-6">
          Welcome back, {userData?.name || "Sales Representative"}!
        </p>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-5 rounded-lg shadow-md">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-gray-600 text-sm font-medium">
                  Total Orders
                </h2>
                <p className="text-2xl font-bold text-blue-900">
                  {orders.length}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-blue-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                  <path
                    fillRule="evenodd"
                    d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
            <p className="text-xs text-green-600 mt-2">
              {todayStats.orderCount} today
            </p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-md">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-gray-600 text-sm font-medium">
                  Total Revenue
                </h2>
                <p className="text-2xl font-bold text-blue-900">
                  {formatCurrency(
                    orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
                  )}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-green-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
            <p className="text-xs text-green-600 mt-2">
              {formatCurrency(todayStats.totalSales)} today
            </p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-md">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-gray-600 text-sm font-medium">Unique Shops</h2>
                <p className="text-2xl font-bold text-blue-900">
                  {[...new Set(orders.map((o) => (typeof o.shopId === "object" ? o.shopId._id : o.shopId)))]
                    .length}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-purple-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-md">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-gray-600 text-sm font-medium">
                  Avg. Order Value
                </h2>
                <p className="text-2xl font-bold text-blue-900">
                  {formatCurrency(
                    orders.length
                      ? orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0) /
                        orders.length
                      : 0
                  )}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-yellow-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 0l-2 2a1 1 0 101.414 1.414L8 10.414l1.293 1.293a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* 📊 Sales by Shop Chart */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-700">
              Sales by Shop
            </h2>
            {chartData.length === 0 ? (
              <p className="text-center text-gray-500 py-10">
                No order data found.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={chartData}
                  margin={{ top: 20, right: 20, left: 20, bottom: 60 }}
                >
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1e3a8a" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="shopName"
                    angle={-45}
                    textAnchor="end"
                    height={70}
                    interval={0}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value), "Total Sales"]}
                  />
                  <Bar
                    dataKey="totalAmount"
                    name="Sales"
                    fill="url(#colorSales)"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Product Distribution Pie Chart */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-700">
              Top Products
            </h2>
            {productDistribution.length === 0 ? (
              <p className="text-center text-gray-500 py-10">
                No product data found.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={productDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {productDistribution.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} units`, "Quantity"]} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-700">
              Recent Orders
            </h2>
            <a
              href="/orders"
              className="text-blue-600 text-sm hover:underline flex items-center"
            >
              View all orders
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 ml-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full border divide-y divide-gray-200">
              <thead className="bg-blue-900 text-white">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold">
                    Order ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">
                    Shop Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">
                    Items
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">
                    Total Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.slice(0, 5).map((order) => (
                  <tr
                    key={order._id}
                    className="hover:bg-gray-50 transition-all"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">
                      {getOrderId(order)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {getShopName(order.shopId)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {order.items.length}{" "}
                      {order.items.length === 1 ? "item" : "items"}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      {formatCurrency(order.totalAmount || 0)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          order.status === "delivered"
                            ? "bg-green-100 text-green-700"
                            : order.status === "pending"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {order.status || "pending"}
                      </span>
                    </td>
                  </tr>
                ))}

                {orders.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                      No orders found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// Export component
export default SalesRep;
