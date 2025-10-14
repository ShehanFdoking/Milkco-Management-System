// AddItem.jsx
import React, { useState, useEffect } from "react";
import { Plus, Trash2, Save, Download, ImageIcon } from "lucide-react";
import InventorySidebar from "../components/InventorySidebar";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import api from "../utils/api";

const Additem = () => {
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState("history");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    image: "",
    quantity: 0,
  });
  const [errors, setErrors] = useState({});
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await api.get("/inventory/products");
      setProducts(response.data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "quantity" ? Number(value) : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const openForm = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({ ...product });
    } else {
      setEditingProduct(null);
      setFormData({ name: "", description: "", image: "", quantity: 0 });
    }
    setErrors({});
    setShowForm(true);
    setActiveTab("add");
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
    setFormData({ name: "", description: "", image: "", quantity: 0 });
    setErrors({});
    setActiveTab("history");
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Product name is required";
    if (!formData.description.trim())
      newErrors.description = "Description is required";
    if (formData.quantity < 0) newErrors.quantity = "Quantity cannot be negative";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdate = async () => {
    if (!validateForm()) return;

    try {
      const productData = {
        name: formData.name,
        description: formData.description,
        image: formData.image,
        quantity: parseInt(formData.quantity),
      };

      await api.put(`/inventory/products/${editingProduct._id}`, productData);
      await fetchProducts();

      // ✅ Close after update
      setShowForm(false);
      setActiveTab("history");
      setFormData({ name: "", description: "", image: "", quantity: 0 });
      setEditingProduct(null);
    } catch (error) {
      console.error("Error updating product:", error);
      alert("Failed to update product. Please try again.");
    }
  };

  const handleSubmit = async () => {
    if (editingProduct) {
      await handleUpdate();
    } else {
      if (!validateForm()) return;

      try {
        const productData = {
          name: formData.name,
          description: formData.description,
          image: formData.image,
          quantity: parseInt(formData.quantity),
        };

        const response = await api.post("/inventory/products", productData);
        console.log("Server response:", response.data);

        await fetchProducts();
        setFormData({ name: "", description: "", image: "", quantity: 0 });

        // ✅ Close after add
        setShowForm(false);
        setActiveTab("history");
        setEditingProduct(null);
      } catch (error) {
        console.error("Detailed error:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
        });

        alert(
          error.response?.data?.message ||
            "Failed to save product. Please try again."
        );
      }
    }
  };

  const handleDelete = async (productId) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await api.delete(`/inventory/products/${productId}`);
      await fetchProducts();
    } catch (error) {
      console.error("Error deleting product:", error);
      alert("Failed to delete product. Please try again.");
    }
  };

  const handleDownload = () => {
    const doc = new jsPDF("portrait", "mm", "a4");

    // Header background
    doc.setFillColor(30, 58, 138); // Blue-900
    doc.rect(0, 0, 210, 25, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("MilkCo", 105, 15, { align: "center" });

    // Title
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text("PRODUCTS REPORT", 105, 35, { align: "center" });

    // Info box
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.roundedRect(25, 42, 160, 22, 4, 4, 'S');
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Report Information", 30, 50);
    doc.setFont("helvetica", "normal");
    doc.text(`Total Products: ${products.length}`, 30, 57);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 120, 57);

    // Table header
    const tableY = 70;
    doc.setFillColor(30, 58, 138);
    doc.rect(25, tableY, 160, 10, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Name", 30, tableY + 7);
    doc.text("Description", 80, tableY + 7);
    doc.text("Quantity", 170, tableY + 7, { align: "right" });

    // Table rows
    let rowY = tableY + 10;
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    products.forEach((p, idx) => {
      // Alternating row color
      if (idx % 2 === 0) {
        doc.setFillColor(245, 245, 245);
        doc.rect(25, rowY, 160, 10, "F");
      }
      doc.setTextColor(0, 0, 0);
      doc.text(p.name, 30, rowY + 7);
      doc.text(
        p.description.length > 40 ? p.description.substring(0, 40) + "..." : p.description,
        80, rowY + 7
      );
      doc.text(String(p.quantity), 170, rowY + 7, { align: "right" });
      rowY += 10;

      // Add new page if needed
      if (rowY > 270) {
        doc.addPage();
        rowY = 20;
      }
    });

    // Summary row
    doc.setFont("helvetica", "bold");
    doc.setFillColor(230, 230, 230);
    doc.rect(25, rowY, 160, 10, "F");
    doc.text("Total Products:", 80, rowY + 7);
    doc.text(String(products.length), 170, rowY + 7, { align: "right" });

    // Footer
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(
      `Generated on ${new Date().toLocaleString()} - MilkCo Management System`,
      105,
      287,
      { align: "center" }
    );

    doc.save("products.pdf");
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
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Products
                  </h3>
                  <p className="text-sm text-gray-600">
                    Total: {products.length} items
                  </p>
                </div>

                {/* Search + Buttons */}
                <div className="flex items-center space-x-3">
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  />

                  {products.length > 0 && (
                    <button
                      onClick={handleDownload}
                      className="px-4 py-2 rounded-lg font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800 flex items-center space-x-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download PDF</span>
                    </button>
                  )}
                  <button
                    onClick={() => openForm()}
                    className="px-4 py-2 rounded-lg font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800 flex items-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Product</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto" id="product-table">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Image
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Quantity
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {products
                      .filter(
                        (p) =>
                          p.name
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase()) ||
                          p.description
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase())
                      )
                      .map((p, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap flex items-center">
                            <ImageIcon className="h-5 w-5 text-gray-400 mr-3" />
                            <span className="text-sm font-medium text-gray-900">
                              {p.name}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {p.description}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {p.image ? (
                              <img
                                src={p.image}
                                alt={p.name}
                                className="w-10 h-10 object-cover rounded"
                              />
                            ) : (
                              <span className="text-gray-400 text-sm">
                                No Image
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-700">
                            {p.quantity}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center flex justify-center space-x-2">
                            <button
                              onClick={() => openForm(p)}
                              className="text-blue-600 hover:text-blue-800 p-1 rounded hover:bg-blue-50"
                            >
                              <Save className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(p._id)}
                              className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}

                    {products.filter(
                      (p) =>
                        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        p.description
                          .toLowerCase()
                          .includes(searchTerm.toLowerCase())
                    ).length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="text-center py-4 text-gray-500"
                        >
                          No products found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Add / Edit Form */}
        {(activeTab === "add" || showForm) && (
          <div className="flex justify-center mt-6">
            <div className="max-w-2xl w-full">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-800">
                    {editingProduct ? "Edit Product" : "Add Product"}
                  </h3>
                  <button
                    onClick={handleCancel}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  {/* Product Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-blue-500 outline-none transition-colors ${
                        errors.name ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="Enter product name"
                    />
                    {errors.name && (
                      <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description *
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-blue-500 outline-none transition-colors resize-none ${
                        errors.description
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      rows={3}
                      placeholder="Enter product description"
                    />
                    {errors.description && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.description}
                      </p>
                    )}
                  </div>

                  {/* Image */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Image URL
                    </label>
                    <input
                      type="text"
                      name="image"
                      value={formData.image}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                      placeholder="Enter image URL"
                    />
                  </div>

                  {/* Quantity */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity
                    </label>
                    <input
                      type="number"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-blue-500 outline-none transition-colors ${
                        errors.quantity ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="Enter quantity"
                    />
                    {errors.quantity && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.quantity}
                      </p>
                    )}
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
                        {editingProduct ? "Update Product" : "Save Product"}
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

export default Additem;
