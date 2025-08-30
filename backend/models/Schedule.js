import mongoose from 'mongoose';


const scheduleSchema = new mongoose.Schema({
collector: { type: mongoose.Schema.Types.ObjectId, ref: 'Collector', required: true },
forDate: { type: Date, required: true },
status: { type: String, enum: ['PLANNED', 'ONGOING', 'COMPLETED'], default: 'PLANNED' },
lanesOrder: [String],
requests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Request' }],
startTime: Date,
endTime: Date,
laneProgress: [{ lane: String, completedAt: Date }]
}, { timestamps: true });


export default mongoose.model('Schedule', scheduleSchema);