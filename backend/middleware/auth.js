import jwt from 'jsonwebtoken';
import Farmer from '../models/Farmer.js';
import Collector from '../models/Collector.js';


export const auth = (roles = []) => async (req, res, next) => {
try {
const header = req.headers.authorization || '';
const token = header.startsWith('Bearer ') ? header.slice(7) : null;
if (!token) return res.status(401).json({ message: 'No token' });
const payload = jwt.verify(token, process.env.JWT_SECRET);


let user = null;
if (payload.role === 'farmer') user = await Farmer.findById(payload.id);
if (payload.role === 'collector') user = await Collector.findById(payload.id);
if (!user) return res.status(401).json({ message: 'User not found' });


req.user = { id: user._id.toString(), role: payload.role };
if (roles.length && !roles.includes(payload.role)) {
return res.status(403).json({ message: 'Forbidden' });
}
next();
} catch (e) {
res.status(401).json({ message: 'Invalid token' });
}
};


export const signToken = (id, role) =>
jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });