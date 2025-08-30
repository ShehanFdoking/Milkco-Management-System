import 'dotenv/config';
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import farmerRoutes from './routes/farmerRoutes.js';
import collectorRoutes from './routes/collectorRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import { attachIO } from './utils/notifications.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
attachIO(io);

io.on('connection', (socket) => {
  console.log('Socket connected', socket.id);
  socket.on('join', (room) => socket.join(room));
  socket.on('disconnect', () => console.log('Socket disconnected', socket.id));
});

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/farmers', farmerRoutes);
app.use('/api/collectors', collectorRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/history', historyRoutes);

const PORT = process.env.PORT || 8080;
connectDB().then(() => {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
