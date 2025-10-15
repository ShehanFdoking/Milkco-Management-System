// InventoryLog.jsx
import React, { useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import InventorySidebar from "../components/InventorySidebar";
import { inventoryService, inventoryLogService, authService } from "../utils/api";

const InventoryLog = () => {
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("history");
  const [showForm, setShowForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState(0);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Fetch products and logs from backend on mount
  useEffect(() => {
    fetchProducts();
    fetchLogs();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await inventoryService.getProducts();
      const productsData = response.data?.products || response.data || [];
      setProducts(Array.isArray(productsData) ? productsData : []);
    } catch (error) {
      setProducts([]);
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await inventoryLogService.getLogs();
      setLogs(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setLogs([]);
    }
    setLoading(false);
  };

  const openForm = () => {
    setSelectedProduct("");
    setQuantity(0);
    setErrors({});
    setShowForm(true);
    setActiveTab("add");
  };

  const handleCancel = () => {
    setSelectedProduct("");
    setQuantity(0);
    setErrors({});
    setShowForm(false);
    setActiveTab("history");
  };

  const validateForm = () => {
    const newErrors = {};
    if (!selectedProduct) newErrors.product = "Select a product";
    if (quantity <= 0) newErrors.quantity = "Quantity must be greater than 0";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setLoading(true);

    // Find selected product for remaining quantity
    const product = products.find((p) => p._id === selectedProduct);
    if (!product) return;

    // Get current user for managerId
    const user = authService.getCurrentUser();

    // Prepare log data
    const logData = {
      productId: selectedProduct,
      addedQuantity: Number(quantity),
      remainingQuantity: (product.quantity || 0) + Number(quantity),
      managerId: user?.id,
    };

    try {
      await inventoryLogService.addLog(logData);
      fetchProducts(); // Refresh product quantities
      fetchLogs();     // Refresh logs
      handleCancel();
    } catch (error) {
      setErrors({ submit: "Failed to add log. Try again." });
    }
    setLoading(false);
  };

  const handleDeleteLog = async (logId) => {
    if (!window.confirm("Are you sure you want to delete this log?")) return;
    setLoading(true);
    try {
      await inventoryLogService.deleteLog(logId);
      fetchLogs();
    } catch (error) {
      // Optionally show error
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md">
        <InventorySidebar />
      </div>

      {/* Main content */}
      <div className="flex-1 p-6">
        {/* History / Table */}
        {activeTab === "history" && !showForm && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-800">Inventory Logs</h3>
                <button
                  onClick={openForm}
                  className="px-4 py-2 rounded-lg font-medium bg-blue-900 text-white hover:bg-blue-800 flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Stock</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Added Quantity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remaining Quantity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Manager</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="text-center py-4 text-gray-500">
                          Loading logs...
                        </td>
                      </tr>
                    ) : logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-4 text-gray-500">
                          No logs yet.
                        </td>
                      </tr>
                    ) : (
                      logs.map((log) => (
                        <tr key={log._id} className="hover:bg-gray-50 text-center">
                          <td className="px-6 py-4 whitespace-nowrap">
                            {log.productId?.name || log.productName || "Unknown"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">{log.addedQuantity}</td>
                          <td className="px-6 py-4 whitespace-nowrap">{log.remainingQuantity}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {log.managerId?.name || log.manager || "Unknown"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {new Date(log.date).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap flex justify-center space-x-2">
                            <button
                              onClick={() => handleDeleteLog(log._id)}
                              className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Add Stock Form */}
        {(activeTab === "add" || showForm) && (
          <div className="flex justify-center mt-6">
            <div className="max-w-md w-full">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-4">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <h3 className="text-lg font-semibold text-gray-800">Add Stock</h3>
                  <button onClick={handleCancel} className="text-gray-400 hover:text-gray-600">
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>

                {/* Product Select */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Product *</label>
                  <select
                    value={selectedProduct}
                    onChange={(e) => setSelectedProduct(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-blue-500 outline-none transition-colors ${errors.product ? "border-red-500" : "border-gray-300"}`}
                  >
                    <option value="">Select Product</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} {p.quantity !== undefined ? `(Available: ${p.quantity})` : ""}
                      </option>
                    ))}
                  </select>
                  {errors.product && <p className="text-red-500 text-sm mt-1">{errors.product}</p>}
                </div>

                {/* Quantity */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-blue-500 outline-none transition-colors ${errors.quantity ? "border-red-500" : "border-gray-300"}`}
                    placeholder="Enter quantity"
                  />
                  {errors.quantity && <p className="text-red-500 text-sm mt-1">{errors.quantity}</p>}
                </div>

                {errors.submit && <p className="text-red-500 text-sm mt-2">{errors.submit}</p>}

                <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="px-4 py-2 bg-blue-900 text-white hover:bg-blue-800 rounded-lg transition-colors flex items-center space-x-2"
                    disabled={loading}
                  >
                    <Plus className="h-4 w-4" />
                    <span>{loading ? "Adding..." : "Add Stock"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InventoryLog;