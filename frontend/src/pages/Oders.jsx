import React, { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Download, Search } from "lucide-react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import SalesSidebar from "../components/SalesSidebar";
import { salesRepService, authService, inventoryService } from "../utils/api";

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingOrder, setEditingOrder] = useState(null);
  const [viewMode, setViewMode] = useState("history"); // "history" or "create"
  const [userData, setUserData] = useState(null);
  const [shops, setShops] = useState([]);
  const [loadingShops, setLoadingShops] = useState(false);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [actionLoading, setActionLoading] = useState(false); // Add this state

  const [formData, setFormData] = useState({
    shopId: "",
    shopName: "", // For display purposes
    salesrepId: "",
    products: [{ product: "", price: "", qty: "", total: "" }],
  });

  const [shopFilter, setShopFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");

  // Get current user data on component mount
  useEffect(() => {
    const user = authService.getCurrentUser();
    setUserData(user);
    
    // If form is new, pre-fill the sales rep ID
    if (!editingOrder && user) {
      setFormData(prev => ({
        ...prev,
        salesrepId: user.id || ""
      }));
    }
  }, [editingOrder]);

  // Fetch shops and products on component mount
  useEffect(() => {
    fetchShops();
    fetchProducts();
  }, []);

  // 🔹 Fetch shops
  const fetchShops = async () => {
    try {
      setLoadingShops(true);
      const response = await salesRepService.getShops();
      
      // Ensure shops is always an array, even if the API returns an unexpected structure
      const shopsData = response.data?.shops || response.data || [];
      setShops(Array.isArray(shopsData) ? shopsData : []);
      
      console.log("Fetched shops:", shopsData);
    } catch (error) {
      console.error("Error fetching shops:", error);
      setError("Failed to load shops. Please try again.");
      setShops([]); // Set empty array on error
    } finally {
      setLoadingShops(false);
    }
  };

  // 🔹 Fetch products
  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const response = await inventoryService.getProducts();
      // response could be {products: [...]}, or just [...]
      const productsData = response.data?.products || response.data || [];
      setProducts(Array.isArray(productsData) ? productsData : []);
    } catch (error) {
      setProducts([]);
      setError("Failed to load products.");
    } finally {
      setLoadingProducts(false);
    }
  };

  // 🔹 Fetch orders
  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      // Use salesRepService from api.js instead of direct axios call
      const response = await salesRepService.getTodayOrders();
      setOrders(response.data.orders || []);
      console.log("Fetched orders:", response.data.orders || []);
      setError(null);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setError("Failed to load orders. Please try again or check your connection.");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Delete order
  const handleDelete = async (orderId) => {
    if (window.confirm("Are you sure you want to delete this order?")) {
      setActionLoading(true);
      try {
        // Use salesRepService from api.js instead of direct axios call
        await salesRepService.deleteOrder(orderId);
        fetchOrders();
      } catch (error) {
        console.error("Error deleting order:", error);
        setError("Failed to delete order. Please try again.");
      } finally {
        setActionLoading(false);
      }
    }
  };

  // 🔹 Edit order
  const handleEdit = (order) => {
    // Find the shop name for this order
    const orderShop = shops.find(shop => shop._id === order.shopId);
    const shopName = orderShop ? orderShop.name : order.shopId;
    
    setFormData({
      shopId: order.shopId,
      shopName,
      salesrepId: order.salesRepId,
      products: order.items.map((item) => ({
        product: item.productId,
        qty: item.quantity,
        // Use item.price if it exists, otherwise fall back to calculated price
        price: item.price || (order.totalAmount / item.quantity).toFixed(2),
        total: (item.price * item.quantity) || order.totalAmount,
      })),
    });
    setEditingOrder(order);
    setShowForm(true);
    setViewMode("create"); // switch to create/edit mode
  };

  // 🔹 Handle shop selection
  const handleShopChange = (e) => {
    const shopId = e.target.value;
    const selectedShop = shops.find(shop => shop._id === shopId);
    
    setFormData({
      ...formData,
      shopId: shopId,
      shopName: selectedShop ? selectedShop.name : ""
    });
  };

  // 🔹 Input changes inside form
  const handleFormChange = (index, field, value) => {
    const updatedProducts = [...formData.products];
    if (field === "product") updatedProducts[index].product = value;
    if (field === "price") updatedProducts[index].price = value;
    if (field === "qty") updatedProducts[index].qty = value;

    const price = parseFloat(updatedProducts[index].price) || 0;
    const qty = parseFloat(updatedProducts[index].qty) || 0;
    updatedProducts[index].total = price && qty ? price * qty : "";

    setFormData({ ...formData, products: updatedProducts });
  };

  const addProductLine = () => {
    setFormData({
      ...formData,
      products: [
        ...formData.products,
        { product: "", price: "", qty: "", total: "" },
      ],
    });
  };

  const removeProductLine = (index) => {
    const updated = formData.products.filter((_, i) => i !== index);
    setFormData({ ...formData, products: updated });
  };

  const calculateTotalBill = () =>
    formData.products.reduce(
      (sum, item) => sum + (parseFloat(item.total) || 0),
      0
    );

  // 🔹 Save / Update order
  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const orderData = {
        shopId: formData.shopId,
        salesRepId: formData.salesrepId,
        items: formData.products.map((p) => ({
          productId: p.product,
          quantity: parseInt(p.qty),
          price: parseFloat(p.price)  // Add this line to include price
        })),
        totalAmount: calculateTotalBill(),
      };

      if (editingOrder) {
        // Use salesRepService from api.js instead of direct axios call
        await salesRepService.updateOrder(editingOrder._id, orderData);
      } else {
        // Use salesRepService from api.js instead of direct axios call
        await salesRepService.createOrder(orderData);
      }

      fetchOrders();
      resetForm();
      setShowForm(false);
      setViewMode("history"); // return to orders history after submit
    } catch (error) {
      console.error("Error saving order:", error);
      setError(error.response?.data?.message || "Error saving order");
    } finally {
      setActionLoading(false);
    }
  };

  // 🔹 Reset form
  const resetForm = () => {
    setFormData({
      shopId: "",
      shopName: "",
      salesrepId: userData?.id || "",
      products: [{ product: "", price: "", qty: "", total: "" }],
    });
    setEditingOrder(null);
  };

  // 🔹 Download invoice
  const handleDownload = async (order) => {
    setActionLoading(true);
    try {
      // Find the shop name for this order
      const orderShop = shops.find(shop => shop._id === order.shopId);
      const shopName = orderShop ? orderShop.name : order.shopId;
      
      const element = document.createElement("div");
      element.style.width = "800px";
      element.style.padding = "20px";
      element.style.backgroundColor = "#fff";
      element.style.color = "#1e3a8a";
      element.style.fontFamily = "Arial, sans-serif";

      element.innerHTML = `
        <div style="text-align:center; border-bottom:2px solid #1e3a8a; padding-bottom:10px; margin-bottom:20px;">
          <h1 style="color:#1e3a8a;">MilkCo</h1>
          <p>Order Invoice</p>
        </div>
        <div style="margin-bottom:20px;">
          <strong>Order ID:</strong> ${order.orderId || order._id} <br/>
          <strong>Shop Name:</strong> ${shopName} <br/>
          <strong>SalesRep ID:</strong> ${order.salesRepId} <br/>
          <strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}
        </div>
        <table style="width:100%; border-collapse: collapse;">
          <thead style="background-color:#1e3a8a; color:white;">
            <tr>
              <th style="border:1px solid #1e3a8a; padding:5px;">Product</th>
              <th style="border:1px solid #1e3a8a; padding:5px;">Qty</th>
              <th style="border:1px solid #1e3a8a; padding:5px;">Price</th>
              <th style="border:1px solid #1e3a8a; padding:5px;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${order.items
              .map(
                (item) => {
                  const productName = getProductName(item.productId);
                  // Use item.price if available, otherwise calculate
                  const price = item.price || (order.totalAmount / item.quantity).toFixed(2);
                  // Calculate line total
                  const lineTotal = (item.price * item.quantity).toFixed(2) || order.totalAmount;
                  
                  return `
                  <tr>
                    <td style="border:1px solid #1e3a8a; padding:5px;">${productName}</td>
                    <td style="border:1px solid #1e3a8a; padding:5px;">${item.quantity}</td>
                    <td style="border:1px solid #1e3a8a; padding:5px;">${price}</td>
                    <td style="border:1px solid #1e3a8a; padding:5px;">${lineTotal}</td>
                  </tr>`
                }
              )
              .join("")}
          </tbody>
        </table>
        <h3 style="text-align:right; margin-top:10px;">Total Bill: ${
          order.totalAmount
        }</h3>
      `;

      document.body.appendChild(element);
      const canvas = await html2canvas(element, { scale: 2 });
      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 20, 20, 555, 0);
      pdf.save(`Order_${order._id}.pdf`);
      document.body.removeChild(element);
    } finally {
      setActionLoading(false);
    }
  };

  // 🔹 Download orders as PDF
  const handleDownloadOrdersPDF = () => {
    setActionLoading(true);
    try {
      const doc = new jsPDF("landscape", "mm", "a4");

      // Header
      doc.setFillColor(30, 58, 138);
      doc.rect(0, 0, 297, 20, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("MilkCo - Orders List", 148, 13, { align: "center" });

      // Table headers
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      const headers = [
        "Order ID", "Shop Name", "SalesRep", "Product", "Qty", "Price", "Line Total", "Date"
      ];
      const colX = [10, 35, 70, 105, 150, 170, 195, 230];
      let y = 30;

      // Draw header background
      doc.setFillColor(30, 58, 138);
      doc.rect(10, y, 277, 10, "F");
      doc.setTextColor(255, 255, 255);
      headers.forEach((header, i) => {
        doc.text(header, colX[i], y + 7);
      });

      // Table rows
      y += 10;
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);

      filteredOrders.forEach((order, orderIdx) => {
        order.items.forEach((item, i) => {
          // Alternating row color
          if ((orderIdx + i) % 2 === 0) {
            doc.setFillColor(245, 245, 245);
            doc.rect(10, y, 277, 8, "F");
          }
          // Only show order/shop/salesRep/date on first row of each order
          if (i === 0) {
            doc.text(String(order.orderId || order._id), colX[0], y + 6);
            doc.text(getShopName(order.shopId), colX[1], y + 6);
            doc.text(getSalesRepName(order.salesRepId), colX[2], y + 6);
          }
          doc.text(getProductName(item.productId), colX[3], y + 6);
          doc.text(String(item.quantity), colX[4], y + 6);
          doc.text(
            item.price ? item.price.toString() : (order.totalAmount / item.quantity).toFixed(2),
            colX[5], y + 6
          );
          doc.text(
            item.price ? (item.price * item.quantity).toFixed(2) : order.totalAmount.toString(),
            colX[6], y + 6
          );
          if (i === 0) {
            doc.text(new Date(order.createdAt).toLocaleDateString(), colX[7], y + 6);
          }
          y += 8;
          if (y > 190) {
            doc.addPage();
            y = 20;
            // Repeat header on new page
            doc.setFillColor(30, 58, 138);
            doc.rect(10, y, 277, 10, "F");
            doc.setTextColor(255, 255, 255);
            headers.forEach((header, i) => {
              doc.text(header, colX[i], y + 7);
            });
            doc.setTextColor(0, 0, 0);
            y += 10;
          }
        });
      });

      // Footer
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text(
        `Generated on ${new Date().toLocaleString()} - MilkCo Management System`,
        148,
        205,
        { align: "center" }
      );

      doc.save("orders-list.pdf");
    } finally {
      setActionLoading(false);
    }
  };

  // 🔹 Search filter
  const filteredOrders = orders.filter((order) => {
    // Shop name
    let shopName = "";
    if (typeof order.shopId === "object" && order.shopId !== null) {
      shopName = order.shopId.name || "";
    } else if (order.shopId) {
      const shopObj = shops.find(s => s._id === order.shopId);
      shopName = shopObj ? shopObj.name : order.shopId;
    }

    // SalesRep name or ID
    let salesRep = "";
    if (typeof order.salesRepId === "object" && order.salesRepId !== null) {
      salesRep = order.salesRepId.name || order.salesRepId._id || "";
    } else if (order.salesRepId) {
      salesRep = order.salesRepId;
    }

    // Order ID
    const orderId = (order.orderId || order._id || "").toString();

    // Lowercase search query
    const query = searchQuery.toLowerCase();

    // Product filter: check if any item matches the selected product
    const matchesProduct = productFilter
      ? order.items.some(item => item.productId === productFilter ||
        (typeof item.productId === "object" && item.productId._id === productFilter))
      : true;

    // Shop filter
    const matchesShop = shopFilter
      ? order.shopId === shopFilter ||
        (typeof order.shopId === "object" && order.shopId._id === shopFilter)
      : true;

    // Search filter
    const matchesSearch =
      shopName.toLowerCase().includes(query) ||
      salesRep.toLowerCase().includes(query) ||
      orderId.toLowerCase().includes(query);

    return matchesShop && matchesProduct && matchesSearch;
  });

  // 🔹 Find shop name by ID
  const getShopName = (shopId) => {
    const shop = shops.find(s => s._id === shopId);
    return shop ? shop.name : shopId;
  };

  // 1. First, add a helper function to safely get product name
  const getProductName = (productId) => {
    if (typeof productId === 'object' && productId !== null) {
      return productId.name || 'Unknown Product';
    }
    
    // If it's a string ID, try to find the product in the products array
    const product = products.find(p => p._id === productId);
    return product ? product.name : productId;
  };

  // Add a helper function to properly display salesRep information
  const getSalesRepName = (salesRepId) => {
    if (typeof salesRepId === 'object' && salesRepId !== null) {
      return salesRepId.name || 'Unknown Sales Rep';
    }
    return salesRepId || 'Unknown';
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Loading Screen Overlay */}
      {actionLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-8 flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-blue-900 mb-4"></div>
            <span className="text-lg font-semibold text-blue-900">Processing...</span>
          </div>
        </div>
      )}
      <div className="w-64 flex-shrink-0">
        <SalesSidebar />
      </div>
      <div className="flex-1 p-6">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4">
            <p>{error}</p>
            <button 
              onClick={() => setError(null)} 
              className="text-sm underline"
            >
              Dismiss
            </button>
          </div>
        )}
        
        {viewMode === "history" && (
          <div>
            <div className="bg-white shadow rounded-lg p-6">
              {/* Table Header with Title and Button */}
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold">Orders History</h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setViewMode("create");
                      setShowForm(true);
                      resetForm();
                    }}
                    className="flex items-center px-3 py-2 bg-blue-900 text-white rounded hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4 mr-1" /> Create New Order
                  </button>
                </div>
              </div>

              {/* Search Bar moved here (under title & button) */}
              <div className="relative mb-4">
                <input
                  type="text"
                  placeholder="Search Order ID, Shop, SalesRep"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border rounded px-3 py-2 pl-9 w-80 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-500" />
              </div>

              {/* Filter by Shop and Product */}
              <div className="flex items-center gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Filter by Shop</label>
                  <select
                    value={shopFilter}
                    onChange={e => setShopFilter(e.target.value)}
                    className="border rounded px-2 py-1"
                  >
                    <option value="">All Shops</option>
                    {shops.map(shop => (
                      <option key={shop._id} value={shop._id}>
                        {shop.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Filter by Product</label>
                  <select
                    value={productFilter}
                    onChange={e => setProductFilter(e.target.value)}
                    className="border rounded px-2 py-1"
                  >
                    <option value="">All Products</option>
                    {products.map(product => (
                      <option key={product._id} value={product._id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={handleDownloadOrdersPDF}
                className="px-4 py-2 rounded-lg font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800 flex items-center space-x-2 mb-4"
                disabled={filteredOrders.length === 0}
              >
                <Download className="h-4 w-4" />
                <span>Download Orders PDF</span>
              </button>

              {/* Loading indicator */}
              {loading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-900 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading orders...</p>
                </div>
              ) : (
                /* Orders Table */
                <div className="overflow-x-auto">
                  <table className="min-w-full border text-sm">
                    <thead className="bg-blue-900 text-white">
                      <tr>
                        <th className="px-3 py-2 border">Order ID</th>
                        <th className="px-3 py-2 border">Shop Name</th>
                        <th className="px-3 py-2 border">SalesRep Name</th>
                        <th className="px-3 py-2 border">Product</th>
                        <th className="px-3 py-2 border">Qty</th>
                        <th className="px-3 py-2 border">Price</th>
                        <th className="px-3 py-2 border">Line Total</th>
                        <th className="px-3 py-2 border">Date</th>
                        <th className="px-3 py-2 border">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) =>
                        order.items.map((item, i) => (
                          <tr key={`${order._id}-${i}`} className="text-center">
                            {i === 0 && (
                              <>
                                <td rowSpan={order.items.length} className="border px-2">
                                  {order.orderId}
                                </td>
                                <td rowSpan={order.items.length} className="border px-2">
                                  {getShopName(order.shopId)}
                                </td>
                                <td rowSpan={order.items.length} className="border px-2">
                                  {getSalesRepName(order.salesRepId)}
                                </td>
                              </>
                            )}
                            <td className="border px-2">
                              {getProductName(item.productId)}
                            </td>
                            <td className="border px-2">{item.quantity}</td>
                            <td className="border px-2">
                              {/* Show item.price if it exists, otherwise calculate */}
                              {item.price || (order.totalAmount / item.quantity).toFixed(2)}
                            </td>
                            <td className="border px-2">
                              {/* Calculate line total from price and quantity */}
                              {(item.price ? item.price * item.quantity : order.totalAmount).toFixed(2)}
                            </td>
                            {i === 0 && (
                              <>
                                <td rowSpan={order.items.length} className="border px-2">
                                  {new Date(order.createdAt).toLocaleDateString()}
                                </td>
                                <td
                                  rowSpan={order.items.length}
                                  className="border px-2 space-x-2"
                                >
                                  <button
                                    onClick={() => handleEdit(order)}
                                    className="text-blue-600 hover:underline"
                                  >
                                    <Edit className="inline w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDelete(order._id)}
                                    className="text-red-600 hover:underline"
                                  >
                                    <Trash2 className="inline w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDownload(order)}
                                    className="text-green-600 hover:underline"
                                  >
                                    <Download className="inline w-4 h-4" />
                                  </button>
                                </td>
                              </>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {!loading && filteredOrders.length === 0 && (
                <div className="text-center py-4">No orders found</div>
              )}
            </div>
          </div>
        )}

        {/* Create/Edit Order Form */}
        {viewMode === "create" && showForm && (
          <div className="w-full flex items-center justify-center min-h-[80vh]">
            <div className="w-full max-w-2xl bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">
                {editingOrder ? "Edit Order" : "Create New Order"}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Shop & SalesRep */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium">Shop</label>
                    {loadingShops ? (
                      <div className="h-10 flex items-center">
                        <div className="animate-spin h-4 w-4 border-t-2 border-blue-500 rounded-full mr-2"></div>
                        <span className="text-sm text-gray-500">Loading shops...</span>
                      </div>
                    ) : (
                      <select
                        value={formData.shopId}
                        onChange={handleShopChange}
                        className="w-full border rounded px-3 py-2 appearance-none"
                        required
                      >
                        <option value="">Select Shop</option>
                        {shops.map((shop) => (
                          <option key={shop._id} value={shop._id}>
                            {shop.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium">SalesRep ID</label>
                    <input
                      type="text"
                      value={formData.salesrepId}
                      onChange={(e) =>
                        setFormData({ ...formData, salesrepId: e.target.value })
                      }
                      className="w-full border rounded px-3 py-2"
                      required
                      readOnly={!editingOrder} // Make it readonly if creating new order
                    />
                  </div>
                </div>

                {/* Products */}
                <div>
                  <div className="grid grid-cols-4 gap-3 font-medium text-sm mb-2">
                    <span>Product</span>
                    <span>Price</span>
                    <span>Qty</span>
                    <span>Total</span>
                  </div>
                  {formData.products.map((p, index) => (
                    <div
                      key={index}
                      className="border p-3 rounded relative bg-gray-50 mb-2"
                    >
                      {formData.products.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeProductLine(index)}
                          className="absolute top-5 right-6 text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <div className="grid grid-cols-4 gap-3 items-center">
                        <select
                          value={p.product}
                          onChange={(e) =>
                            handleFormChange(index, "product", e.target.value)
                          }
                          className="border rounded px-2 py-1"
                          required
                        >
                          <option value="">Select Product</option>
                          {products.map((prod) => (
                            <option key={prod._id} value={prod._id}>
                              {prod.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          value={p.price}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === "") {
                              handleFormChange(index, "price", "");
                              return;
                            }
                            const num = Number(value);
                            if (num > 0) {
                              handleFormChange(index, "price", num);
                            }
                          }}
                          className="border rounded px-2 py-1 no-spinner"
                          placeholder="Price"
                          required
                          onKeyDown={(e) => {
                            if (["e", "E", "+", "-", "."].includes(e.key))
                              e.preventDefault();
                          }}
                          style={{
                            MozAppearance: "textfield",
                            WebkitAppearance: "none",
                            appearance: "textfield",
                          }}
                        />
                        <input
                          type="number"
                          value={p.qty}
                          onChange={(e) => {
                            let value = e.target.value;
                            if (!/^\d*$/.test(value)) return;
                            if (parseInt(value) <= 0 && value !== "") return;
                            handleFormChange(index, "qty", value);
                          }}
                          className="border rounded px-2 py-1"
                          placeholder="Qty"
                          required
                          min="1"
                          onKeyDown={(e) => {
                            if (["e", "E", "+", "-", ".",].includes(e.key))
                              e.preventDefault();
                          }}
                        />
                        <input
                          type="number"
                          value={p.total}
                          readOnly
                          className="border rounded px-2 py-1 bg-gray-100"
                          placeholder="Total"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Product */}
                <button
                  type="button"
                  onClick={addProductLine}
                  className="px-3 py-1 bg-blue-900 text-white rounded hover:bg-blue-800"
                >
                  + Add Product
                </button>

                {/* Total Bill */}
                <div>
                  <label className="block text-sm font-medium">Total Bill</label>
                  <input
                    type="number"
                    value={calculateTotalBill()}
                    readOnly
                    className="w-full border rounded px-3 py-2 bg-gray-100"
                  />
                </div>

                {/* Actions */}
                <div className="flex justify-end space-x-2 mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setShowForm(false);
                      setViewMode("history");
                    }}
                    className="px-3 py-2 bg-gray-300 rounded hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-2 bg-blue-900 text-white rounded hover:bg-blue-800"
                  >
                    {editingOrder ? "Update Order" : "Create Order"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        
      </div>
    </div>
  );
};

export default Orders;