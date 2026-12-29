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
  const params = fault.params ?? {}, where = params.file ? ` at ${params.file}:${params.line ?? "?"}:${params.column ?? "?"}` : "", during = `${params.export ?? "none"}${params.event ? ` handling ${params.event}` : ""}`, trap = fault.code === "plugin.guest-panic" ? { cause: new WebAssembly.RuntimeError(fault.message) } : void 0;
  return Object.assign(Error(`${fault.code}: ${fault.message} (${during}${where})`, trap), { fault });
};
function offloadWorker(scope) {
  let instance;
  scope.onmessage = async (event) => {
    const { module, task, input } = event.data;
    let answer = new Uint8Array(0);
    try {
      instance ??= (async () => {
        const imports = {};
        for (const row of WebAssembly.Module.imports(module))
          (imports[row.module] ??= {})[row.name] = () => {
            throw Error(`offload.import ${row.name}`);
          };
        const exports = (await WebAssembly.instantiate(module, imports)).exports;
        exports._initialize?.();
        return exports;
      })();
      const exports = await instance, name = new TextEncoder().encode(task), at = exports.offload_reserve(name.length + input.length) >>> 0, view = new Uint8Array(exports.memory.buffer, at, name.length + input.length);
      view.set(name);
      view.set(input, name.length);
      const held = BigInt.asUintN(64, exports.offload_run(name.length));
      answer = new Uint8Array(exports.memory.buffer, Number(held >> 32n), Number(held & 0xffffffffn)).slice();
    } catch (error) {
      instance = void 0;
      console.warn(`[offload] ${error}`);
    }
    scope.postMessage(answer, [answer.buffer]);
  };
}
function createOffload(url, worker, scope = globalThis, abandonMs = 1e4) {
  const helpers = [], answers = new Map, asked = new Map;
  let module, loading = !1, failures = 0, next = 0n, script, sweeper;
  const size = () => {
    const cores = scope.navigator?.hardwareConcurrency ?? 1, memory = scope.navigator?.deviceMemory ?? 8;
    return Math.max(0, Math.min(cores - 2, memory >= 8 ? 4 : memory >= 4 ? 2 : 0));
  }, load = () => {
    loading = !0;
    Promise.resolve(scope.fetch(url)).then(async (response) => {
      if (!response.ok)
        throw Error(`${response.status}`);
      module = await scope.WebAssembly.compile(await response.arrayBuffer());
    }).catch((error) => {
      failures = 1 / 0;
      console.info(`[offload] unavailable: ${error}`);
    });
  }, retire = (helper) => {
    helper.worker.terminate();
    helpers.splice(helpers.indexOf(helper), 1);
    if (helpers.length === 0 && sweeper !== void 0) {
      scope.clearInterval(sweeper);
      sweeper = void 0;
    }
  }, settle = (helper, answer) => {
    if (answers.has(helper.ticket))
      answers.set(helper.ticket, answer);
    helper.ticket = 0n;
    helper.used = scope.Date.now();
  }, sweep = () => {
    const now = scope.Date.now();
    for (const helper of [...helpers]) {
      if (now - (helper.ticket === 0n ? helper.used : asked.get(helper.ticket) ?? 0) < abandonMs)
        continue;
      answers.delete(helper.ticket);
      asked.delete(helper.ticket);
      retire(helper);
    }
  }, spawn = () => {
    script ??= scope.URL.createObjectURL(new scope.Blob([`(${worker.toString()})(self);`], { type: "text/javascript" }));
    const helper = { worker: new scope.Worker(script), ticket: 0n, used: scope.Date.now() };
    helper.worker.onmessage = (event) => settle(helper, event.data);
    helper.worker.onerror = () => {
      failures += 1;
      settle(helper, new Uint8Array(0));
      retire(helper);
    };
    helpers.push(helper);
    sweeper ??= scope.setInterval(sweep, abandonMs / 5);
    return helper;
  };
  return {
    capacity() {
      if (typeof scope.Worker !== "function" || failures > 1 || size() === 0)
        return 0;
      if (module === void 0) {
        if (!loading)
          load();
        return 0;
      }
      return size();
    },
    submit(task, input) {
      if (module === void 0 || failures > 1)
        return 0n;
      const idle = helpers.find((helper) => helper.ticket === 0n);
      if (!idle && helpers.length >= size())
        return 0n;
      try {
        const helper = idle ?? spawn(), owned = input.slice(), ticket = ++next;
        helper.ticket = ticket;
        answers.set(ticket, void 0);
        asked.set(ticket, scope.Date.now());
        helper.worker.postMessage({ module, task, input: owned }, [owned.buffer]);
        return ticket;
      } catch (error) {
        failures = 1 / 0;
        console.info(`[offload] unavailable: ${error}`);
        return 0n;
      }
    },
    poll(ticket) {
      if (!answers.has(ticket))
        return new Uint8Array(0);
      const answer = answers.get(ticket);
      if (answer === void 0) {
        asked.set(ticket, scope.Date.now());
        return;
      }
      if (answer.length === 0)
        failures += 1;
      answers.delete(ticket);
      asked.delete(ticket);
      return answer;
    }
  };
}
const offload = createOffload(new URL("./offload.wasm", import.meta.url).href, offloadWorker);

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
  function offloadCapacity() { return offload.capacity(); }
  function offloadSubmit(task, input) { return offload.submit(task, input); }
  function offloadPoll(ticket) { return offload.poll(BigInt.asUintN(64, ticket)); }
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
  return Object.freeze({ __bindOriginalClock, operationClockUs, actorExecutionClockUs, offloadCapacity, offloadSubmit, offloadPoll, __checkoutOriginal, __returnOriginal, originalQueryActor, postApplyEdgeContext, operationBegin, operationProgress, operationAllocation, operationReserveReturn, operationFinish, log, __takeActorFault, reportFault, __guestFault, nowMs, traceSpan, __resolveEffect, __rejectEffect, storageRead, storageWrite, storageDelete, blobLoad, blobWrite, blobRead, httpFetch, artifactRead, documentWrite, linkResolve, registryQuery, ioCompose, ioRun, cacheDerive, cacheRead, invokeExtension, openWindow, openDialog, dispatchAction, spawnPluginInstance, requestFileOpen, requestMediaFrames, requestCapability, spawnJob, emit, emitPatch });
}
