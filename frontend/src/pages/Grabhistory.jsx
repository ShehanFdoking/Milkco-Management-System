import React, { useState, useEffect, useMemo } from 'react';
import { Search, Download, Package, Store, DollarSign, Clock, FileText, CheckCircle, XCircle, MapPin, AlertCircle, Loader } from 'lucide-react';
import DelivarySidebar from '../components/DelivarySidebar';
import { deliveryService } from '../utils/api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const Grabhistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    fetchDeliveryHistory();
  }, []);

  const fetchDeliveryHistory = async () => {
    try {
      setLoading(true);
      const response = await deliveryService.getDeliveryHistory();
      setOrders(response.data.orders || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching delivery history:", err);
      setError("Failed to load delivery history. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = useMemo(() => {
    let filtered = orders;

    // Apply search filter if provided
    if (searchTerm) {
      filtered = filtered.filter(order => {
        const shopName = typeof order.shopId === 'object' ? order.shopId.name : '';
        const salesRepName = typeof order.salesRepId === 'object' ? order.salesRepId.name : '';
        const orderId = order.orderId || order._id || '';
        
        return (
          shopName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          salesRepName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          orderId.toString().includes(searchTerm)
        );
      });
    }

    // Apply status filter if not "all"
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => {
        if (statusFilter === 'completed') {
          return order.status === 'delivered' || order.status === 'completed';
        }
        return order.status === statusFilter;
      });
    }

    return filtered;
  }, [orders, searchTerm, statusFilter]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 2,
      currencyDisplay: 'symbol'
    }).format(amount).replace('LKR', 'Rs.');
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // ✅ Fixed Single Order Receipt Download
  const downloadOrderPDF = (order) => {
    try {
      const doc = new jsPDF();
      
      // Add logo/header
      doc.setFillColor(30, 58, 138); // Blue-900 color
      doc.rect(0, 0, 210, 25, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("MilkCo", 105, 15, { align: "center" });
      
      // Reset text color for rest of document
      doc.setTextColor(0, 0, 0);
      
      // Title
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("DELIVERY RECEIPT", 105, 35, { align: "center" });
      
      // Order details section
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setDrawColor(200, 200, 200);
      doc.roundedRect(14, 40, 182, 45, 3, 3, 'S');
      
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Order Information", 20, 48);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      
      // Left column
      doc.text(`Order ID: `, 20, 58);
      doc.setFont("helvetica", "bold");
      doc.text(`${order.orderId || order._id}`, 50, 58);
      
      doc.setFont("helvetica", "normal");
      doc.text(`Shop: `, 20, 65);
      doc.setFont("helvetica", "bold");
      doc.text(`${typeof order.shopId === 'object' ? order.shopId.name : 'Unknown Shop'}`, 50, 65);
      
      doc.setFont("helvetica", "normal");
      doc.text(`Sales Rep: `, 20, 72);
      doc.setFont("helvetica", "bold");
      doc.text(`${typeof order.salesRepId === 'object' ? order.salesRepId.name : 'Unknown'}`, 50, 72);
      
      // Right column
      doc.setFont("helvetica", "normal");
      doc.text(`Status: `, 120, 58);
      doc.setFont("helvetica", "bold");
      
      // Style the status text based on status type
      const status = order.status || 'Unknown';
      if (status === 'delivered' || status === 'completed') {
        doc.setTextColor(0, 128, 0); // Green for completed
      } else if (status === 'cancelled') {
        doc.setTextColor(220, 38, 38); // Red for cancelled
      } else {
        doc.setTextColor(234, 179, 8); // Yellow/amber for other
      }
      doc.text(`${status.toUpperCase()}`, 150, 58);
      
      // Reset text color
      doc.setTextColor(0, 0, 0);
      
      doc.setFont("helvetica", "normal");
      doc.text(`Date: `, 120, 65);
      doc.setFont("helvetica", "bold");
      doc.text(`${formatDate(order.deliveryInfo?.deliveredAt || order.updatedAt)}`, 150, 65);
      
      doc.setFont("helvetica", "normal");
      doc.text(`Amount: `, 120, 72);
      doc.setFont("helvetica", "bold");
      doc.text(`${formatCurrency(order.totalAmount || 0)}`, 150, 72);
      
      // Manual table creation (instead of autoTable)
      if (order.items && order.items.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.text("Order Items", 105, 95, { align: "center" });
        
        // Table headers
        doc.setFillColor(30, 58, 138);
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        
        // Draw header background
        doc.rect(20, 100, 165, 10, "F");
        
        // Draw header text
        doc.text("Item", 25, 107);
        doc.text("Quantity", 95, 107);
        doc.text("Unit Price", 125, 107);
        doc.text("Total", 155, 107);
        
        // Reset text color for table rows
        doc.setTextColor(0, 0, 0);
        doc.setFont("helvetica", "normal");
        
        let y = 110;
        let totalAmount = 0;
        
        // Draw table rows
        order.items.forEach((item, index) => {
          const productName = typeof item.productId === 'object' ? item.productId.name : `Product #${item.productId}`;
          const unitPrice = order.totalAmount ? (order.totalAmount / item.quantity).toFixed(2) : 0;
          const itemTotal = unitPrice * item.quantity;
          totalAmount += parseFloat(itemTotal);
          
          // Alternating row colors
          if (index % 2 === 0) {
            doc.setFillColor(240, 240, 240);
            doc.rect(20, y, 165, 10, "F");
          }
          
          doc.text(productName.substring(0, 35), 25, y + 7); // Truncate long names
          doc.text(item.quantity.toString(), 95, y + 7);
          doc.text(`Rs. ${unitPrice}`, 125, y + 7);
          doc.text(`Rs. ${itemTotal.toFixed(2)}`, 155, y + 7);
          
          y += 10;
          
          // Add a new page if we run out of space
          if (y > 270) {
            doc.addPage();
            y = 20;
          }
        });
        
        // Draw total row
        doc.setFillColor(230, 230, 230);
        doc.rect(20, y, 165, 10, "F");
        doc.setFont("helvetica", "bold");
        doc.text("Total Amount:", 125, y + 7);
        doc.text(formatCurrency(order.totalAmount || 0), 155, y + 7);
      }
      
      // Add footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(
          `Generated on ${new Date().toLocaleString()} - MilkCo Management System`,
          105, 
          doc.internal.pageSize.height - 10, 
          { align: "center" }
        );
      }
      
      doc.save(`MilkCo_Receipt_${order.orderId || order._id}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Failed to generate receipt. Please try again.");
    }
  };

  // ✅ Fixed All Orders Report Download
  const downloadAllOrdersPDF = () => {
    try {
      const doc = new jsPDF();
      
      // Add header
      doc.setFillColor(30, 58, 138); // Blue-900 color
      doc.rect(0, 0, 210, 25, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("MilkCo", 105, 15, { align: "center" });
      
      // Reset text color for rest of document
      doc.setTextColor(0, 0, 0);
      
      // Title
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("DELIVERY HISTORY REPORT", 105, 35, { align: "center" });
      
      // Add report summary
      doc.setFontSize(11);
      doc.roundedRect(14, 40, 182, 32, 3, 3, 'S');
      
      doc.setFont("helvetica", "bold");
      doc.text("Report Summary", 20, 48);
      
      doc.setFont("helvetica", "normal");
      doc.text(`Total Orders: ${filteredOrders.length}`, 20, 56);
      doc.text(`Date Range: ${statusFilter !== 'all' ? `Filtered by ${statusFilter}` : 'All time'}`, 20, 64);
      doc.text(`Generated On: ${new Date().toLocaleString()}`, 120, 56);
      
      doc.setFont("helvetica", "bold");
      doc.text(`Total Revenue: ${formatCurrency(totalRevenue)}`, 120, 64);
      
      // Create manual table (without autoTable)
      // Header row
      const startY = 80;
      doc.setFillColor(30, 58, 138);
      doc.rect(14, startY, 182, 10, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      
      // Header texts
      doc.text("Order ID", 16, startY + 6);
      doc.text("Shop", 41, startY + 6);
      doc.text("Sales Rep", 81, startY + 6);
      doc.text("Status", 121, startY + 6);
      doc.text("Total", 151, startY + 6);
      doc.text("Date", 171, startY + 6);
      
      // Reset text color for table rows
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      
      let y = startY + 10;
      
      // Draw table rows
      filteredOrders.forEach((order, index) => {
        // Row background (alternating)
        if (index % 2 === 0) {
          doc.setFillColor(240, 240, 240);
          doc.rect(14, y, 182, 10, "F");
        }
        
        // Status cell special handling
        const status = order.status || 'Unknown';
        const displayStatus = status.charAt(0).toUpperCase() + status.slice(1);
        
        // Row data
        const orderId = order.orderId || (order._id && order._id.substring(0, 8)) || "N/A";
        const shop = typeof order.shopId === 'object' ? order.shopId.name : `Shop #${order.shopId}`;
        const rep = typeof order.salesRepId === 'object' ? order.salesRepId.name : `Rep #${order.salesRepId}`;
        const total = formatCurrency(order.totalAmount || 0);
        const date = formatDate(order.deliveryInfo?.deliveredAt || order.updatedAt);
        
        doc.text(orderId, 16, y + 6);
        doc.text(shop.length > 18 ? shop.substring(0, 18) + "..." : shop, 41, y + 6);
        doc.text(rep.length > 18 ? rep.substring(0, 18) + "..." : rep, 81, y + 6);
        
        // Special status cell color
        if (status === 'delivered' || status === 'completed') {
          doc.setFillColor(220, 252, 231);
          doc.rect(120, y, 30, 10, "F");
          doc.setTextColor(22, 163, 74);
          doc.text(displayStatus, 121, y + 6);
          doc.setTextColor(0, 0, 0);
        } else if (status === 'cancelled') {
          doc.setFillColor(254, 226, 226);
          doc.rect(120, y, 30, 10, "F");
          doc.setTextColor(220, 38, 38);
          doc.text(displayStatus, 121, y + 6);
          doc.setTextColor(0, 0, 0);
        } else {
          doc.text(displayStatus, 121, y + 6);
        }
        
        doc.text(total, 151, y + 6);
        doc.text(date, 171, y + 6);
        
        y += 10;
        
        // Add a new page if we run out of space
        if (y > 270) {
          doc.addPage();
          
          // Repeat headers on new page
          doc.setFillColor(30, 58, 138);
          doc.rect(14, 20, 182, 10, "F");
          doc.setTextColor(255, 255, 255);
          doc.setFont("helvetica", "bold");
          
          doc.text("Order ID", 16, 26);
          doc.text("Shop", 41, 26);
          doc.text("Sales Rep", 81, 26);
          doc.text("Status", 121, 26);
          doc.text("Total", 151, 26);
          doc.text("Date", 171, 26);
          
          doc.setTextColor(0, 0, 0);
          doc.setFont("helvetica", "normal");
          
          y = 30;
        }
      });
      
      // Total row at the bottom
      doc.setFillColor(200, 200, 200);
      doc.rect(14, y, 182, 12, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("TOTAL", 121, y + 8);
      doc.text(formatCurrency(totalRevenue), 151, y + 8);
      doc.text(`${filteredOrders.length} order(s)`, 171, y + 8);
      
      // Add footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(
          `MilkCo Management System - Page ${i} of ${pageCount}`,
          105, 
          doc.internal.pageSize.height - 10, 
          { align: "center" }
        );
      }
      
      doc.save(`MilkCo_Delivery_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error("Error generating PDF report:", error);
      alert("Failed to generate report. Please try again.");
    }
  };

  const totalRevenue = filteredOrders
    .filter(o => o.status === 'delivered' || o.status === 'completed')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  // Loading state
  if (loading && !orders.length) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <div className="w-64 fixed h-full bg-white shadow-md">
          <DelivarySidebar />
        </div>
        <div className="flex-1 ml-64 flex items-center justify-center">
          <div className="text-center">
            <Loader className="animate-spin h-12 w-12 text-blue-600 mx-auto" />
            <p className="mt-3 text-gray-600">Loading delivery history...</p>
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
      <div className="flex-1 ml-64 px-6 py-6">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 mr-2" />
              <span>{error}</span>
            </div>
            <button 
              onClick={fetchDeliveryHistory}
              className="mt-2 text-sm underline"
            >
              Try again
            </button>
          </div>
        )}
        
        <div className="bg-white rounded-lg shadow-lg mb-6">
          {/* Header */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-blue-600" />
                  Delivery History & Search
                </h2>
                <p className="text-gray-600 mt-1">Search and filter your delivery history</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="bg-blue-50 px-4 py-2 rounded-lg">
                  <p className="text-sm text-blue-600 font-medium">Total Orders: {filteredOrders.length}</p>
                </div>
                <div className="bg-green-50 px-4 py-2 rounded-lg">
                  <p className="text-sm text-green-600 font-medium">Revenue: {formatCurrency(totalRevenue)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="p-6 bg-gray-50">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Search Orders</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by shop, sales rep, or ID..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Download button */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <button
                onClick={downloadAllOrdersPDF}
                disabled={filteredOrders.length === 0}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg flex items-center"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Report ({filteredOrders.length} orders)
              </button>
            </div>
          </div>

          {/* Orders List */}
          <div className="p-6">
            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-500 mb-2">No Orders Found</h3>
                  <p className="text-gray-400">Try adjusting your search criteria or filters.</p>
                </div>
              ) : (
                filteredOrders.map(order => (
                  <div key={order._id} className="bg-gray-50 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className={`flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                            order.status === 'delivered' || order.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : order.status === 'cancelled'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {(order.status === 'delivered' || order.status === 'completed')
                              ? <CheckCircle className="w-4 h-4 mr-1" />
                              : order.status === 'cancelled'
                              ? <XCircle className="w-4 h-4 mr-1" />
                              : <Clock className="w-4 h-4 mr-1" />
                            }
                            {order.status?.charAt(0).toUpperCase() + order.status?.slice(1) || 'Unknown'}
                          </div>
                          <span className="text-gray-500 text-sm">
                            Order #{order.orderId || order._id.substring(0, 8)}
                          </span>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <div className="flex items-center">
                              <Store className="w-4 h-4 text-gray-400 mr-2" />
                              <span className="font-semibold text-gray-800">
                                {typeof order.shopId === 'object' 
                                  ? order.shopId.name 
                                  : `Shop #${order.shopId}`}
                              </span>
                            </div>
                            <div className="flex items-start">
                              <Clock className="w-4 h-4 text-gray-400 mr-2 mt-0.5" />
                              <span className="text-gray-600 text-sm">
                                {formatDate(order.deliveryInfo?.deliveredAt || order.updatedAt)}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center">
                              <span className="text-green-600 font-bold text-lg">
                                {formatCurrency(order.totalAmount || 0)}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <Package className="w-4 h-4 text-gray-400 mr-2" />
                              <span className="text-gray-600">
                                {order.items?.length || 0} items
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => downloadOrderPDF(order)}
                        className="bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center text-sm"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Receipt
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Grabhistory;
