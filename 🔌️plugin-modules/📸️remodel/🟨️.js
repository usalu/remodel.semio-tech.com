/** @generated semio actor host shim — implements the pure AND host-async import interfaces
 * (component.wit ~:823 / ~:887). See plugin-web-materialize.ts's hostShimSource doc for the design
 * this file is generated from. */

const guestFaultError = function guestFaultError(bytes) {
  let fault;
  try {
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || typeof value !== "object" || typeof value.code !== "string" || typeof value.message !== "string")
      throw Error("not a fault");
    fault = value;
  } catch {
    fault = { origin: "plugin", code: "plugin.guest-panic", message: "the guest reported an unreadable fault", params: { export: "none" }, retryable: !1 };
  }
  const params = fault.params ?? {}, where = params.file ? ` at ${params.file}:${params.line ?? "?"}:${params.column ?? "?"}` : "", during = `${params.export ?? "none"}${params.event ? ` handling ${params.event}` : ""}`;
  return Object.assign(Error(`${fault.code}: ${fault.message} (${during}${where})`), { fault });
};

export function createActorHost(actorId, activationGeneration) {
  let originalClock;
  function __bindOriginalClock(clock) { if (originalClock || typeof clock !== "function") throw new Error("original-turn.clock-binding-refused"); originalClock = clock; }
  function operationClockUs() { if (!originalClock) throw new Error("original-turn.clock-unbound"); return originalClock(); }
  operationClockUs[Symbol.for("cabiLower")] = ({ memory }) => {
    let view;
    return (binding, returnPointer) => {
      const value = operationClockUs(BigInt.asUintN(64, binding));
      const buffer = memory.buffer;
      if (view?.buffer !== buffer) view = new DataView(buffer);
      const at = returnPointer >>> 0;
      view.setUint8(at, value == null ? 0 : 1);
      if (value != null) view.setBigUint64(Math.ceil((at + 8) / 8) * 8, value, true);
    };
  };
  function actorExecutionClockUs() { return undefined; }
  let originalTurn;
  let originalProducer;
  function __checkoutOriginal(turn) { if (originalTurn || !turn || typeof turn.deadlineUs !== "bigint") throw new Error("original-turn.checkout-refused"); originalTurn = turn; }
  function __returnOriginal(turn) { if (originalTurn !== turn) throw new Error("original-turn.foreign-return"); originalTurn = undefined; const raw = originalProducer; originalProducer = undefined; return raw; }
  function originalCheck() { if (!originalTurn) return 6; if (originalTurn.cancelled) return 1; if (operationClockUs() >= originalTurn.deadlineUs) return 3; return 0; }
  function originalQueryActor(_index) { return -1; }
  function postApplyEdgeContext(_index) { return -1; }
  function operationBegin() { const refused = originalCheck(); if (refused) throw refused; return BigInt(originalTurn.input.grant.maximumCapacityBytes); }
  function operationProgress(completed, total, owned) { const refused = originalCheck(); if (refused) return refused; return owned > BigInt(originalTurn.input.grant.maximumCapacityBytes) ? 2 : 0; }
  function operationAllocation(bytes, owned, next, maximum) { const refused = originalCheck(); if (refused) return refused; const capacity = BigInt(originalTurn.input.grant.maximumCapacityBytes); if (maximum !== capacity) return 4; return owned > capacity || next > capacity - owned ? 2 : 0; }
  function operationReserveReturn(kind, count) { const refused = originalCheck(); if (refused) return refused; return count > BigInt(kind === "bytes" || kind === "string-bytes" ? originalTurn.input.grant.maximumCapacityBytes : originalTurn.input.grant.maximumItems) ? 2 : 0; }
  function operationFinish(owned) { const refused = originalCheck(); if (refused) return refused; return owned > BigInt(originalTurn.input.grant.maximumCapacityBytes) ? 2 : 0; }
  let actorFault;
  function log(level, message) {
    if (level === "error") { if (message.startsWith("original-turn.semantic ")) actorFault = message.slice(23); console.error(`[actor] ${message}`); }
    else console.log(`[actor] ${message}`);
  }
  function __takeActorFault() { const fault = actorFault; actorFault = undefined; return fault; }
  let guestFault;
  function reportFault(bytes) { const error = guestFaultError(bytes); guestFault = error; throw error; }
  function __guestFault() { return guestFault; }

  function nowMs() {
    return BigInt(Date.now());
  }

  function traceSpan(name) {
    if (typeof performance !== "undefined" && typeof performance.mark === "function") performance.mark(name);
  }

  const boundActorId = typeof actorId === "string" && actorId.length > 0 ? actorId : null;
  const boundActivationGeneration = typeof activationGeneration === "bigint" && activationGeneration > 0n ? activationGeneration : null;
  let effectSeq = 0;
  const pendingEffects = new Map();

  function assertHostActivation() {
    if (!boundActorId || boundActivationGeneration === null || boundActivationGeneration > 0xffffffffffffffffn) throw new Error("actor-activation.host-unbound");
  }

  function __resolveEffect(requestId, value) {
    const entry = pendingEffects.get(requestId);
    if (!entry) return;
    pendingEffects.delete(requestId);
    entry.resolve(value);
  }

  function __rejectEffect(requestId, message) {
    const entry = pendingEffects.get(requestId);
    if (!entry) return;
    pendingEffects.delete(requestId);
    entry.reject(new Error(message));
  }

  async function* streamToByteGenerator(body) {
    if (body == null) return;
    if (typeof body[Symbol.asyncIterator] === "function") {
      for await (const chunk of body) {
        if (chunk instanceof Uint8Array) { for (const byte of chunk) yield byte; } else yield chunk;
      }
      return;
    }
    const reader = body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        if (value instanceof Uint8Array) { for (const byte of value) yield byte; } else yield value;
      }
    } finally {
      reader.releaseLock();
    }
  }

  function effectRequest(effect, params) {
    assertHostActivation();
    const requestId = `${boundActorId}:${boundActivationGeneration}:${effect}:${++effectSeq}`;
    return new Promise((resolve, reject) => {
      pendingEffects.set(requestId, { resolve, reject });
      self.postMessage({
        kind: "frame",
        actorId: boundActorId,
        activationGeneration: boundActivationGeneration,
        frame: {
          kind: "Envelope",
          envelope: {
            to: "kernel",
            from: { kind: "actor", id: boundActorId },
            lane: "Background",
            seq: effectSeq,
            deadlineMs: null,
            coalesce: null,
            cancelOf: null,
            payload: { kind: "effect-request", payload: { effect, requestId, params } },
          },
        },
      });
    });
  }

  function postFireAndForget(kind, payload) {
    assertHostActivation();
    self.postMessage({
      kind: "frame",
      actorId: boundActorId,
      activationGeneration: boundActivationGeneration,
      frame: {
        kind: "Envelope",
        envelope: { to: "kernel", from: { kind: "actor", id: boundActorId }, lane: "Background", seq: ++effectSeq, deadlineMs: null, coalesce: null, cancelOf: null, payload: { kind, payload } },
      },
    });
  }

  const call = (effect) => (params) => effectRequest(effect, params);
  const storageRead = call("storage-read");
  const storageWrite = call("storage-write");
  const storageDelete = call("storage-delete");
  const blobLoad = call("blob-load");
  const blobWrite = call("blob-write");
  const blobRead = (hash) => effectRequest("blob-read", { hash }).then(streamToByteGenerator);
  const httpFetch = (params) => effectRequest("http-fetch", params).then((response) => ({ ...response, body: streamToByteGenerator(response.body) }));
  const artifactRead = call("artifact-read");
  const documentWrite = call("artifact-write");
  const linkResolve = (link) => effectRequest("link-resolve", { link });
  const registryQuery = call("registry-query");
  const ioCompose = call("io-compose");
  const ioRun = call("io-run");
  const cacheDerive = call("cache-derive");
  const cacheRead = call("cache-read");
  const invokeExtension = call("invoke-extension");
  const openWindow = call("open-window");
  const openDialog = call("open-dialog");
  const dispatchAction = call("dispatch-action");
  const spawnPluginInstance = call("spawn-plugin-instance");
  const requestFileOpen = call("request-file-open");
  const requestMediaFrames = call("request-media-frames");
  const requestCapability = call("request-capability");
  const spawnJob = (job, kind, input, placement) => effectRequest("spawn-job", { job, kind, input, placement });

  function emit(value) {
    postFireAndForget("effect-emit", value);
  }

  function emitPatch(patch) {
    postFireAndForget("ui-patch-emit", patch);
  }
  return Object.freeze({ __bindOriginalClock, operationClockUs, actorExecutionClockUs, __checkoutOriginal, __returnOriginal, originalQueryActor, postApplyEdgeContext, operationBegin, operationProgress, operationAllocation, operationReserveReturn, operationFinish, log, __takeActorFault, reportFault, __guestFault, nowMs, traceSpan, __resolveEffect, __rejectEffect, storageRead, storageWrite, storageDelete, blobLoad, blobWrite, blobRead, httpFetch, artifactRead, documentWrite, linkResolve, registryQuery, ioCompose, ioRun, cacheDerive, cacheRead, invokeExtension, openWindow, openDialog, dispatchAction, spawnPluginInstance, requestFileOpen, requestMediaFrames, requestCapability, spawnJob, emit, emitPatch });
}
