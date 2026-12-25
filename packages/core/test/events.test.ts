import assert from "node:assert/strict";
import { describe, test } from "node:test";

// AC5/AC6 exercise the exported EventBus. subscribe()/on() and
// EventBus/createEventBus fallbacks tolerate the spec's naming variants
// without weakening any assertion on delivery, ordering, or isolation.

async function loadCore(): Promise<any> {
  return import("../src/index.js");
}

async function makeBus(): Promise<any> {
  const core = await loadCore();
  const factory = core.createEventBus ?? core.EventBus;
  assert.equal(typeof factory, "function", "index.ts must export EventBus/createEventBus");
  const bus = typeof core.createEventBus === "function" ? core.createEventBus() : new core.EventBus();
  assert.ok(bus && typeof bus === "object", "createEventBus()/new EventBus() must return a bus");
  return bus;
}

function subscribe(bus: any, type: string, handler: any): () => void {
  const fn = bus.subscribe ?? bus.on;
  assert.equal(typeof fn, "function", "EventBus must expose subscribe() (or on())");
  const unsubscribe = fn.call(bus, type, handler);
  assert.equal(typeof unsubscribe, "function", "subscribe() must return an unsubscribe function");
  return unsubscribe;
}

async function publish(bus: any, event: any): Promise<any[]> {
  assert.equal(typeof bus.publish, "function", "EventBus must expose publish()");
  return bus.publish(event);
}

const ISO_8601_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

describe("AC5: EventBus publish envelope, ordering, isolation, and outcomes", () => {
  test("publish delivers an envelope with id, type, source, ISO-8601 timestamp, and exact payload", async () => {
    const bus = await makeBus();
    const seen: any[] = [];
    subscribe(bus, "board.updated", (envelope: any) => {
      seen.push(envelope);
    });

    const outcomes = await publish(bus, {
      type: "board.updated",
      source: "board-service",
      payload: { id: "spec-1", count: 2 },
    });

    assert.equal(seen.length, 1);
    const envelope = seen[0];
    assert.equal(typeof envelope.id, "string");
    assert.ok(envelope.id.length > 0, "envelope id must be a non-empty string");
    assert.equal(envelope.type, "board.updated");
    assert.equal(envelope.source, "board-service");
    assert.match(String(envelope.timestamp), ISO_8601_UTC);
    assert.equal(new Date(envelope.timestamp).toISOString(), envelope.timestamp);
    assert.deepEqual(envelope.payload, { id: "spec-1", count: 2 });
    assert.deepEqual(outcomes, [{ status: "fulfilled", value: undefined }]);
  });

  test("each publish gets a distinct envelope id", async () => {
    const bus = await makeBus();
    const ids: string[] = [];
    subscribe(bus, "tick", (envelope: any) => {
      ids.push(envelope.id);
    });
    await publish(bus, { type: "tick", source: "producer", payload: 1 });
    await publish(bus, { type: "tick", source: "producer", payload: 2 });
    assert.equal(ids.length, 2);
    assert.ok(ids[0].length > 0 && ids[1].length > 0);
    assert.notEqual(ids[0], ids[1]);
  });

  test("subscribers are invoked in subscription order, including an async first subscriber", async () => {
    const bus = await makeBus();
    const invocationOrder: string[] = [];
    subscribe(bus, "ordered", async () => {
      invocationOrder.push("first");
      await new Promise((resolve) => setTimeout(resolve, 10));
      invocationOrder.push("first-completed");
    });
    subscribe(bus, "ordered", () => {
      invocationOrder.push("second");
    });
    subscribe(bus, "ordered", async () => {
      invocationOrder.push("third");
    });

    const outcomes = await publish(bus, { type: "ordered", source: "producer", payload: null });

    assert.deepEqual(
      invocationOrder.filter((entry) => !entry.endsWith("completed")),
      ["first", "second", "third"],
    );
    assert.equal(invocationOrder[invocationOrder.length - 1], "first-completed");
    assert.deepEqual(outcomes.map((o: any) => o.status), ["fulfilled", "fulfilled", "fulfilled"]);
  });

  test("a throwing or rejecting subscriber does not abort subsequent subscribers and outcomes are exact allSettled results", async () => {
    const bus = await makeBus();
    const received: any[] = [];
    subscribe(bus, "fragile", (envelope: any) => {
      received.push(["before", envelope.payload]);
    });
    subscribe(bus, "fragile", () => {
      throw new Error("boom-sync");
    });
    subscribe(bus, "fragile", async () => {
      throw new Error("boom-async");
    });
    subscribe(bus, "fragile", (envelope: any) => {
      received.push(["after", envelope.payload]);
    });

    const outcomes = await publish(bus, {
      type: "fragile",
      source: "producer",
      payload: { exact: ["payload"] },
    });

    assert.deepEqual(received, [
      ["before", { exact: ["payload"] }],
      ["after", { exact: ["payload"] }],
    ]);
    assert.equal(outcomes.length, 4);
    assert.deepEqual(
      outcomes.map((o: any) => o.status),
      ["fulfilled", "rejected", "rejected", "fulfilled"],
    );
    assert.equal(outcomes[0].value, undefined);
    assert.match(String(outcomes[1].reason?.message ?? outcomes[1].reason), /boom-sync/);
    assert.match(String(outcomes[2].reason?.message ?? outcomes[2].reason), /boom-async/);
    assert.equal(outcomes[3].value, undefined);
  });

  test("payloads are structuredClone-isolated: mutation by one subscriber affects neither later subscribers nor the published object", async () => {
    const bus = await makeBus();
    const original = { count: 1, nested: { tags: ["a"] } };
    const seenBySecond: any[] = [];
    subscribe(bus, "mutating", (envelope: any) => {
      envelope.payload.count = 99;
      envelope.payload.nested.tags.push("mutated");
      envelope.payload.nested.injected = true;
    });
    subscribe(bus, "mutating", (envelope: any) => {
      seenBySecond.push(envelope.payload);
    });

    await publish(bus, { type: "mutating", source: "producer", payload: original });

    assert.deepEqual(seenBySecond, [{ count: 1, nested: { tags: ["a"] } }]);
    assert.deepEqual(original, { count: 1, nested: { tags: ["a"] } });
    assert.notEqual(seenBySecond[0], original);
    assert.notEqual(seenBySecond[0].nested, original.nested);
  });

  test("only subscribers of the published type are invoked, and publishing with no subscribers resolves to exactly []", async () => {
    const bus = await makeBus();
    const calls: string[] = [];
    subscribe(bus, "wanted", () => {
      calls.push("wanted");
    });
    subscribe(bus, "other", () => {
      calls.push("other");
    });

    const outcomes = await publish(bus, { type: "wanted", source: "producer", payload: "x" });
    assert.deepEqual(calls, ["wanted"]);
    assert.equal(outcomes.length, 1);

    const emptyBus = await makeBus();
    assert.deepEqual(await publish(emptyBus, { type: "nobody", source: "producer", payload: 1 }), []);
  });

  test("a payload-less publish delivers undefined payload with a fulfilled outcome", async () => {
    const bus = await makeBus();
    const seen: any[] = [];
    subscribe(bus, "bare", (envelope: any) => {
      seen.push(envelope);
    });
    const outcomes = await publish(bus, { type: "bare", source: "producer" });
    assert.equal(seen.length, 1);
    assert.equal(seen[0].payload, undefined);
    assert.deepEqual(outcomes, [{ status: "fulfilled", value: undefined }]);
  });
});

describe("AC6: unsubscribe stops delivery to that subscriber only", () => {
  test("after unsubscribe, later publishes skip that subscriber but still reach others", async () => {
    const bus = await makeBus();
    const counts = { removed: 0, kept: 0 };
    const unsubscribe = subscribe(bus, "evt", () => {
      counts.removed += 1;
    });
    subscribe(bus, "evt", () => {
      counts.kept += 1;
    });

    await publish(bus, { type: "evt", source: "producer", payload: 1 });
    assert.deepEqual(counts, { removed: 1, kept: 1 });

    unsubscribe();
    await publish(bus, { type: "evt", source: "producer", payload: 2 });
    assert.deepEqual(counts, { removed: 1, kept: 2 });
  });

  test("unsubscribing the middle subscriber preserves the exact order of the remaining subscribers", async () => {
    const bus = await makeBus();
    const order: string[] = [];
    subscribe(bus, "evt", () => order.push("first"));
    const unsubscribeMiddle = subscribe(bus, "evt", () => order.push("middle"));
    subscribe(bus, "evt", () => order.push("third"));

    unsubscribeMiddle();
    await publish(bus, { type: "evt", source: "producer", payload: null });
    assert.deepEqual(order, ["first", "third"]);
  });

  test("calling unsubscribe repeatedly is an idempotent no-op and never drops other subscribers", async () => {
    const bus = await makeBus();
    const counts = { removed: 0, kept: 0 };
    const unsubscribe = subscribe(bus, "evt", () => {
      counts.removed += 1;
    });
    subscribe(bus, "evt", () => {
      counts.kept += 1;
    });

    assert.doesNotThrow(() => {
      unsubscribe();
      unsubscribe();
      unsubscribe();
    });
    const outcomes = await publish(bus, { type: "evt", source: "producer", payload: 1 });
    assert.deepEqual(counts, { removed: 0, kept: 1 });
    assert.deepEqual(outcomes.map((o: any) => o.status), ["fulfilled"]);
  });

  test("unsubscribing before any publish means that handler is never invoked", async () => {
    const bus = await makeBus();
    let calls = 0;
    const unsubscribe = subscribe(bus, "evt", () => {
      calls += 1;
    });
    unsubscribe();

    const outcomes = await publish(bus, { type: "evt", source: "producer", payload: 1 });
    assert.equal(calls, 0);
    assert.deepEqual(outcomes, []);
  });

  test("unsubscribing one event type does not affect the same handler subscribed to another type", async () => {
    const bus = await makeBus();
    const calls: string[] = [];
    const handler = (envelope: any) => {
      calls.push(envelope.type);
    };
    const unsubscribeX = subscribe(bus, "type-x", handler);
    subscribe(bus, "type-y", handler);

    unsubscribeX();
    await publish(bus, { type: "type-x", source: "producer", payload: 1 });
    await publish(bus, { type: "type-y", source: "producer", payload: 2 });
    assert.deepEqual(calls, ["type-y"]);
  });

  test("re-subscribing after unsubscribe receives subsequent events again", async () => {
    const bus = await makeBus();
    let calls = 0;
    const handler = () => {
      calls += 1;
    };

    const first = subscribe(bus, "evt", handler);
    await publish(bus, { type: "evt", source: "producer", payload: 1 });
    first();
    await publish(bus, { type: "evt", source: "producer", payload: 2 });
    assert.equal(calls, 1);

    subscribe(bus, "evt", handler);
    await publish(bus, { type: "evt", source: "producer", payload: 3 });
    assert.equal(calls, 2);
  });
});
