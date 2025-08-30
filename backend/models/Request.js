import mongoose from 'mongoose';


const requestSchema = new mongoose.Schema({
farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'Farmer', required: true },
collector: { type: mongoose.Schema.Types.ObjectId, ref: 'Collector', required: true },
lane: { type: String, required: true },
status: {
type: String,
enum: ['PENDING', 'ACCEPTED', 'CANCELLED_BY_FARMER', 'CANCELLED_AFTER_ACCEPT', 'COMPLETED'],
default: 'PENDING'
},
forDate: { type: Date, required: true },
acceptedAt: Date,
cancelledAt: Date,
completedAt: Date
}, { timestamps: true });


export default mongoose.model('Request', requestSchema);