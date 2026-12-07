import { EventEmitter } from "node:events";

export type RealtimeEventType =
  | "auction_update"
  | "bid_placed"
  | "player_update"
  | "house_update"
  | "allocation_update";

export interface RealtimePayload {
  type: RealtimeEventType;
  timestamp: string;
  message?: string;
}

const globalForBus = globalThis as unknown as {
  __tblRealtimeBus?: EventEmitter;
};

function getBus(): EventEmitter {
  if (!globalForBus.__tblRealtimeBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalForBus.__tblRealtimeBus = emitter;
  }
  return globalForBus.__tblRealtimeBus;
}

export function publishRealtimeEvent(type: RealtimeEventType, message?: string) {
  const payload: RealtimePayload = {
    type,
    timestamp: new Date().toISOString(),
    message,
  };
  getBus().emit("event", payload);
}

export function subscribeRealtimeEvents(listener: (payload: RealtimePayload) => void): () => void {
  const bus = getBus();
  bus.on("event", listener);
  return () => {
    bus.off("event", listener);
  };
}
