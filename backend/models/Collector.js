import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';


const collectorSchema = new mongoose.Schema({
name: { type: String, required: true },
phone: { type: String, required: true, unique: true },
password: { type: String, required: true },
assignedLanes: [{ type: String }],
role: { type: String, default: 'collector' }
}, { timestamps: true });


collectorSchema.pre('save', async function(next) {
if (!this.isModified('password')) return next();
const salt = await bcrypt.genSalt(10);
this.password = await bcrypt.hash(this.password, salt);
next();
});


collectorSchema.methods.comparePassword = function(pw) {
return bcrypt.compare(pw, this.password);
};


export default mongoose.model('Collector', collectorSchema);