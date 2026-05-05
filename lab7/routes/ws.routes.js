import * as deviceService from '#services/device.service';
import { eventBus, EVENTS } from '#utils/event-bus';

export async function wsRoutes(fastify) {
  fastify.get('/ws', { websocket: true }, async (socket) => {
    const send = (payload) => {
      try {
        socket.send(JSON.stringify(payload));
      } catch (err) {
        fastify.log.warn({ err }, 'WS send failed');
      }
    };

    const items = await deviceService.getDevices(null);
    send({ event: 'snapshot', data: items });

    const onCreated = (data) => send({ event: 'created', data });
    const onUpdated = (data) => send({ event: 'updated', data });
    const onDeleted = (id) => send({ event: 'deleted', id });

    eventBus.on(EVENTS.CREATED, onCreated);
    eventBus.on(EVENTS.UPDATED, onUpdated);
    eventBus.on(EVENTS.DELETED, onDeleted);

    socket.on('close', () => {
      eventBus.off(EVENTS.CREATED, onCreated);
      eventBus.off(EVENTS.UPDATED, onUpdated);
      eventBus.off(EVENTS.DELETED, onDeleted);
    });
  });
}
