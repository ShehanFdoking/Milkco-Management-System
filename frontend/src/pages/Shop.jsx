// ShopRegistrationApp.jsx
import React, { useState, useEffect } from "react";
import {
  Plus,
  Store,
  Calendar,
  MapPin,
  User,
  Save,
  X,
  Edit,
  Trash2,
  Download,
  Search,
} from "lucide-react";
import SalesSidebar from "../components/SalesSidebar";
import axios from "axios";
import { authService } from "../utils/api"; // Add this import

const Shop = () => {
  const [activeTab, setActiveTab] = useState("history");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [searchQuery, setSearchQuery] = useState(""); //  search state
  const [salesRepFilter, setSalesRepFilter] = useState(""); // Sales Rep filter state

  const [shops, setShops] = useState([
    {
      id: 1,
      name: "Downtown Electronics",
      address: "123 Main St, Downtown",
      salesRepId: "SR001",
      dateAdded: "2024-01-15",
    },
    {
      id: 2,
      name: "City Mall Store",
      address: "456 Mall Ave, City Center",
      salesRepId: "SR002",
      dateAdded: "2024-02-20",
    },
    {
      id: 3,
      name: "Suburban Outlet",
      address: "789 Suburban Rd, Suburbs",
      salesRepId: "",
      dateAdded: "2024-03-10",
    },
  ]);

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    salesRepId: "",
    dateAdded: new Date().toISOString().split("T")[0],
  });

  //  filter shops by name, address, salesRepId
  const filteredShops = shops.filter(
    (shop) =>
      ((shop.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (shop.address || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (shop.salesRepId ? shop.salesRepId.toString().toLowerCase() : "").includes(searchQuery.toLowerCase())) &&
      (salesRepFilter ? shop.salesRepId === salesRepFilter : true)
  );

  // Fetch shops on component mount
  useEffect(() => {
    fetchShops();
  }, []);

  //  Add useEffect to pre-fill salesRepId from localStorage
  useEffect(() => {
    // Get current user from localStorage
    const user = authService.getCurrentUser();
    if (user) {
      setFormData((prev) => ({
        ...prev,
        salesRepId: user.id || "", // Use user.id as the salesRepId
      }));
    }
  }, []);

  const fetchShops = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/shops/all");
      const formattedShops = response.data.shops.map((shop) => ({
        id: shop._id,
        name: shop.name,
        address: shop.address,
        salesRepId:
          typeof shop.salesRepId === "object"
            ? shop.salesRepId.name || shop.salesRepId._id
            : shop.salesRepId,
        dateAdded: new Date(shop.createdAt).toISOString().split("T")[0],
      }));
      setShops(formattedShops);
    } catch (error) {
      console.error("Error fetching shops:", error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    if (formData.name && formData.address && formData.salesRepId) {
      try {
        // Get current user from localStorage - ensures we have the actual ID
        const user = authService.getCurrentUser();
        
        // Prepare shop data with proper salesRepId (MongoDB ObjectId)
        const shopData = {
          name: formData.name,
          address: formData.address,
          salesRepId: user.id // This should be the MongoDB ObjectId from the user object
        };
        
        if (editingShop) {
          // Use API service for consistency with proper auth headers
          await axios.put(
            `http://localhost:5000/api/shops/update/${editingShop.id}`,
            shopData
          );
        } else {
          // Use salesRepService registerShop method which is properly set up
          await axios.post("http://localhost:5000/api/shops/create", shopData);
        }

        fetchShops(); // Refresh shops list
        resetForm();
      } catch (error) {
        console.error("Error saving shop:", error);
        const errorMsg = error.response?.data?.message || "Error saving shop. Please try again.";
        alert(errorMsg);
      }
    }
  };

  const handleEdit = (shop) => {
    // Get current user
    const user = authService.getCurrentUser();
    
    setFormData({
      name: shop.name,
      address: shop.address,
      salesRepId: user?.id || "", // Use the current user's ID, not the shop's original salesRepId
      dateAdded: shop.dateAdded,
    });
    
    setEditingShop(shop);
    setShowAddForm(true);
    setActiveTab("add");
  };

  const handleDelete = async (shopId) => {
    if (window.confirm("Are you sure you want to delete this shop?")) {
      try {
        await axios.delete(`http://localhost:5000/api/shops/delete/${shopId}`);
        fetchShops(); // Refresh shops list
      } catch (error) {
        console.error("Error deleting shop:", error);
        alert("Error deleting shop. Please try again.");
      }
    }
  };

  const handleCancel = () => {
    resetForm();
  };

  const resetForm = () => {
    // Get current user to maintain the salesRepId
    const user = authService.getCurrentUser();
    
    setFormData({
      name: "",
      address: "",
      salesRepId: user?.id || "", // Keep the salesRepId from the user
      dateAdded: new Date().toISOString().split("T")[0],
    });
    
    setShowAddForm(false);
    setActiveTab("history");
    setEditingShop(null);
  };

  const downloadShopsData = () => {
    const htmlContent = `
    <html>
      <head>
        <title>Milco - Registered Shops Report</title>
        <style>
          body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f4f6f8;
            color: #1f2937;
          }
          .container {
            width: 90%;
            margin: 30px auto;
            background-color: #ffffff;
            padding: 20px 30px;
            border-radius: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          }
          header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 30px;
          }
          header img {
            height: 60px;
          }
          header h1 {
            font-size: 24px;
            color: #0a3d62; /* Dark Blue */
            margin: 0;
          }
          .info {
            text-align: center;
            margin-bottom: 20px;
            color: #4b5563;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          th, td {
            border: 1px solid #cbd5e1;
            padding: 12px;
            text-align: left;
          }
          th {
            background-color: #0a3d62;
            color: white;
            font-weight: bold;
          }
          tr:nth-child(even) {
            background-color: #f1f5f9;
          }
          .footer {
            margin-top: 30px;
            text-align: center;
            color: #6b7280;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <header>
            <img src="/MilkCoLogo.png" alt="Milco Logo" />
            <h1>Registered Shops Report</h1>
          </header>

          <div class="info">
            <p>Total Shops: ${shops.length}</p>
            <p>Generated on: ${new Date().toLocaleDateString()}</p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Shop Name</th>
                <th>Address</th>
                <th>Sales Rep ID</th>
                <th>Date Added</th>
              </tr>
            </thead>
            <tbody>
              ${shops
                .map(
                  (shop) => `
                  <tr>
                    <td>${shop.name}</td>
                    <td>${shop.address}</td>
                    <td>${shop.salesRepId}</td>
                    <td>${shop.dateAdded}</td>
                  </tr>
                `
                )
                .join("")}
            </tbody>
          </table>

          <div class="footer">
            <p>This report was generated automatically by Milco Shop Registration System</p>
          </div>
        </div>
      </body>
    </html>
  `;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Milco_Shops_Report_${new Date().toISOString().split("T")[0]}.html`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      alert(
        'HTML report downloaded!\nTo convert to PDF:\n1. Open the file in your browser\n2. Press Ctrl+P\n3. Choose "Save as PDF"\n4. Save it.'
      );
    }, 500);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64">
        <SalesSidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6">
        {activeTab === "history" && !showAddForm && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    Registered Shops
                  </h3>
                  <p className="text-sm text-gray-600">
                    Total: {filteredShops.length} shops
                  </p>
                </div>
                <div className="flex space-x-3">
                  {shops.length > 0 && (
                    <button
                      onClick={downloadShopsData}
                      className="px-4 py-2 rounded-lg font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800 flex items-center space-x-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download PDF</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setActiveTab("add");
                      setShowAddForm(true);
                      setEditingShop(null);
                    }}
                    className="px-4 py-2 rounded-lg font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800 flex items-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Shop</span>
                  </button>
                </div>
              </div>

              {/* 🔍 Search bar */}
              <div className="px-6 py-3 border-b border-gray-200">
                <div className="relative w-1/3">
                  <input
                    type="text"
                    placeholder="Search by Name, Address, or SalesRep ID"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 pl-9 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                </div>
              </div>

              {/* Filter by Sales Rep */}
              <div className="flex items-center gap-4 mb-4 pl-10">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Filter by Sales Rep
                  </label>
                  <select
                    value={salesRepFilter}
                    onChange={(e) => setSalesRepFilter(e.target.value)}
                    className="border rounded px-2 py-1"
                  >
                    <option value="">All Sales Reps</option>
                    {[...new Set(shops.map((shop) => shop.salesRepId))]
                      .filter((rep) => rep)
                      .map((rep) => (
                        <option key={rep} value={rep}>
                          {rep}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-blue-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Shop Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Address
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Sales Rep ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Date Added
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredShops.map((shop) => (
                      <tr key={shop.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Store className="h-5 w-5 text-black mr-3" />
                            <span className="text-sm font-medium text-gray-900">
                              {shop.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <MapPin className="h-4 w-4 text-black mr-2" />
                            <span className="text-sm text-black">
                              {shop.address}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <User className="h-4 w-4 text-black mr-2" />
                            <span className="text-sm text-black">
                              {shop.salesRepId}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 text-black mr-2" />
                            <span className="text-sm text-black">
                              {shop.dateAdded}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEdit(shop)}
                              className="text-blue-600 hover:text-blue-800 p-1 rounded hover:bg-blue-50"
                              title="Edit Shop"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(shop.id)}
                              className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50"
                              title="Delete Shop"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {(activeTab === "add" || showAddForm) && (
          <div className="flex justify-center">
            <div className="max-w-2xl w-full">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-800">
                    {editingShop ? "Edit Shop" : "Shop Registration Form"}
                  </h3>
                  <button
                    onClick={handleCancel}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Shop Name *
                    </label>
                    <div className="relative">
                      <Store className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                        placeholder="Enter shop name"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="address"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Address *
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                      <textarea
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        rows={3}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors resize-none"
                        placeholder="Enter complete address"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="salesRepId"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Sales Representative ID *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                      <input
                        type="text"
                        id="salesRepId"
                        name="salesRepId"
                        value={formData.salesRepId}
                        readOnly // Make this read-only
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg bg-gray-50" // Added bg-gray-50 to indicate read-only
                        placeholder="Auto-filled from your account"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="dateAdded"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Registration Date *
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                      <input
                        type="date"
                        id="dateAdded"
                        name="dateAdded"
                        value={new Date().toISOString().split("T")[0]} // always today
                        readOnly   // prevents manual editing
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                      />

                    </div>
                  </div>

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
                    >
                      <Save className="h-4 w-4" />
                      <span>
                        {editingShop ? "Update Shop" : "Register Shop"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Shop;
