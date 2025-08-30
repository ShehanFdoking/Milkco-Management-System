import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';


const farmerSchema = new mongoose.Schema({
name: { type: String, required: true },
phone: { type: String, required: true, unique: true },
password: { type: String, required: true },
location: {
address: String,
lat: Number,
lng: Number
},
role: { type: String, default: 'farmer' }
}, { timestamps: true });


farmerSchema.pre('save', async function(next) {
if (!this.isModified('password')) return next();
const salt = await bcrypt.genSalt(10);
this.password = await bcrypt.hash(this.password, salt);
next();
});


farmerSchema.methods.comparePassword = function(pw) {
return bcrypt.compare(pw, this.password);
};


export default mongoose.model('Farmer', farmerSchema);