import mongoose from 'mongoose';


const historySchema = new mongoose.Schema({
farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'Farmer', required: true },
collector: { type: mongoose.Schema.Types.ObjectId, ref: 'Collector', required: true },
request: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true },
quantityLiters: { type: Number, default: 0 },
pricePerLiter: { type: Number, required: true },
total: { type: Number, required: true },
paymentStatus: { type: String, enum: ['PAID', 'UNPAID'], default: 'UNPAID' },
collectedAt: { type: Date, default: Date.now }
}, { timestamps: true });


export default mongoose.model('History', historySchema);