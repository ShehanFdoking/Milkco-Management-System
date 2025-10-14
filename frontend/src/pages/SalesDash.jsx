import React, { useEffect, useState } from "react";
import axios from "axios";
import SalesSidebar from "../components/SalesSidebar";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const SalesDash = () => {
  const [orders, setOrders] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch Orders from Backend
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/orders/all");
        setOrders(res.data.orders);

        // Prepare chart data: total sales by shop
        const shopTotals = {};
        res.data.orders.forEach((order) => {
          if (!shopTotals[order.shopId]) {
            shopTotals[order.shopId] = order.totalAmount;
          } else {
            shopTotals[order.shopId] += order.totalAmount;
          }
        });

        // Convert to array format for Recharts
        const chartArr = Object.entries(shopTotals).map(
          ([shopId, totalAmount]) => ({
            shopId,
            totalAmount,
          })
        );

        // Sort by highest totalAmount
        chartArr.sort((a, b) => b.totalAmount - a.totalAmount);

        setChartData(chartArr);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching orders:", err);
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md">
        <SalesSidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8 overflow-y-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          Order Dashboard
        </h1>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-5 rounded-2xl shadow-md text-center">
            <h2 className="text-gray-600 font-semibold">Total Orders</h2>
            <p className="text-2xl font-bold text-blue-900">{orders.length}</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-md text-center">
            <h2 className="text-gray-600 font-semibold">Total Revenue</h2>
            <p className="text-2xl font-bold text-blue-900">
              Rs.{" "}
              {orders
                .reduce((sum, o) => sum + (o.totalAmount || 0), 0)
                .toFixed(2)}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-md text-center">
            <h2 className="text-gray-600 font-semibold">Unique Shops</h2>
            <p className="text-2xl font-bold text-blue-900">
              {[...new Set(orders.map((o) => o.shopId))].length}
            </p>
          </div>
        </div>

        {/* 📊 Chart Section */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">
            Total Sales by Shop
          </h2>
          {loading ? (
            <p className="text-center text-gray-500">Loading chart...</p>
          ) : chartData.length === 0 ? (
            <p className="text-center text-gray-500">No order data found.</p>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1e3a8a" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.4} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="shopId" />
                <YAxis />
                <Tooltip
                  formatter={(value) => [
                    `Rs. ${value.toFixed(2)}`,
                    "Total Sales",
                  ]}
                />
                <Bar
                  dataKey="totalAmount"
                  fill="url(#colorSales)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-2xl shadow-md p-6 mt-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">
            Recent Orders
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full border border-black">
              <thead className="bg-blue-900 text-white">
                <tr>
                  <th className="p-3 text-left">Order ID</th>
                  <th className="p-3 text-left">Shop ID</th>
                  <th className="p-3 text-left">Sales Rep ID</th>
                  <th className="p-3 text-left">Items</th>
                  <th className="p-3 text-left">Total Amount (LKR)</th>
                  <th className="p-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order._id}
                    className="border-t hover:bg-gray-50 transition-all"
                  >
                    <td className="p-3 font-medium text-gray-800">
                      {order.orderId}
                    </td>
                    <td className="p-3">{order.shopId}</td>
                    <td className="p-3">{order.salesRepId}</td>
                    <td className="p-3">
                      {order.items.map((i) => (
                        <span key={i.productId} className="text-black block">
                          {i.productId} × {i.quantity}
                        </span>
                      ))}
                    </td>
                    <td className="p-3 text-black">
                      Rs. {order.totalAmount.toFixed(2)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          order.status === "done"
                            ? "bg-green-100 text-green-700"
                            : order.status === "on-delivery"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesDash;