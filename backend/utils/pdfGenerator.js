const PDFDocument = require('pdfkit');
const fs = require('fs');

const generateCollectionHistory = async (history, collectorName) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const buffers = [];
    
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      resolve(pdfData);
    });
    
    doc.fontSize(20).text(`Milk Collection History - ${collectorName}`, { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString()}`, { align: 'right' });
    doc.moveDown();
    
    // Table header
    doc.fontSize(14).text('Date', 50, 150, { width: 100, align: 'left' });
    doc.text('Farmer', 150, 150, { width: 150, align: 'left' });
    doc.text('Quantity (L)', 300, 150, { width: 100, align: 'left' });
    doc.text('Price ($)', 400, 150, { width: 100, align: 'left' });
    doc.text('Status', 500, 150, { width: 100, align: 'left' });
    
    // Table content
    let yPosition = 180;
    history.forEach(record => {
      doc.fontSize(12).text(record.date.toLocaleDateString(), 50, yPosition, { width: 100, align: 'left' });
      doc.text(record.farmerId.name, 150, yPosition, { width: 150, align: 'left' });
      doc.text(record.quantity.toString(), 300, yPosition, { width: 100, align: 'left' });
      doc.text(record.price.toFixed(2), 400, yPosition, { width: 100, align: 'left' });
      doc.text(record.paymentStatus, 500, yPosition, { width: 100, align: 'left' });
      yPosition += 30;
    });
    
    doc.end();
  });
};

const generateOrderHistory = async (orders, salesRepName) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const buffers = [];
    
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      resolve(pdfData);
    });
    
    doc.fontSize(20).text(`Order History - ${salesRepName}`, { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString()}`, { align: 'right' });
    doc.moveDown();
    
    // Table header
    doc.fontSize(14).text('Shop', 50, 150, { width: 150, align: 'left' });
    doc.text('Items', 200, 150, { width: 150, align: 'left' });
    doc.text('Total ($)', 350, 150, { width: 100, align: 'left' });
    doc.text('Status', 450, 150, { width: 100, align: 'left' });
    
    // Table content
    let yPosition = 180;
    orders.forEach(order => {
      const itemsText = order.items.map(item => `${item.productId.name} (${item.quantity})`).join(', ');
      doc.fontSize(12).text(order.shopId.name, 50, yPosition, { width: 150, align: 'left' });
      doc.text(itemsText, 200, yPosition, { width: 150, align: 'left' });
      doc.text(order.totalAmount.toFixed(2), 350, yPosition, { width: 100, align: 'left' });
      doc.text(order.status, 450, yPosition, { width: 100, align: 'left' });
      yPosition += 30;
    });
    
    doc.end();
  });
};

const generateInventoryLog = async (logs, managerName) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const buffers = [];
    
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      resolve(pdfData);
    });
    
    doc.fontSize(20).text(`Inventory Log - ${managerName}`, { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString()}`, { align: 'right' });
    doc.moveDown();
    
    // Table header
    doc.fontSize(14).text('Product', 50, 150, { width: 150, align: 'left' });
    doc.text('Added', 200, 150, { width: 100, align: 'left' });
    doc.text('Remaining', 300, 150, { width: 100, align: 'left' });
    
    // Table content
    let yPosition = 180;
    logs.forEach(log => {
      doc.fontSize(12).text(log.productId.name, 50, yPosition, { width: 150, align: 'left' });
      doc.text(log.addedQuantity.toString(), 200, yPosition, { width: 100, align: 'left' });
      doc.text(log.remainingQuantity.toString(), 300, yPosition, { width: 100, align: 'left' });
      yPosition += 30;
    });
    
    doc.end();
  });
};

const generateOrders = async (orders, managerName) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const buffers = [];
    
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      resolve(pdfData);
    });
    
    doc.fontSize(20).text(`Orders - ${managerName}`, { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString()}`, { align: 'right' });
    doc.moveDown();
    
    // Table header
    doc.fontSize(14).text('Shop', 50, 150, { width: 150, align: 'left' });
    doc.text('Sales Rep', 200, 150, { width: 150, align: 'left' });
    doc.text('Items', 350, 150, { width: 150, align: 'left' });
    doc.text('Total ($)', 500, 150, { width: 100, align: 'left' });
    doc.text('Status', 600, 150, { width: 100, align: 'left' });
    
    // Table content
    let yPosition = 180;
    orders.forEach(order => {
      const itemsText = order.items.map(item => `${item.productId.name} (${item.quantity})`).join(', ');
      doc.fontSize(12).text(order.shopId.name, 50, yPosition, { width: 150, align: 'left' });
      doc.text(order.salesRepId.name, 200, yPosition, { width: 150, align: 'left' });
      doc.text(itemsText, 350, yPosition, { width: 150, align: 'left' });
      doc.text(order.totalAmount.toFixed(2), 500, yPosition, { width: 100, align: 'left' });
      doc.text(order.status, 600, yPosition, { width: 100, align: 'left' });
      yPosition += 30;
    });
    
    doc.end();
  });
};

const generateDeliveryHistory = async (deliveries, deliveryPersonName) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const buffers = [];
    
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      resolve(pdfData);
    });
    
    doc.fontSize(20).text(`Delivery History - ${deliveryPersonName}`, { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString()}`, { align: 'right' });
    doc.moveDown();
    
    // Table header
    doc.fontSize(14).text('Shop', 50, 150, { width: 150, align: 'left' });
    doc.text('Delivery Date', 200, 150, { width: 150, align: 'left' });
    doc.text('Amount ($)', 350, 150, { width: 100, align: 'left' });
    doc.text('Status', 450, 150, { width: 100, align: 'left' });
    
    // Table content
    let yPosition = 180;
    deliveries.forEach(delivery => {
      doc.fontSize(12).text(delivery.shopId.name, 50, yPosition, { width: 150, align: 'left' });
      doc.text(delivery.deliveryDate.toLocaleDateString(), 200, yPosition, { width: 150, align: 'left' });
      doc.text(delivery.amount.toFixed(2), 350, yPosition, { width: 100, align: 'left' });
      doc.text(delivery.status, 450, yPosition, { width: 100, align: 'left' });
      yPosition += 30;
    });
    
    doc.end();
  });
};

module.exports = {
  generateCollectionHistory,
  generateOrderHistory,
  generateInventoryLog,
  generateOrders,
  generateDeliveryHistory,
};