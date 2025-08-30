let io = null;
export const attachIO = (_io) => { io = _io; };
export const getIO = () => io;


export const notifyCollectorNewRequest = (collectorId, payload) => {
io?.to(`collector:${collectorId}`).emit('request:new', payload);
};
export const notifyCollectorCancel = (collectorId, payload) => {
io?.to(`collector:${collectorId}`).emit('request:cancel', payload);
};
export const notifyFarmerRideEvent = (farmerId, payload) => {
io?.to(`farmer:${farmerId}`).emit('ride:event', payload);
};
export const notifyDashboardUpdate = (collectorId) => {
io?.to(`collector:${collectorId}`).emit('dashboard:update');
};