import PDFDocument from 'pdfkit';
import fs from 'fs';


export const generateCollectionReport = async ({ collector, history, forDate }) => {
await fs.promises.mkdir('./reports', { recursive: true });
const filePath = `./reports/${collector._id}_${new Date(forDate).toISOString().slice(0,10)}.pdf`;
const doc = new PDFDocument({ margin: 36 });
const stream = fs.createWriteStream(filePath);
doc.pipe(stream);


doc.fontSize(18).text(`Collector Daily Report`, { align: 'center' });
doc.moveDown(0.25);
doc.fontSize(12).text(`Collector: ${collector.name}`);
doc.text(`Date: ${new Date(forDate).toDateString()}`);
doc.moveDown();


doc.fontSize(12).text('Farmer | Qty (L) | Price/L | Total | Payment | CollectedAt');
doc.moveTo(36, doc.y).lineTo(559, doc.y).stroke();


let grand = 0;
for (const h of history) {
grand += h.total;
doc.text(`${h.farmer.name} | ${h.quantityLiters} | ${h.pricePerLiter} | ${h.total} | ${h.paymentStatus} | ${new Date(h.collectedAt).toLocaleString()}`);
}


doc.moveDown();
doc.fontSize(14).text(`Grand Total: ${grand}`);
doc.end();


await new Promise((res) => stream.on('finish', res));
return filePath;
};