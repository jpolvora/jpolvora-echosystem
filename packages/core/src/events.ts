import { randomUUID } from "node:crypto";

export interface DomainEvent<Payload = unknown> {
  type: string;
  source: string;
  payload?: Payload;
}

export interface EventEnvelope<Payload = unknown> extends DomainEvent<Payload> {
  id: string;
  timestamp: string;
}

export type EventHandler<Payload = unknown> = (
  envelope: EventEnvelope<Payload>,
) => void | Promise<void>;

export class EventBus {
  private readonly subscribers = new Map<string, EventHandler<any>[]>();

  subscribe<Payload = unknown>(
    type: string,
    handler: EventHandler<Payload>,
  ): () => void {
    const list = this.subscribers.get(type) ?? [];
    list.push(handler as EventHandler<any>);
    this.subscribers.set(type, list);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      const current = this.subscribers.get(type);
      if (!current) return;
      const at = current.indexOf(handler as EventHandler<any>);
      if (at !== -1) current.splice(at, 1);
    };
  }

  on<Payload = unknown>(type: string, handler: EventHandler<Payload>): () => void {
    return this.subscribe(type, handler);
  }

  async publish<Payload = unknown>(
    event: DomainEvent<Payload> & Partial<Pick<EventEnvelope<Payload>, "id" | "timestamp">>,
  ): Promise<PromiseSettledResult<void>[]> {
    const envelope: EventEnvelope<Payload> = {
      id: event.id ?? randomUUID(),
      type: event.type,
      source: event.source,
      timestamp: event.timestamp ?? new Date().toISOString(),
      payload: event.payload as Payload,
    };
    const handlers = [...(this.subscribers.get(event.type) ?? [])];
    // Each subscriber gets its own structuredClone of the payload, so a
    // mutating (or throwing) subscriber cannot affect later subscribers.
    return Promise.allSettled(
      handlers.map(async (handler) => {
        await handler({ ...envelope, payload: structuredClone(envelope.payload) });
      }),
    );
  }
}

export function createEventBus(): EventBus {
  return new EventBus();
}
