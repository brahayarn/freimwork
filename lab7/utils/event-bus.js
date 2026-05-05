import { EventEmitter } from 'events';

export const eventBus = new EventEmitter();

export const EVENTS = {
  CREATED: 'item:created',
  UPDATED: 'item:updated',
  DELETED: 'item:deleted',
};
