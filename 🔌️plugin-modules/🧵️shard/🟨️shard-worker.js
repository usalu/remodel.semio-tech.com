/** @generated semio shard worker (H2 — bounded pool, actorId-multiplexed) */
import { monotonicClock } from "../🪞️vendor/🤝️bytecode-alliance/🪟️preview2-shim/clocks.js";
const operationClockUs = () => monotonicClock.now() / 1000n;
// 🩺️ SHARED-PRESENCE-SESSION-COLORS-AND-UNIVERSAL-ARTIFACT-CREATION (1-B): raise the captured-frame
// cap BEFORE anything else runs so a deep guest recursion's real stack survives `error.stack`
// instead of being truncated to V8's 10-frame default — this worker's stack is otherwise destroyed
// before `ShardClient` ever sees it (the main thread only ever saw one frame: `at worker.onmessage`).
Error.stackTraceLimit = 200;

// 🧪️ terra-web-bridges: explicit JSPI capability gate — see this file's own header doc ("what must
// change" #1 in 📓️terra-jco-spike-report.md). Every plugin component this worker will ever `import()`
// is fully async-lifted, and jco's glue for that unconditionally needs `WebAssembly.Suspending`/
// `WebAssembly.promising`; without them the FIRST `import()` throws `TypeError: WebAssembly.Suspending
// is not a constructor` at module top-level, before any plugin call — an opaque failure the spike
// reproduced verbatim under plain Node 24. Posting a `"trap"` BEFORE throwing gives `ShardClient`'s
// `onActorTrap` its best chance at a readable message even where a cross-context Worker `onerror`
// gets redacted to `"undefined undefined undefined"` (also reproduced by the spike) — `actorId: "*"`
// is a worker-wide sentinel, not a real actor, since no actor has activated yet at this point.
if (typeof WebAssembly === "undefined" || typeof WebAssembly.Suspending !== "function" || typeof WebAssembly.promising !== "function") {
  const message = "semio shard worker: this browser/engine lacks JavaScript Promise Integration (JSPI) — WebAssembly.Suspending/WebAssembly.promising are required to run semio's async-lifted plugin components and there is no fallback. Use Chrome or Edge 137, Firefox 153, Safari or iOS 27, or newer; Node.js needs --experimental-wasm-jspi.";
  self.postMessage({ kind: "trap", actorId: "*", activationGeneration: null, message });
  throw new Error(message);
}

// 🩺️ Nothing inside a Worker is visible from the page unless the worker says it: an exception that
// escapes a message handler, or a promise nobody awaits, reaches the parent as an `ErrorEvent` whose
// `message` the platform routinely redacts to nothing (exactly what the 2026-09-05 boot logged, four
// times, with no other evidence). These three variables are the breadcrumb trail — updated at every
// boundary so a fault report names the phase, the actor and the module URL it died on — and the two
// global listeners below are what turn an otherwise-anonymous `Event` into a readable payload on the
// host side. Registered BEFORE the "message" listener so a permissive test stub that keeps only the
// last handler still keeps the dispatcher.
let faultPhase = "bootstrap";
let faultActorId = null;
let faultModuleUrl = null;

function describeFault(value) {
  if (value instanceof Error) return { message: value.message, stack: value.stack };
  if (value && typeof value === "object" && (typeof value.stack === "string" || typeof value.message === "string")) return { message: String(value), stack: typeof value.stack === "string" ? value.stack : undefined };
  if (value && typeof value === "object") { try { return { message: JSON.stringify(value) }; } catch { return { message: String(value) }; } }
  return { message: String(value) };
}

function reportWorkerFault(source, value, event) {
  const reason = value !== undefined && value !== null ? value : event && typeof event.message === "string" && event.message.length > 0 ? event.message : value;
  const described = describeFault(reason);
  self.postMessage({
    kind: "worker-fault",
    source,
    phase: faultPhase,
    actorId: faultActorId,
    moduleUrl: faultModuleUrl,
    message: described.message,
    stack: described.stack,
    filename: event && typeof event.filename === "string" ? event.filename : undefined,
    lineno: event && typeof event.lineno === "number" ? event.lineno : undefined,
    fault: reason && typeof reason === "object" && reason.fault && typeof reason.fault.code === "string" ? reason.fault : undefined,
  });
}

self.addEventListener("error", (event) => reportWorkerFault("error", event && event.error, event));
self.addEventListener("unhandledrejection", (event) => reportWorkerFault("unhandledrejection", event && event.reason, null));

const actors = new Map(); // actorId -> { api, moduleUrl }
const activatingActors = new Set();
let lastActivationGeneration = 0n;
const inFlightTurnActors = new Set();
// 🚦️ One crossing at a time per actor: a later turn, frame or codec message WAITS behind the running one (FIFO) instead of being refused, because prototype turns last seconds and
// the host legitimately posts the next crossing (ui acks, drive, lifecycle) while one is still running. The guest itself refuses overlapping calls, so this is the single admission point.
const actorTurnTails = new Map();
async function enterActorTurn(actorId) {
  const previous = actorTurnTails.get(actorId) ?? Promise.resolve();
  let leave;
  const mine = new Promise((resolve) => { leave = resolve; });
  const tail = previous.then(() => mine);
  actorTurnTails.set(actorId, tail);
  await previous;
  inFlightTurnActors.add(actorId);
  return () => { inFlightTurnActors.delete(actorId); leave(); if (actorTurnTails.get(actorId) === tail) actorTurnTails.delete(actorId); };
}
let turnSeq = 0;
let heartbeatSabView = null;
let heartbeatShardIndex = -1;
// 📤️ Per-chunk byte cap of the segmented-download lane, interpolated from the ONE schema-owned chunk
// contract (`🎭️actor/📮️shard-client/📤️segmented-download/🧫️fixtures/🔣️.json`'s `contract`, mirrored by
// `SEGMENTED_DOWNLOAD_CONTRACT`) that the guest producer slices by and the host drain admits against —
// never a literal of this worker's own.
const SEGMENTED_DOWNLOAD_CHUNK_BYTES = 4096;
// 🫀️ Progress-heartbeat cadence, interpolated from the ONE schema-owned liveness policy
// (`🎭️actor/📮️shard-client/🧫️fixtures/🔣️.json`'s `policy`, mirrored by `SHARD_LIVENESS_POLICY`) the
// host watchdog reads — never a literal of this worker's own.
const PROGRESS_HEARTBEAT_INTERVAL_MS = 1000;
// 🚚️ The worker-owned MoreWork drive, interpolated from `SHARD_TURN_GUEST_COST_MS`/
// `SHARD_TURN_DRIVE_STEP_CEILING` — the MEASURED cost of one whole guest turn, which is what the
// drive's step ceiling is derived FROM. Twin of `🎭️actor/🖼️wire-turn/🟦️.ts`'s
// `driveShardTurnMoreWorkV1`/`shardTurnDriveStepsV1`, which own the law.
const GUEST_TURN_COST_MS = 13;
const DRIVE_STEP_CEILING = 512;
let progressHandle = null;
let inFlightRequests = 0;
//#region drive-input-scope
// 📬️ Host input interrupts a worker-owned drive, scoped by who it is addressed to. One worker serves
// several actors (procedural, its request actors), so a counter bumped by every message cut a request
// actor's drive to one pump per crossing whenever any OTHER actor was talking (brep: polls=1,
// stopped=input, 64 turns spent). A message addressed to an actor moves only that actor's counter; a
// message addressed to no actor (a heartbeat, a kind this worker has never heard of) is still the host
// speaking and moves the shared counter every drive reads. The drive's step ceiling still bounds it.
let hostInputSeq = 0;
const hostActorInputSeq = new Map();
function noteHostInput(actorId) {
  if (typeof actorId !== "string") { hostInputSeq += 1; return { shared: hostInputSeq, actor: 0 }; }
  const actor = (hostActorInputSeq.get(actorId) ?? 0) + 1;
  hostActorInputSeq.set(actorId, actor);
  return { shared: hostInputSeq, actor };
}
function hostInputMoved(mark, actorId) {
  return hostInputSeq !== mark.shared || (hostActorInputSeq.get(actorId) ?? 0) !== mark.actor;
}
//#endregion drive-input-scope

// 📨️ terra-web-shardframe: ShardFrame::Grant/Envelope support — see this file's own header doc.
const MAINTENANCE_LANE_DEFAULT_BUDGET = { fuel: 80000000, wallMs: 200, memoryBytes: 256 * 1024 * 1024, uiNodes: 4000, mailboxLen: 1024, maxEffects: 512, maxPatchBytes: 2097152,maxFrames:8 };
const SHARD_FRAME_LANE_ORDER = ["Interactive", "UserVisible", "Background", "Maintenance"];
const grantedBudgets = new Map(); // actorId -> last ShardFrame::Grant budget, mirrors ShardLoop::granted_budgets

function orderEnvelopesByLane(envelopes) {
  return envelopes
    .map((envelope, index) => ({ envelope, index }))
    .sort((left, right) => {
      const rank = SHARD_FRAME_LANE_ORDER.indexOf(left.envelope.lane) - SHARD_FRAME_LANE_ORDER.indexOf(right.envelope.lane);
      return rank !== 0 ? rank : left.index - right.index;
    })
    .map((entry) => entry.envelope);
}

// 🧠️ Mirrors 🧵️shard-client.ts's interpretShardFrame — see that function's own doc for the semantics.
function interpretFrame(frame, actorId) {
  switch (frame.kind) {
    case "Register":
      return { action: "register" };
    case "Unregister":
      return { action: "unregister" };
    case "Grant":
      grantedBudgets.set(frame.actor, frame.budget);
      return { action: "runEnvelopes", budget: frame.budget, envelopes: orderEnvelopesByLane(frame.envelopes) };
    case "Envelope":
      return { action: "runEnvelopes", budget: grantedBudgets.has(actorId) ? grantedBudgets.get(actorId) : MAINTENANCE_LANE_DEFAULT_BUDGET, envelopes: [frame.envelope] };
    default:
      return { action: "unknown" };
  }
}

// 🫀️ ONE beat door for every liveness signal this worker emits. It advances the sequence and mirrors
// it into the shared `Atomics` slot, and it RETURNS the beat instead of posting it — because a beat
// taken at a boundary that is about to cross anyway rides the crossing (`reply`/`replyError` carry
// `beat`), and a message that carries liveness is one message, not two.
//
// 🐛️ It used to post unconditionally, so every turn crossing cost THREE main-thread messages: a
// start-of-request `heartbeat`, a `turn-step` `heartbeat`, and the `result` itself — on a main
// thread the hop measurement shows is the binding constraint
// (`📓️reactor-reconcile-spin-2026-09-14.md` §7 item 3, which named this and left it). Neither posted
// beat told the host anything the reply does not: `ShardClient.noteLiveness` treats EVERY inbound
// message as proof of life, and the request's own start instant already counts as proven-alive in
// `evaluateShardLiveness`. What is NOT foldable is a beat with no crossing to ride — `loadActor`'s
// await boundaries and the while-busy ticker — so those still call `postBeat`.
function beat(phase) {
  turnSeq += 1;
  if (heartbeatSabView) Atomics.store(heartbeatSabView, heartbeatShardIndex, turnSeq);
  return { turnSeq, phase: phase === undefined ? null : phase };
}

function postBeat(phase) {
  self.postMessage({ kind: "heartbeat", ...beat(phase) });
}

// 🫀️ The whole busy-versus-dead discriminator: while ANY request is outstanding, an interval beats
// every PROGRESS_HEARTBEAT_INTERVAL_MS. A worker legitimately parked on one multi-second `await`
// (fetching, compiling and instantiating a multi-MB wasm component) still runs its event loop, so it
// keeps beating and the host's watchdog keeps its miss count at zero; a worker wedged inside
// synchronous guest code cannot run this callback at all, so it still dies after the same
// `missedLimit` windows. Guarded on `setInterval` existing so a bare VM/test context is unaffected.
function beginRequest() {
  inFlightRequests += 1;
  if (progressHandle !== null || typeof setInterval !== "function") return;
  progressHandle = setInterval(() => postBeat("progress"), PROGRESS_HEARTBEAT_INTERVAL_MS);
}

function endRequest() {
  inFlightRequests -= 1;
  if (inFlightRequests > 0 || progressHandle === null) return;
  clearInterval(progressHandle);
  progressHandle = null;
}

// ⏱️ The ONE clock this worker shares with the page. A Worker's `performance.now()` counts from its
// OWN `timeOrigin`, so only `timeOrigin + now()` — the same Unix-epoch millisecond on both sides at
// sub-millisecond resolution — lets the CROSSINGS be measured (post → receive, reply → receive)
// rather than inferred by subtracting the parts from the whole. Twin of
// `🔨️modules/⏱️trace/🟦️.ts`'s `hopTraceEpochNowMs`, which is what reads these back on the page.
const hopEpochNow = () => (typeof performance === "object" && typeof performance.now === "function" ? (typeof performance.timeOrigin === "number" ? performance.timeOrigin : 0) + performance.now() : Date.now());

// 🏷️ The ONE spelling of a turn status. jco lifts `more-work` kebab-cased, the host's own fixtures
// spell it `moreWork`, and `🖼️wire-turn/🟦️.ts`'s `wireTurnStatusTag` reconciles both — this is its
// verbatim twin, because a drive that misreads the status would hand back a turn nobody asked for.
function shardTurnStatusTag(result) {
  const tag = result && typeof result === "object" && result.status && typeof result.status === "object" ? result.status.tag : undefined;
  return typeof tag === "string" ? tag.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase() : "";
}

// 🤫️ Whether ONE reactor turn result carried nothing the host could act on: no ui patch, no effect,
// no presence, no wake, neither receipt, and both ingress lanes idle. Every field of `turn-result`
// (`🔌️plugin/🧬️schema/📜️reactor.wit`) is named here on purpose — a carrier this predicate forgot would be
// DROPPED by the drive below, so the list is exhaustive by construction and asserted as such by
// `🎭️actor/🖼️wire-turn/🟦️.ts`'s law. `fuelUsed` is the one field with no host reader.
function shardTurnCarriesNothing(result, heldCommand) {
  if (!result || typeof result !== "object") return false;
  if (!Array.isArray(result.uiPatches) || result.uiPatches.length !== 0) return false;
  if (!Array.isArray(result.effects) || result.effects.length !== 0) return false;
  if (result.presence !== undefined && (!Array.isArray(result.presence) || result.presence.length !== 0)) return false;
  if (result.nextWake !== null && result.nextWake !== undefined) return false;
  if (result.lifecycleReceipt !== undefined && result.lifecycleReceipt !== null) return false;
  if (result.uiPatchReceipt !== undefined && result.uiPatchReceipt !== null) return false;
  if (result.surfaceViewReceipt !== undefined && result.surfaceViewReceipt !== null) return false;
  if (!result.commandIngress || (result.commandIngress.tag !== "idle" && !(heldCommand && result.commandIngress.tag === "command-pending"))) return false;
  if (!result.coldPairIngress || result.coldPairIngress.tag !== "idle") return false;
  return true;
}

// 🚚️ The drive's two bounds, DERIVED from the wall the host granted for this crossing and what one
// guest turn measures — never a constant of this worker's own. Verbatim twins of
// `🎭️actor/🖼️wire-turn/🟦️.ts`'s `shardTurnDriveStepsV1`/`shardTurnDriveBudgetMsV1`.
function shardTurnDriveSteps(grantWallMs, guestTurnCostMs) {
  if (!Number.isFinite(grantWallMs) || !Number.isFinite(guestTurnCostMs) || guestTurnCostMs <= 0) return 1;
  return Math.max(1, Math.min(DRIVE_STEP_CEILING, Math.floor(grantWallMs / guestTurnCostMs)));
}

function shardTurnDriveBudgetMs(grantWallMs, guestTurnCostMs) {
  if (!Number.isFinite(grantWallMs) || grantWallMs <= 0) return Math.max(0, guestTurnCostMs);
  return Math.max(grantWallMs, guestTurnCostMs);
}

// 📬️ ONE macrotask, so a message the host already posted is DELIVERED before the drive takes its next
// step. Without it `hostInputSeq` could never move mid-drive: an `await` settles on the microtask
// queue, which never drains the message queue, so the drive would be uninterruptible by construction.
// A `MessageChannel` task and not `setTimeout(0)`, for the reason the host's own
// `hostContinuations` gives: a timer chain is throttled to one tick per second in a hidden tab (once
// per minute under intensive throttling) and a channel message is a macrotask visibility never
// throttles. Waiters are a QUEUE because two actors may be driving this worker at the same time.
const driveYieldChannel = typeof MessageChannel === "function" ? new MessageChannel() : null;
const driveYieldWaiters = [];
if (driveYieldChannel) driveYieldChannel.port1.onmessage = () => { const resolve = driveYieldWaiters.shift(); if (resolve) resolve(); };

function driveYield() {
  if (!driveYieldChannel) return new Promise((resolve) => setTimeout(resolve, 0));
  return new Promise((resolve) => { driveYieldWaiters.push(resolve); driveYieldChannel.port2.postMessage(0); });
}

// 🫀️ EVERY reply carries a beat — an answered request is a proven-alive worker, and the caller's own
// `ShardClient` folds it into exactly the state a dedicated `heartbeat` message would have reached.
// A boundary that has a name of its own (`turn-step`) passes it; everything else beats unphased.
function reply(requestId, value, timings, carriedBeat) {
  const carried = carriedBeat === undefined ? beat() : carriedBeat;
  if (!timings) { self.postMessage({ kind: "result", requestId, ok: true, value, beat: carried }); return; }
  timings.repliedAtEpochMs = hopEpochNow();
  self.postMessage({ kind: "result", requestId, ok: true, value, timings, beat: carried });
  // ⏱️ Written AFTER the post so the host can separate the two halves of the reply: the structured
  // CLONE this call performs synchronously (`clonedAtEpochMs` − `repliedAtEpochMs`, mutated on the
  // object the clone already took a copy of, so the host reads it from the NEXT reply's carry) from
  // the main thread's own pickup latency. A worker cannot amend a message it already posted, so the
  // clone cost of turn N is carried on turn N+1 — one turn of lag, exact either way.
  lastReplyCloneMs = hopEpochNow() - timings.repliedAtEpochMs;
}
let lastReplyCloneMs = 0;

// 🩺️ `frames` is the request's own bulk payload (the `turn` message's `events` array — the largest,
// most recursion-prone field a request carries) — sized WITHOUT ever JSON.stringify-ing it first
// unless it isn't already a binary buffer, so a huge/cyclic payload can't itself blow the stack while
// we're trying to report a stack overflow. A `turn`'s `events` is an ARRAY of wire buffers, never a
// lone buffer, so summing member byte lengths is the only path that reports wire bytes: the stringify
// fallback renders each byte as `"index":value` and inflated a 6 MB payload to 63 MB, which is a
// memory diagnosis this ticket had to walk back (26/09/09/PROCEDURAL-3D-END-TO-END).
function replyError(requestId, error, frames, retryableLifecycle, terminalActor) {
  const payload = error && typeof error === "object" && "payload" in error ? error.payload : undefined;
  const detail = payload !== undefined ? ` payload=${(() => { try { return JSON.stringify(payload, (_key, item) => (typeof item === "bigint" ? item.toString() + "n" : item instanceof Uint8Array ? "<" + item.byteLength + " bytes>" : item)); } catch { const seen = new WeakSet(); try { return JSON.stringify(payload, (_key, item) => { if (typeof item === "bigint") return item.toString() + "n"; if (item instanceof Uint8Array) return "<" + item.byteLength + " bytes>"; if (item instanceof Error) return { name: item.name, message: item.message }; if (item && typeof item === "object") { if (seen.has(item)) return "<cycle>"; seen.add(item); } return item; }); } catch (inner) { return String(payload) + " (unserializable: " + String(inner) + ")"; } } })()}` : "";
  let stack;
  try { stack = error && error.stack ? String(error.stack) : undefined; } catch { stack = undefined; }
  let type;
  try { type = (error && error.constructor && error.constructor.name) || typeof error; } catch { type = typeof error; }
  let framesBytes;
  try {
    framesBytes = frames instanceof Uint8Array || frames instanceof ArrayBuffer ? frames.byteLength
      : Array.isArray(frames) && frames.every((frame) => frame instanceof Uint8Array || frame instanceof ArrayBuffer) ? frames.reduce((total, frame) => total + frame.byteLength, 0)
      : frames !== undefined ? JSON.stringify(frames).length : undefined;
  } catch { framesBytes = undefined; }
  // 🩺️ A guest plugin rejects with a LIFTED FAULT RECORD, not an `Error` — a plain object whose
  // `String()` is the useless `[object Object]` that used to be all the host, the console, and the
  // on-screen error surface ever saw for the single most common failure there is. Serialize the
  // record itself; `Error` still reports its own message, and an unserializable value still falls
  // back to `String`.
  // 🩺️ `instanceof Error` is false for an Error thrown in ANOTHER realm (a `vm` context, or any
  // cross-context host callback this worker invokes), and `JSON.stringify` of an Error is the useless
  // `"{}"` — which is what the host used to be told for exactly the faults it most needs to read.
  // Duck-typing on `stack`/`message` catches the cross-realm case without ever mis-serializing a
  // genuine lifted fault record, which has neither.
  let reason;
  if (error instanceof Error) reason = error.message;
  else if (error && typeof error === "object" && (typeof error.stack === "string" || typeof error.message === "string")) reason = String(error);
  else if (error && typeof error === "object") { try { reason = JSON.stringify(error); } catch { reason = String(error); } }
  else reason = String(error);
  const fault = error && typeof error === "object" && error.fault && typeof error.fault.code === "string" ? error.fault : undefined;
  self.postMessage({ kind: "result", requestId, ok: false, error: reason + detail, fault, stack, type, framesBytes, retryableLifecycle: retryableLifecycle === true, ...(terminalActor === undefined ? {} : { terminalActor }), beat: beat("fault") });
}

// 🩺️ Hands every component this worker hosts the guest-side diagnostics switch through
// `wasi:cli/environment` — the ONE schema-declared door a `wasm32-wasip2` component's own
// `std::env::var` reads (`semio_framework_trace::RUNTIME_DIAGNOSTICS_ENV`). Before this, every
// `[TRACE]` line the guest's Rust hot path prints was unreachable from a browser session: the page's
// `localStorage` switch only ever armed TypeScript-side traces, and `runtime_diagnostics_from_environment`
// resolved against an environment nobody populated (ticket 26/09/09/PROCEDURAL-3D-END-TO-END,
// `📓️audit-guest-tick-cost-2026-09-12.md` §0/§4 rank 1).
//
// 🚪️ The page resolved the switch and stamped it on this worker's OWN url (`shardWorkerUrl`), since a
// Worker realm owns no `localStorage`. The shim module is the SAME instance the transpiled component
// imports — both resolve `🪞️vendor/🤝️bytecode-alliance/🪟️preview2-shim/cli.js` against the shared
// `🔌️plugin-modules/` root — so seeding it here seeds the guest. Disarmed is the default and costs
// one url read; a shim that cannot be loaded degrades to silent traces, never to a failed boot.
let guestRuntimeDiagnostics = null;
async function armGuestRuntimeDiagnostics() {
  if (guestRuntimeDiagnostics !== null) return guestRuntimeDiagnostics;
  guestRuntimeDiagnostics = (async () => {
    const params = new URL(self.location.href).searchParams;
    const armed = params.get("diagnostics") === "1";
    const injection = params.get("faultInjection");
    if (!armed && !injection) return false;
    try {
      const { _setEnv } = await import(/* @vite-ignore */ "../🪞️vendor/🤝️bytecode-alliance/🪟️preview2-shim/cli.js");
      _setEnv({ ...(armed ? { "SEMIO_RUNTIME_DIAGNOSTICS": "1" } : {}), ...(injection ? { "SEMIO_FAULT_INJECTION": injection } : {}) });
      return armed;
    } catch {
      return false;
    }
  })();
  return guestRuntimeDiagnostics;
}

const pendingSuccessions = new Map();
let successionSeq = 0n;
function requestSuccession(actorId, activationGeneration, originalAdmission) {
  const request = ++successionSeq;
  return new Promise((resolve, reject) => {
    pendingSuccessions.set(request, { resolve, reject });
    self.postMessage({ kind: "original-succession-request", request, actorId, activationGeneration, operation: originalAdmission.operation, generation: originalAdmission.generation });
  });
}
function settleSuccession(msg) {
  const pending = pendingSuccessions.get(msg.request);
  if (!pending) return;
  pendingSuccessions.delete(msg.request);
  if (msg.admission !== undefined) pending.resolve(msg.admission);
  else pending.reject(msg.refusal);
}

// 🧊️ Every core module this worker compiled, keyed by its served URL and held per activation: an
// activation reuses a module another activation of this worker compiled, adopts the seed the page
// handed over from another worker, or compiles it from the streamed response once. The page learns
// every hold so it can seed later activations on other workers, and a closed activation releases its
// holds, so the module and every closure of its instance become collectable.
class ShardCoreModules {
  compile;
  entries = new Map;
  compilations = 0;
  constructor(compile) {
    this.compile = compile;
  }
  acquire(holder, url, seed) {
    let entry = this.entries.get(url);
    if (entry === void 0) {
      if (seed === void 0)
        this.compilations += 1;
      const created = { module: seed === void 0 ? this.compile(url) : Promise.resolve(seed), ready: seed, holders: new Set };
      created.module.then((module) => {
        created.ready = module;
      }, () => {
        if (this.entries.get(url) === created)
          this.entries.delete(url);
      });
      this.entries.set(url, created);
      entry = created;
    }
    entry.holders.add(holder);
    return entry.module;
  }
  release(holder) {
    const released = [];
    for (const [url, entry] of this.entries) {
      if (!entry.holders.delete(holder) || entry.holders.size > 0)
        continue;
      this.entries.delete(url);
      released.push(url);
    }
    return released;
  }
  seeds() {
    const seeds = [];
    for (const [url, entry] of this.entries)
      if (entry.ready !== void 0)
        seeds.push([url, entry.ready]);
    return seeds;
  }
  holders(url) {
    return this.entries.get(url)?.holders.size ?? 0;
  }
}
async function trackBootDownload(url, request, channel) {
  if (typeof BroadcastChannel !== "function" || typeof ReadableStream !== "function")
    return request;
  const report = (message) => {
    const port = new BroadcastChannel(channel);
    port.postMessage({ url, ...message });
    port.close();
  }, failing = (error) => {
    report({ failed: !0 });
    throw error;
  }, response = await Promise.resolve(request).catch(failing);
  if (!response.ok)
    report({ failed: !0 });
  if (!response.ok || !response.body)
    return response;
  const reader = response.body.getReader();
  let loaded = 0, reported = 0;
  const counted = new ReadableStream({
    async pull(controller) {
      const chunk = await reader.read().catch(failing);
      if (chunk.done) {
        report({ loaded });
        controller.close();
        return;
      }
      loaded += chunk.value.byteLength;
      if (loaded - reported >= 131072) {
        reported = loaded;
        report({ loaded });
      }
      controller.enqueue(chunk.value);
    },
    cancel: (reason) => reader.cancel(reason)
  });
  return new Response(counted, { status: response.status, statusText: response.statusText, headers: response.headers });
}
const grantWasmMemoryStream = function grantWasmMemoryStreamV1(source, maximumBytes) {
  const pages = maximumBytes / 65536;
  if (!Number.isSafeInteger(pages) || pages < 1 || pages > 65536)
    throw Error("guest-memory.maximum-invalid");
  const reader = source.getReader();
  let chunk = new Uint8Array(0), offset = 0, closed = !1;
  const hasByte = async () => {
    while (offset === chunk.length) {
      const result = await reader.read();
      if (result.done)
        return !1;
      chunk = result.value;
      offset = 0;
    }
    return !0;
  }, byte = async () => {
    if (!await hasByte())
      throw Error("guest-memory.module-invalid");
    return chunk[offset++];
  }, read = async (next, encoding) => {
    let value = 0;
    for (let index = 0;index < 5; index++) {
      const part = await next();
      encoding?.push(part);
      if (index === 4 && part > 15)
        break;
      value += (part & 127) * 128 ** index;
      if (part < 128)
        return value;
    }
    throw Error("guest-memory.module-invalid");
  }, write = (value) => {
    const bytes = [];
    do {
      const part = value % 128;
      value = Math.floor(value / 128);
      bytes.push(part + (value > 0 ? 128 : 0));
    } while (value > 0);
    return bytes;
  };
  async function* forward(remaining) {
    while (remaining > 0) {
      if (!await hasByte()) {
        if (remaining === 1 / 0)
          return;
        throw Error("guest-memory.module-invalid");
      }
      const size = Math.min(remaining, chunk.length - offset), slice = chunk.subarray(offset, offset + size);
      offset += size;
      remaining -= size;
      yield slice;
    }
  }
  async function* rewrite() {
    yield* forward(8);
    while (await hasByte()) {
      const id = chunk[offset++], header = [id];
      let remaining = await read(byte, header);
      if (id !== 5) {
        yield Uint8Array.from(header);
        yield* forward(remaining);
        continue;
      }
      const memoryByte = () => {
        if (remaining-- === 0)
          throw Error("guest-memory.module-invalid");
        return byte();
      }, count = await read(memoryByte), limits = write(count);
      for (let index = 0;index < count; index++) {
        const flags = await memoryByte();
        if (flags !== 0 && flags !== 1)
          throw Error("guest-memory.memory-kind-unsupported");
        const minimum = await read(memoryByte), maximum = flags === 1 ? await read(memoryByte) : 65536;
        if (maximum < minimum || maximum > 65536)
          throw Error("guest-memory.module-invalid");
        if (minimum > pages)
          throw Error("guest-memory.minimum-exceeds-grant");
        limits.push(1, ...write(minimum), ...write(pages));
      }
      if (remaining !== 0)
        throw Error("guest-memory.module-invalid");
      yield Uint8Array.from([5, ...write(limits.length)]);
      yield Uint8Array.from(limits);
      yield* forward(1 / 0);
      return;
    }
  }
  const output = rewrite(), close = async (reason) => {
    if (closed)
      return;
    closed = !0;
    try {
      await reader.cancel(reason);
    } finally {
      reader.releaseLock();
    }
  };
  return new ReadableStream({
    async pull(controller) {
      try {
        const next = await output.next();
        if (closed)
          return;
        if (next.done) {
          closed = !0;
          reader.releaseLock();
          controller.close();
        } else
          controller.enqueue(next.value);
      } catch (error) {
        await close(error).catch(() => {
          return;
        });
        throw error;
      }
    },
    cancel: close
  });
};
const coreMemoryGrants = new Map();
function createPackedCoreLoaderV1(policy, scope, assetRoot = "/") {
  const running = new Set;
  let channel, pruning = !1;
  const writes = new Set, manifests = new Map;
  function fault(code, part, cause) {
    return Object.assign(Error("packed-core." + code + (part ? ": " + part : ""), { cause }), { code, part });
  }
  async function readManifest(url) {
    if (url.protocol !== "http:" && url.protocol !== "https:")
      return null;
    const signal = AbortSignal.timeout(policy.stallMs);
    try {
      const response = await fetch(url.href, { cache: "no-cache", signal });
      if (response.status === 404)
        return null;
      if (!response.ok)
        throw fault("network", policy.manifestFile);
      if (!(response.headers.get("content-type") ?? "").includes("json"))
        return null;
      const value = await response.json();
      if (value?.schema !== policy.manifestSchema || !Array.isArray(value.files))
        throw fault("corrupt", policy.manifestFile);
      return value.files;
    } catch (error) {
      if (signal.aborted)
        throw fault("network", policy.manifestFile, error);
      throw error;
    }
  }
  function interruptible(work, signal, timeout) {
    return new Promise((resolve, reject) => {
      let timer;
      const finish = () => {
        signal.removeEventListener("abort", abort);
        if (timer !== void 0)
          clearTimeout(timer);
      }, abort = () => {
        finish();
        reject(signal.reason);
      };
      if (signal.aborted) {
        work.catch(() => {
          return;
        });
        abort();
        return;
      }
      signal.addEventListener("abort", abort, { once: !0 });
      if (timeout !== void 0)
        timer = setTimeout(() => {
          finish();
          reject(Error("cache timeout"));
        }, timeout);
      work.then((value) => {
        finish();
        resolve(value);
      }, (error) => {
        finish();
        reject(error);
      });
    });
  }
  async function verified(bytes, part) {
    if (!globalThis.crypto?.subtle)
      throw fault("insecure", part.path);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("") === part.sha256;
  }
  async function storePart(cache, key, bytes, signal) {
    const deadline = Date.now() + Math.min(policy.stallMs, policy.cacheReadMs);
    while (writes.size >= policy.parallelParts) {
      const remaining = deadline - Date.now();
      if (remaining <= 0)
        return !1;
      try {
        await interruptible(Promise.race(writes), signal, remaining);
      } catch {
        signal.throwIfAborted();
        return !1;
      }
    }
    signal.throwIfAborted();
    const write = cache.put(key, new Response(bytes)).catch(() => {
      return;
    }).finally(() => {
      writes.delete(write);
    });
    writes.add(write);
    return !0;
  }
  function listen() {
    if (channel || !scope || typeof BroadcastChannel !== "function")
      return;
    channel = new BroadcastChannel(policy.channel + ":" + scope);
    channel.onmessage = (event) => {
      if (event.data?.kind === "cancel")
        for (const controller of running)
          controller.abort();
    };
  }
  async function compileEntry(base, entry, controller, compile, collected) {
    const { signal } = controller;
    let cacheUsable = !0, cacheWritesUsable = !0;
    const optional = async (work) => {
      try {
        return await interruptible(work, signal, Math.min(policy.stallMs, policy.cacheReadMs));
      } catch (error) {
        signal.throwIfAborted();
        cacheUsable = !1;
        return;
      }
    };
    let cache, stage = "loading", loadedBytes = 0, unpackedBytes = 0, reportedAt = 0, failure;
    const report = (force, code, part) => {
      if (signal.aborted && stage !== "cancelled" || !force && Date.now() - reportedAt < 100)
        return;
      reportedAt = Date.now();
      channel?.postMessage({ kind: "load", file: entry.path, stage, loadedBytes, totalBytes: entry.encodedBytes, unpackedBytes, sizeBytes: entry.bytes, code, part });
    }, unpack = async (use) => {
      const halt = new AbortController, stopped = halt.signal, drop = () => halt.abort();
      signal.addEventListener("abort", drop);
      stage = "loading";
      loadedBytes = unpackedBytes = 0;
      failure = void 0;
      const pause = (milliseconds) => new Promise((resolve, reject) => {
        const wake = () => {
          clearTimeout(timer);
          reject(stopped.reason);
        }, timer = setTimeout(() => {
          stopped.removeEventListener("abort", wake);
          resolve();
        }, milliseconds);
        stopped.addEventListener("abort", wake, { once: !0 });
      }), readPart = async (part) => {
        const url = new URL(part.path.split("/").map(encodeURIComponent).join("/"), base);
        url.searchParams.set("h", part.sha256.slice(0, 32));
        const cacheKey = new URL("/" + policy.cachePrefix + encodeURIComponent(part.sha256), base).href, hit = cache && cacheUsable ? await optional(cache.match(cacheKey)) : void 0;
        if (hit) {
          const held = await optional(hit.arrayBuffer());
          if (held?.byteLength === part.bytes) {
            const kept = new Uint8Array(held);
            if (await verified(kept, part)) {
              loadedBytes += kept.length;
              report(!1);
              return kept;
            }
          }
        }
        const bytes = new Uint8Array(part.bytes);
        let filled = 0, reached = 0, idle = 0, refetched = !1;
        const restart = () => {
          loadedBytes -= filled;
          filled = 0;
        };
        for (;; ) {
          stopped.throwIfAborted();
          const attempt = new AbortController, drop = () => attempt.abort();
          stopped.addEventListener("abort", drop);
          let stall = setTimeout(drop, policy.stallMs), overflow = !1, status = 0, broken;
          try {
            const response = await fetch(url.href, { signal: attempt.signal, cache: filled ? "no-store" : refetched ? "reload" : "default", headers: filled ? { Range: `bytes=${filled}-` } : {} });
            status = response.status;
            if (response.status === 404)
              throw fault("missing", part.path);
            if (response.status === 206 ? !response.headers.get("content-range")?.startsWith(`bytes ${filled}-`) : response.status !== 200) {
              restart();
              throw Error("status " + response.status);
            }
            if (response.status === 200)
              restart();
            const reader = response.body.getReader();
            for (let read = await reader.read();!read.done; read = await reader.read()) {
              clearTimeout(stall);
              stall = setTimeout(drop, policy.stallMs);
              if (filled + read.value.length > part.bytes) {
                overflow = !0;
                await reader.cancel();
                break;
              }
              bytes.set(read.value, filled);
              filled += read.value.length;
              loadedBytes += read.value.length;
              report(!1);
            }
          } catch (error) {
            stopped.throwIfAborted();
            if (error.code === "missing")
              throw error;
            broken = status === 416 ? void 0 : error;
          } finally {
            clearTimeout(stall);
            stopped.removeEventListener("abort", drop);
          }
          if (overflow || filled === part.bytes) {
            if (!overflow && await verified(bytes, part)) {
              if (cache && cacheUsable && cacheWritesUsable && !await storePart(cache, cacheKey, bytes, stopped))
                cacheWritesUsable = !1;
              return bytes;
            }
            if (refetched)
              throw fault("corrupt", part.path);
            refetched = !0;
            restart();
            reached = 0;
            continue;
          }
          if (filled > reached) {
            reached = filled;
            idle = 0;
          } else if ((idle += 1) >= policy.attempts)
            throw fault(broken ? "network" : "incomplete", part.path, broken);
          await pause(policy.retryDelayMs * 2 ** idle);
        }
      };
      report(!0);
      const ahead = [];
      let next = 0;
      const unpacked = new ReadableStream({
        async pull(stream) {
          try {
            signal.throwIfAborted();
            while (next < entry.parts.length && ahead.length < policy.parallelParts) {
              const read = readPart(entry.parts[next++]);
              read.catch(() => {
                return;
              });
              ahead.push(read);
            }
            if (!ahead.length) {
              stage = "unpacking";
              report(!0);
              stream.close();
              return;
            }
            stream.enqueue(await ahead.shift());
          } catch (error) {
            failure = error;
            throw error;
          }
        }
      }, { highWaterMark: 0 }).pipeThrough(new DecompressionStream("gzip")).pipeThrough(new TransformStream({
        transform(chunk, stream) {
          unpackedBytes += chunk.byteLength;
          report(!1);
          stream.enqueue(chunk);
        },
        flush() {
          if (unpackedBytes !== entry.bytes)
            throw failure = fault("corrupt", entry.path);
          stage = "preparing";
          report(!0);
        }
      }));
      try {
        return await interruptible(use(unpacked), signal);
      } finally {
        halt.abort();
        signal.removeEventListener("abort", drop);
      }
    }, collect = async (unpacked) => {
      const bytes = new Uint8Array(entry.bytes), reader = unpacked.getReader();
      let filled = 0;
      for (let read = await reader.read();!read.done; read = await reader.read()) {
        if (filled + read.value.length > bytes.length)
          throw failure = fault("corrupt", entry.path);
        bytes.set(read.value, filled);
        filled += read.value.length;
      }
      return bytes;
    };
    try {
      cache = typeof caches > "u" ? void 0 : await optional(caches.open(policy.cachePrefix + entry.sha256));
      let module;
      try {
        module = await unpack((unpacked) => compile(new Response(unpacked, { headers: { "Content-Type": "application/wasm" } })));
      } catch (error) {
        if (!collected || failure || signal.aborted)
          throw error;
        module = await interruptible(collected(await unpack(collect)), signal);
      }
      signal.throwIfAborted();
      stage = "ready";
      report(!0);
      return module;
    } catch (error) {
      const found = signal.aborted ? fault("cancelled") : failure ?? error, typed = found.code ? found : fault("compile", void 0, found);
      stage = typed.code === "cancelled" ? "cancelled" : "failed";
      report(!0, typed.code, typed.part);
      throw typed;
    }
  }
  async function prune(files) {
    if (typeof caches > "u")
      return;
    const kept = new Set(files.map((file) => policy.cachePrefix + file.sha256));
    for (const name of await caches.keys())
      if (name.startsWith(policy.cachePrefix) && !kept.has(name))
        await caches.delete(name);
  }
  return {
    async load(coreUrl, compile, collected) {
      const core = new URL(coreUrl), base = new URL(assetRoot, core), directory = decodeURIComponent(base.pathname), path = decodeURIComponent(core.pathname);
      if (!path.startsWith(directory))
        return null;
      listen();
      const controller = new AbortController;
      running.add(controller);
      let started = !1, entry;
      try {
        const url = new URL(policy.manifestFile, base), key = url.href;
        let manifest = manifests.get(key);
        if (!manifest) {
          manifest = readManifest(url).catch((error) => {
            manifests.delete(key);
            throw error;
          });
          manifests.set(key, manifest);
        }
        const files = await interruptible(manifest, controller.signal).catch((error) => {
          if (!controller.signal.aborted) {
            const failure = error;
            try {
              channel?.postMessage({ kind: "load", file: path.slice(directory.length), stage: "failed", loadedBytes: 0, totalBytes: 0, unpackedBytes: 0, sizeBytes: 0, code: failure?.code ?? "network", part: failure?.part });
            } catch {}
          }
          throw error;
        });
        if (!files)
          return null;
        entry = files.find((file) => file.path === path.slice(directory.length));
        if (!entry)
          return null;
        const found = entry, run = () => {
          started = !0;
          return compileEntry(url, found, controller, compile, collected);
        }, unguarded = (refusal) => !controller.signal.aborted && refusal.name === "SecurityError" ? run() : Promise.reject(refusal);
        channel?.postMessage({ kind: "load", file: entry.path, stage: "loading", loadedBytes: 0, totalBytes: entry.encodedBytes, unpackedBytes: 0, sizeBytes: entry.bytes });
        const module = typeof navigator < "u" && navigator.locks ? await navigator.locks.request(policy.cachePrefix + entry.sha256, { signal: controller.signal }, run).catch(unguarded) : await run();
        if (!pruning) {
          pruning = !0;
          prune(files).catch(() => {
            return;
          }).finally(() => {
            pruning = !1;
          });
        }
        return module;
      } catch (error) {
        if (!started && controller.signal.aborted) {
          if (entry)
            channel?.postMessage({ kind: "load", file: entry.path, stage: "cancelled", loadedBytes: 0, totalBytes: entry.encodedBytes, unpackedBytes: 0, sizeBytes: entry.bytes, code: "cancelled" });
          throw fault("cancelled");
        }
        throw error;
      } finally {
        running.delete(controller);
      }
    },
    close() {
      channel?.close();
    }
  };
}
const shardLocation = self.location?.href;
const shardAssetRoot = shardLocation && /^https?:/.test(shardLocation) ? new URL("../../", shardLocation).pathname : "/";
const packedCores = createPackedCoreLoaderV1({"manifestFile":"🧾️packed.json","manifestSchema":"semio.web.packed-files/v1","channel":"semio.packed-load.v1","cachePrefix":"semio-packed/","partBytes":8388608,"parallelParts":3,"attempts":5,"retryDelayMs":500,"stallMs":30000,"cacheReadMs":100,"minimumPackedBytes":1048576,"hostFileBytes":100000000,"hostSiteBytes":1000000000}, self.name?.startsWith("semio-packed:") ? self.name.slice("semio-packed:".length) : undefined, shardAssetRoot);
const coreModules = new ShardCoreModules(async (url) => {
  const memoryBytes = coreMemoryGrants.get(url);
  const compile = memoryBytes === undefined ? (bytes) => WebAssembly.compileStreaming(bytes) : async (bytes) => WebAssembly.compileStreaming(new Response(grantWasmMemoryStream(bytes.body, memoryBytes), { headers: { "content-type": "application/wasm" } }));
  const address = new URL(url);
  const packed = self.__semioRoutes?.(address) ? null : await packedCores.load(url, compile, memoryBytes === undefined ? (bytes) => WebAssembly.compile(bytes) : undefined);
  if (packed !== null) return packed;
  const response = await trackBootDownload(url, fetch(url), "semio.boot-progress");
  const gzipped = address.pathname.endsWith(".wasm.gz.bin");
  if (!gzipped && memoryBytes === undefined) return WebAssembly.compileStreaming(response);
  if (!response.ok || !response.body) throw new Error("Component core fetch failed (" + response.status + "): " + url);
  const bytes = new Response(gzipped ? (function boundedCoreInputV1(input) {
  const reader = input.getReader();
  let remainder = new Uint8Array, cancelled = !1;
  return new ReadableStream({
    async pull(controller) {
      if (remainder.byteLength === 0)
        try {
          const next = await reader.read();
          if (cancelled)
            return;
          if (next.done) {
            reader.releaseLock();
            controller.close();
            return;
          }
          remainder = next.value;
        } catch (error) {
          if (!cancelled)
            reader.releaseLock();
          throw error;
        }
      const count = Math.min(16384, remainder.byteLength);
      controller.enqueue(remainder.subarray(0, count));
      remainder = count < remainder.byteLength ? remainder.subarray(count) : new Uint8Array;
    },
    async cancel(reason) {
      cancelled = !0;
      remainder = new Uint8Array;
      try {
        await reader.cancel(reason);
      } finally {
        reader.releaseLock();
      }
    }
  }, { highWaterMark: 0 });
})(response.body).pipeThrough(new DecompressionStream("gzip")) : response.body, { headers: { "Content-Type": "application/wasm" } });
  return compile(bytes);
});
const coreModuleHolder = (actorId, activationGeneration) => actorId + "#" + activationGeneration;
function actorCoreModules(actorId, activationGeneration, seeds, memoryBytes) {
  const holder = coreModuleHolder(actorId, activationGeneration);
  const seeded = new Map(Array.isArray(seeds) ? seeds : []);
  return async (url) => {
    if (typeof memoryBytes === "number") coreMemoryGrants.set(url, memoryBytes);
    const module = await coreModules.acquire(holder, url, seeded.get(url));
    self.postMessage({ kind: "core-module", actorId, activationGeneration, url, module });
    return module;
  };
}

async function loadActor(actorId, activationGeneration, moduleUrl, component, originalAdmission, seeds, guestTrace, memoryBytes) {
  if (typeof activationGeneration !== "bigint" || activationGeneration <= lastActivationGeneration || activationGeneration > 0xffffffffffffffffn) throw new Error("actor-close.invalid-activation-generation");
  if (actors.has(actorId) || activatingActors.has(actorId)) throw new Error("actor-close.activation-already-owned");
  lastActivationGeneration = activationGeneration;
  activatingActors.add(actorId);
  try {
    // 🫀️ The three await boundaries of the longest turn this worker ever runs: the dynamic import
    // (network fetch + WebAssembly.compile + instantiate, all opaque inside one await) and the guest's
    // own `createActorApi`. Each boundary beats explicitly so a console trace names where a slow boot
    // actually sat; the ticker above is what carries liveness THROUGH each of them.
    faultModuleUrl = moduleUrl;
    faultPhase = "load-bridge";
    postBeat("module-fetch");
    await armGuestRuntimeDiagnostics();
    const bridge = await import(/* @vite-ignore */ moduleUrl);
    faultPhase = "instantiate";
    postBeat("module-ready");
    const api = await bridge.createActorApi(actorId, activationGeneration, originalAdmission, operationClockUs, { receipt: receipt => self.postMessage({ kind: "original-turn-receipt", actorId, activationGeneration, receipt }), hold: refusal => self.postMessage({ kind: "original-producer-held", actorId, activationGeneration, operation: originalAdmission.operation, generation: originalAdmission.generation, refusal }), succeed: () => requestSuccession(actorId, activationGeneration, originalAdmission) }, actorCoreModules(actorId, activationGeneration, seeds, memoryBytes), component, guestTrace);
    faultPhase = "actor-ready";
    postBeat("actor-ready");
    const entry = { api, moduleUrl, component, activationGeneration, pendingAssets: [] };
    actors.set(actorId, entry);
    return entry;
  } catch (failure) {
    coreModules.release(coreModuleHolder(actorId, activationGeneration));
    throw failure;
  } finally {
    activatingActors.delete(actorId);
  }
}

// 🧪️ terra-web-bridges: settles a `🟨️.js` `effectRequest` Promise from an `effect-complete`/
// `effect-error` envelope — see `hostShimSource`'s own doc for the wire shape this expects
// (`envelope.payload.payload.requestId`, `.value` on complete / `.message` on error). A missing actor
// (already disposed, or the envelope arrived before `activate`) is silently dropped rather than
// thrown — this envelope is itself an ANSWER, so nobody is awaiting a reply to it. That is exactly
// what makes it different from `cancelJob`, which IS a request and is answered in the switch below.
function deliverEffectResult(actorId, activationGeneration, envelope) {
  const actor = actors.get(actorId);
  if (!actor || actor.activationGeneration !== activationGeneration || envelope.to !== actorId || envelope.from?.kind !== "kernel") return;
  const { kind, payload } = envelope.payload;
  if (kind === "effect-complete") actor.api.resolveEffect(payload.requestId, payload.value);
  else if (kind === "effect-error") actor.api.rejectEffect(payload.requestId, payload.message);
}

// 🧹️ The exact actor and its core holder remain resident while Original closure is pending.
async function closeOriginalActor(actorId, activationGeneration) {
  const actor = actors.get(actorId);
  if (!actor || actor.activationGeneration !== activationGeneration) return;
  let closed;
  try {
    closed = await actor.api.closeOriginal();
    if (closed.operation !== actor.api.originalSource.operation || closed.generation !== actor.api.originalSource.generation) throw new Error("original-turn.source-close-mismatch");
  } catch (failure) {
    closed = { operation: actor.api.originalSource.operation, generation: actor.api.originalSource.generation, sourceClosed: false };
  }
  if (closed.sourceClosed === true || actor.trapped) {
    if (actors.get(actorId) === actor) { actors.delete(actorId); grantedBudgets.delete(actorId); }
    coreModules.release(coreModuleHolder(actorId, activationGeneration));
  }
  self.postMessage({ kind: "original-source-close", actorId, activationGeneration, ...closed });
}

// 🪶️ GUESTSLIM (design-runtime.md §3): world `actor` exports NO `activate` function — activation is
// pure bookkeeping (load the module, cache the named asset packs the main thread fetched) until the
// KERNEL's own first `turn` for this actor carries a real `instance-open` event (it alone knows
// `app-id`/`config`/`quotas`). This worker's only job is splicing the cached asset bytes into that
// event's `assets` field right before the first `poll` — they must be resident before the guest's
// first `surface-visible`, not fetched lazily on read.
function spliceInstanceOpenAssets(entry, events) {
  if (entry.pendingAssets.length === 0 || !events.some((event) => event.kind === "instance-open")) return events;
  const pending = entry.pendingAssets;
  entry.pendingAssets = [];
  let delivered = false;
  return events.map((event) => {
    if (event.kind !== "instance-open" || delivered) return event;
    delivered = true;
    return { kind: event.kind, payload: { ...event.payload, assets: [...(event.payload.assets ?? []), ...pending] } };
  });
}

// ⏱️ The browser twin of the host's own `retryable_lifecycle_turn` (`🔌️plugin/🖥️host/🦀️.rs`, driven
// by `🖥️host/🔁️lifecycle/🧫️fixtures/🔣️.json`): a RETRYABLE `plugin.reactor-turn-deadline` on a turn
// that carries at most one lifecycle event is a YIELD, not a death — the guest retained its receipt,
// so the same events replay on the next tick and the open continues. Native `ShardLoop::pump` has
// always re-granted these; without this the browser reported the identical verdict as a worker fault
// and `onActorTrap` killed the actor on its very first step (ticket 26/09/09, boot #6).
const LIFECYCLE_TURN_EVENT_KINDS = ["instance-open", "instance-close", "instance-lifecycle-ack"];
const REACTOR_TURN_DEADLINE_CODE = "plugin.reactor-turn-deadline";
const isGuestTrap = function isGuestTrapV1(error) {
  let value = error;
  for (let depth = 0;value && typeof value === "object" && depth < 8; depth += 1) {
    if (value.constructor?.name === "RuntimeError")
      return !0;
    value = value.cause;
  }
  return !1;
};

function guestFaultRecord(error) {
  for (const value of [error, error?.payload, error?.payload?.val, error?.val]) {
    if (!value) continue;
    if (typeof value.code === "string") return value;
    if (value instanceof Uint8Array) {
      try { return JSON.parse(new TextDecoder().decode(value)); } catch { return null; }
    }
  }
  return null;
}

function retryableLifecycleTurn(error, events, commandPage) {
  const fault = guestFaultRecord(error);
  if (!fault || fault.code !== REACTOR_TURN_DEADLINE_CODE || fault.retryable !== true) return false;
  return (commandPage === undefined || commandPage === null) && Array.isArray(events) && events.length <= 1 && events.every((entry) => entry && LIFECYCLE_TURN_EVENT_KINDS.includes(entry.kind));
}

self.addEventListener("message", async (event) => {
  // ⏱️ FIRST statement of the handler: everything after it is already this worker's own cost, and
  // `postedAtEpochMs` − this instant is the post crossing nobody could see from outside (the CDP
  // `Performance` domain answers nothing on a worker target —
  // `📓️react-hop-latency-2026-09-14.md` §1). Twin vocabulary: `semio.hop.worker.*`.
  const receivedAtEpochMs = hopEpochNow();
  // 📬️ The host said something. A drive in flight reads this counter every step and crosses back the
  // moment it moves, so an ingress message, a cancel or a view-state change never waits behind a
  // guest the worker is pumping. Bumped BEFORE any dispatch, for every kind without exception.
  const msg = event.data ?? {};
  const { kind } = msg;
  if (kind === "wakeTurn") {
    if (actors.get(msg.actorId)?.activationGeneration === msg.activationGeneration) noteHostInput(msg.actorId);
    return;
  }
  const inputMark = noteHostInput(msg.actorId);
  if (kind === "attachHeartbeatSab") {
    heartbeatShardIndex = msg.shardIndex;
    heartbeatSabView = msg.sab ? new Int32Array(msg.sab) : null;
    return;
  }
  if (kind === "original-root-refusal") {
    const actor = actors.get(msg.actorId);
    if (actor && actor.activationGeneration === msg.activationGeneration && actor.api.originalSource.nativeRefusal === undefined) actor.api.originalSource.holdNativeRefusal(msg.refusal);
    return;
  }
  if (kind === "original-succession-result") {
    settleSuccession(msg);
    return;
  }
  if (kind === "dispose") {
    const actor = actors.get(msg.actorId);
    if (!actor || actor.activationGeneration !== msg.activationGeneration || actor.disposeInProgress) return;
    actor.disposeRequested = true;
    actor.disposeInProgress = true;
    if (inFlightTurnActors.has(msg.actorId)) actor.api.originalSource.cancel();
    beginRequest();
    const leaveTurn = await enterActorTurn(msg.actorId);
    try {
      await closeOriginalActor(msg.actorId, msg.activationGeneration);
    } finally {
      leaveTurn();
      actor.disposeInProgress = false;
      hostActorInputSeq.delete(msg.actorId);
      endRequest();
    }
    return;
  }
  // 🧪️ terra-web-bridges: an effect-complete/effect-error `"frame"` is a REPLY to something THIS
  // worker sent (`🟨️.js`'s `effectRequest`), never a request expecting a `reply()` of its
  // own — settled directly, before the generic requestId/actorId-gated dispatch below (which always
  // posts a `"result"` back, wrong for a message that is itself already an answer).
  if (kind === "frame" && msg.frame && msg.frame.kind === "Envelope" && msg.frame.envelope && msg.frame.envelope.payload && (msg.frame.envelope.payload.kind === "effect-complete" || msg.frame.envelope.payload.kind === "effect-error")) {
    deliverEffectResult(msg.actorId, msg.activationGeneration, msg.frame.envelope);
    return;
  }
  const { requestId, actorId } = msg;
  if (!requestId || !actorId) return;
  const timings = { postedAtEpochMs: typeof msg.postedAtEpochMs === "number" ? msg.postedAtEpochMs : null, receivedAtEpochMs, guestEnteredAtEpochMs: null, guestLeftAtEpochMs: null, repliedAtEpochMs: null, previousReplyCloneMs: lastReplyCloneMs, events: Array.isArray(msg.events) ? msg.events.length : 0, eventKinds: Array.isArray(msg.events) ? [...new Set(msg.events.map((entry) => (entry && typeof entry.kind === "string" ? entry.kind : "?")))].slice(0, 4).join("+") : "", patches: 0, commandPageBytes: msg.commandPage && msg.commandPage.bytes ? msg.commandPage.bytes.byteLength ?? msg.commandPage.bytes.length ?? 0 : 0 };
  beat();
  beginRequest();
  faultPhase = kind;
  faultActorId = actorId;
  let leaveTurn;
  let requestActor;
  try {
    if (kind === "activate") {
      const entry = await loadActor(actorId, msg.activationGeneration, msg.moduleUrl, msg.component ?? null, msg.originalAdmission, msg.coreModules, msg.guestTrace === true, msg.memoryBytes);
      entry.pendingAssets = msg.assets ?? [];
      reply(requestId, undefined);
      return;
    }
    const actor = actors.get(actorId);
    // 🛑️ A cancel for an actor that is already gone is a no-op the CALLER still has to be told about:
    // `ShardClient.cancelJob` awaits a `"result"`, so answering nothing leaves the request outstanding
    // in `pending` forever and the watchdog kills the shard over it (ticket
    // 26/09/02/PUZZLE-3D-END-TO-END wave B42). Every other kind genuinely needs the actor.
    if (!actor && kind === "cancelJob") {
      reply(requestId, { status: "unavailable" });
      return;
    }
    if (!actor) throw new Error(`shard worker: actor ${actorId} not activated`);
    if (kind === "guest-trace") {
      reply(requestId, typeof actor.api.guestTrace === "function" ? actor.api.guestTrace() : null);
      return;
    }
    if (["turn", "codec", "frame", "startJob", "stepJob", "cancelJob"].includes(kind) && actor.activationGeneration !== msg.activationGeneration) {
      throw new Error("actor-lifecycle.activation-mismatch");
    }
    requestActor = actor;
    leaveTurn = await enterActorTurn(actorId);
    if (actors.get(actorId) !== actor || actor.disposeRequested || (["startJob", "stepJob", "cancelJob"].includes(kind) && actor.activationGeneration !== msg.activationGeneration)) throw new Error("actor-lifecycle.activation-mismatch");
    switch (kind) {
      case "turn": {
        if (actor.terminalPoll) throw new Error("actor-poll.terminal");
        faultPhase = (actor.turns ?? 0) === 0 ? "first-step" : "turn";
        actor.turns = (actor.turns ?? 0) + 1;
        const admitted = spliceInstanceOpenAssets(actor, msg.events);
        timings.guestEnteredAtEpochMs = hopEpochNow();
        // 🧩️ A reactor turn admits at most ONE event (reactor.wit poll); the host sends every event as its own crossing (the lifecycle ui-acknowledgements do), so a batch is a host defect.
        if (admitted.length > 1) throw new Error("actor-poll.event-count: a crossing carries at most one event; send each event as its own crossing");
        let result = await actor.api.poll(admitted, msg.commandPage, undefined, msg.budget);
        // 🚚️ THE worker-owned MoreWork drive. A `more-work` answer that carried nothing is not a
        // message for the host — it is the guest asking to be pumped, and in the browser the host
        // round trip IS the pump. So the WORKER owns that pump: it runs the next turn itself and
        // crosses only to deliver something the host can act on. Every discarded result satisfied
        // `shardTurnCarriesNothing`, so the drive is lossless by construction.
        //
        // Five other stops, and each one is a promise to somebody: the guest went `idle`;
        // `hostInputSeq` moved, so a host-owned input is pending behind the drive and must not wait
        // for it; the actor was disposed or re-activated; the derived step ceiling is spent; the
        // derived wall budget is spent. The ceiling and the budget come from
        // `shardTurnDriveSteps`/`shardTurnDriveBudgetMs` — the wall the host GRANTED for this
        // crossing divided by what one turn MEASURES — never from the reactor's own 8 ms executor
        // slice, which is smaller than one whole turn and therefore admitted no further turn at all.
        const originalDriveSource = actor.api.originalSource;
        const remainingUs = originalDriveSource.deadlineUs - originalDriveSource.operationClockUs();
        const grantWallMs = Number(remainingUs > 0n ? remainingUs : 0n) / 1000;
        // 🚚️ The WALL bounds this drive; `DRIVE_STEP_CEILING` is the hard backstop against an
        // unbounded loop, and `shardTurnDriveSteps` is the grant's derived EXPECTATION, reported so
        // the host can read what one crossing was meant to cover.
        const driveSteps = DRIVE_STEP_CEILING;
        const driveExpectedSteps = shardTurnDriveSteps(grantWallMs, GUEST_TURN_COST_MS);
        const driveDeadline = originalDriveSource.deadlineUs;
        let drivePolls = 0;
        const heldCommand = !msg.commandPage;
        let driveStopped = shardTurnStatusTag(result) === "more-work" ? (shardTurnCarriesNothing(result, heldCommand) ? (msg.batched === true ? "batched" : "") : "carried") : "idle";
        while (driveStopped === "") {
          if (hostInputMoved(inputMark, actorId)) { driveStopped = "input"; break; }
          if (actors.get(actorId) !== actor || actor.activationGeneration !== msg.activationGeneration) { driveStopped = "closed"; break; }
          if (originalDriveSource.operationClockUs() >= driveDeadline || originalDriveSource.fuelRemaining === 0) { driveStopped = "budget"; break; }
          if (drivePolls + 1 >= driveSteps) { driveStopped = "steps"; break; }
          // 📬️ One macrotask before the next turn, so a message the host already posted is
          // DELIVERED and `hostInputSeq` can actually move. Without it the drive is
          // uninterruptible: an `await` settles on the microtask queue, which never drains the
          // message queue.
          await driveYield();
          if (hostInputMoved(inputMark, actorId)) { driveStopped = "input"; break; }
          if (actors.get(actorId) !== actor || actor.activationGeneration !== msg.activationGeneration) { driveStopped = "closed"; break; }
          result = await actor.api.poll([], undefined, undefined, msg.budget);
          drivePolls += 1;
          driveStopped = shardTurnStatusTag(result) === "more-work" ? (shardTurnCarriesNothing(result, heldCommand) ? "" : "carried") : "idle";
        }
        timings.guestLeftAtEpochMs = hopEpochNow();
        timings.drivePolls = drivePolls;
        timings.driveSteps = driveExpectedSteps;
        timings.driveStopped = driveStopped;
        timings.patches = result && Array.isArray(result.uiPatches) ? result.uiPatches.length : 0;
        timings.status = result && result.status && typeof result.status.tag === "string" ? result.status.tag : String(result && result.status);
        // 🫀️ THE step boundary. A guest running a BUDGETED job (a resumable tessellation, a
        // resumable boolean) crosses this point once per step and blocks the event loop in
        // between, so the while-busy ticker cannot fire and the only thing that distinguishes it
        // from a dead worker is a beat taken HERE, the moment the guest hands control back
        // (ticket 26/09/09/PROCEDURAL-3D-END-TO-END,
        // `📓️extension-evaluate-budget-2026-09-12.md`). It RIDES the reply rather than costing its
        // own `postMessage`, because the reply is already crossing at this exact instant and
        // `ShardClient` reads liveness off every inbound message it receives.
        reply(requestId, result, timings, beat("turn-step"));
        break;
      }
      case "startJob":
        await actor.api.startJob(msg.job, msg.jobKind, msg.input);
        reply(requestId, undefined);
        break;
      case "stepJob": {
        // 🫀️ Same step boundary as `turn` above: a job step is exactly the unit a budgeted guest
        // yields at, so it is exactly where liveness is provable.
        const step = await actor.api.stepJob(msg.job, msg.budget);
        reply(requestId, step, undefined, beat("turn-step"));
        break;
      }
      case "cancelJob":
        reply(requestId, await actor.api.cancelJob(msg.job));
        break;
      case "takeSegmentedDownloadChunk": {
        if (!Number.isSafeInteger(msg.instanceId) || msg.instanceId < 0 || typeof msg.operationId !== "bigint" || msg.operationId <= 0n || msg.operationId > ((1n << 64n) - 1n)) throw new Error("segmented-download-authority-invalid");
        const chunk = await actor.api.takeSegmentedDownloadChunk(msg.instanceId, msg.operationId);
        // 📤️ One bound per refusal, never one "limit" for four different violations: a chunk of the wrong
        // TYPE is a wire-adaptation defect (the guest's `option<list<u8>>` reaching this worker as jco's
        // tagged `{ tag, val }` object instead of a `Uint8Array` — what the 2026-09-12 battery read as
        // an exceeded byte cap while nothing was over any cap), an empty or oversized one is a producer
        // that sliced by the wrong constant.
        if (chunk !== undefined && chunk !== null) {
          if (Object.prototype.toString.call(chunk) !== "[object Uint8Array]") throw new Error("segmented-download-chunk-type");
          if (chunk.byteLength === 0) throw new Error("segmented-download-chunk-empty");
          if (chunk.byteLength > SEGMENTED_DOWNLOAD_CHUNK_BYTES) throw new Error("segmented-download-chunk-over-cap");
        }
        reply(requestId, chunk ?? undefined);
        break;
      }
      case "checkpoint":
        reply(requestId, await actor.api.checkpoint());
        break;
      case "restore":
        await actor.api.restore(msg.state);
        reply(requestId, undefined);
        break;
      case "codec":
        reply(requestId, await actor.api.codec(msg.request), undefined, beat("turn-step"));
        break;
      case "frame": {
        if (actor.terminalPoll && (msg.frame?.kind === "Grant" || msg.frame?.kind === "Envelope")) throw new Error("actor-poll.terminal");
        const result = interpretFrame(msg.frame, actorId);
        if (result.action === "register") {
          reply(requestId, undefined);
          break;
        }
        if (result.action === "unregister") {
          grantedBudgets.delete(actorId);
          reply(requestId, undefined);
          break;
        }
        if (result.action === "unknown") {
          reply(requestId, { ignored: true });
          break;
        }
        const events = spliceInstanceOpenAssets(actor, result.envelopes.map((envelope) => envelope.payload));
        timings.events = events.length;
        timings.guestEnteredAtEpochMs = hopEpochNow();
        // One guest turn per envelope, in frame order, like the native ShardLoop: a reactor turn admits at most one event. A frame of several envelopes answers one turn result per envelope.
        const polls = [];
        for (const batch of events.length === 0 ? [[]] : events.map((event) => [event])) {
          if (actor.disposeRequested) throw new Error("actor-lifecycle.activation-mismatch");
          polls.push(await actor.api.poll(batch, undefined, undefined, result.budget));
        }
        timings.guestLeftAtEpochMs = hopEpochNow();
        reply(requestId, polls.length === 1 ? polls[0] : polls, timings);
        break;
      }
      default:
        throw new Error(`unknown shard worker message kind: ${kind}`);
    }
  } catch (error) {
    // 🩺️ Reported on BOTH channels on purpose: `replyError` answers the one caller that is awaiting
    // this request, `reportWorkerFault` names the phase/actor/module to the shell's console for the
    // boot faults nobody is awaiting a reply for. A retryable lifecycle-turn deadline is neither —
    // it is a yield the client replays, so it never reaches `onActorTrap`.
    const retryableLifecycle = kind === "turn" && retryableLifecycleTurn(error, msg.events, msg.commandPage);
    if (retryableLifecycle) console.log(`shard worker: retryable lifecycle deadline on ${faultPhase} for actor ${actorId}; receipt retained, replaying next tick`);
    else reportWorkerFault("handler", error, null);
    const terminalActor = !retryableLifecycle && (kind === "turn" || kind === "frame") && requestActor && actors.get(actorId) === requestActor && requestActor.activationGeneration === msg.activationGeneration && requestActor.api.isTerminalPollError?.(error)
      ? { actorId, activationGeneration: requestActor.activationGeneration }
      : undefined;
    if (terminalActor) requestActor.terminalPoll = true;
    replyError(requestId, error, msg.events, retryableLifecycle, terminalActor);
    if ((terminalActor || isGuestTrap(error) || (!requestActor?.disposeRequested && requestActor?.api.originalSource?.nativeRefusal !== undefined)) && requestActor && actors.get(actorId) === requestActor && !requestActor.trapped) {
      requestActor.trapped = true;
      self.postMessage({ kind: "trap", actorId, activationGeneration: requestActor.activationGeneration, message: String(error.message) });
    }
    const traced = actors.get(actorId);
    if (!retryableLifecycle && typeof traced?.api?.guestTrace === "function") {
      const trace = traced.api.guestTrace();
      if (trace) self.postMessage({ kind: "guest-trace", actorId, activationGeneration: traced.activationGeneration, trace });
    }
  } finally {
    if (leaveTurn) leaveTurn();
    endRequest();
    faultPhase = "idle";
  }
});
