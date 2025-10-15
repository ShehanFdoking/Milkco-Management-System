// MilkCoDashboard.jsx
import React, { useEffect, useState } from "react";
import { Package, TrendingUp, Droplets } from "lucide-react";
import InventorySidebar from "../components/InventorySidebar";
import api from "../utils/api";

export default function InventoryDashboard() {
  const [items, setItems] = useState([]);

  // Fetch products from backend
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await api.get("/inventory/products");
        // Map products into dashboard items with icons & colors
        const mapped = response.data.map((p, idx) => ({
          id: p._id || idx,
          name: p.name,
          quantity: p.quantity,
          icon: idx % 3 === 0 ? Droplets : idx % 3 === 1 ? Package : TrendingUp,
          color: idx % 3 === 0 ? "bg-blue-500" : idx % 3 === 1 ? "bg-yellow-500" : "bg-green-500",
        }));
        setItems(mapped);
      } catch (err) {
        console.error("Error fetching dashboard items:", err);
      }
    };
    fetchProducts();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md">
        <InventorySidebar />
      </div>

      {/* Main content */}
      <div className="flex-1 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">MilkCo Dashboard</h1>
            <p className="text-gray-600">Real-time inventory tracking</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${item.color} p-3 rounded-lg`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    {/* <span className="text-sm font-medium text-gray-500">Item #{item.id}</span> */}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">{item.name}</h3>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-3xl font-bold text-gray-900">{item.quantity}</p>
                      <p className="text-sm text-gray-500">Units in stock</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Table */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Inventory Summary</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-4 text-gray-600 font-semibold">Product</th>
                    <th className="text-right py-3 px-4 text-gray-600 font-semibold">Quantity</th>
                    <th className="text-right py-3 px-4 text-gray-600 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="py-4 px-4 flex items-center gap-3">
                        <div className={`${item.color} p-2 rounded-lg`}>
                          {React.createElement(item.icon, {
                            className: "w-4 h-4 text-white",
                          })}
                        </div>
                        <span className="font-medium text-gray-800">{item.name}</span>
                      </td>
                      <td className="py-4 px-4 text-right text-gray-900 font-semibold">
                        {item.quantity}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            item.quantity > 200
                              ? "bg-green-100 text-green-700"
                              : item.quantity > 100
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {item.quantity > 200
                            ? "High"
                            : item.quantity > 100
                            ? "Medium"
                            : "Low"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 font-medium">Total Units:</span>
                <span className="text-2xl font-bold text-gray-900">
                  {items.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
