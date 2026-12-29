import { environment as __wasi_cli_environment, exit as __wasi_cli_exit, stderr as __wasi_cli_stderr, stdin as __wasi_cli_stdin, stdout as __wasi_cli_stdout, terminalInput as __wasi_cli_terminalInput, terminalOutput as __wasi_cli_terminalOutput, terminalStderr as __wasi_cli_terminalStderr, terminalStdin as __wasi_cli_terminalStdin, terminalStdout as __wasi_cli_terminalStdout } from '../🪞️vendor/🤝️bytecode-alliance/🪟️preview2-shim/cli.js';
import { monotonicClock as __wasi_clocks_monotonicClock, wallClock as __wasi_clocks_wallClock } from '../🪞️vendor/🤝️bytecode-alliance/🪟️preview2-shim/clocks.js';
import { error as __wasi_io_error, poll as __wasi_io_poll, streams as __wasi_io_streams } from '../🪞️vendor/🤝️bytecode-alliance/🪟️preview2-shim/io.js';
import { insecureSeed as __wasi_random_insecureSeed, random as __wasi_random_random } from '../🪞️vendor/🤝️bytecode-alliance/🪟️preview2-shim/random.js';
"use components";
export function instantiate(getCoreModule, imports, instantiateCore, options) {
  const WebAssembly = options?.shim?.globals?.WebAssembly ?? globalThis.WebAssembly;
  if (typeof instantiateCore === 'undefined') {
    if (typeof WebAssembly === 'undefined') throw new Error('no WebAssembly implementation is available: pass instantiateCore or options.shim.globals.WebAssembly');
    instantiateCore = (module, importObject) => WebAssembly.instantiate(module, importObject);
  }
  
  let dv = new DataView(new ArrayBuffer());
  const dataView = mem => dv.buffer === mem.buffer ? dv : dv = new DataView(mem.buffer);
  
  function toInt64(val) {
    const converted = BigInt(val)
    
    return BigInt.asIntN(64, converted);
  }
  
  
  function toUint64(val) {
    const converted = BigInt(val)
    
    return BigInt.asUintN(64, converted);
  }
  
  
  function toInt32(val) {
    
    return val >> 0;
  }
  
  
  function toUint32(val) {
    
    return val >>> 0;
  }
  
  
  function toUint8(val) {
    
    val >>>= 0;
    val %= 2 ** 8;
    return val;
  }
  
  
  function _isValidNumericPrimitive(ty, v) {
    if (v === undefined || v === null) { return false; }
    switch (ty) {
      case 'bool':
      return v === 0 || v === 1;
      break;
      case 'u8':
      return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 255;
      break;
      case 's8':
      return typeof v === 'number' && Number.isInteger(v) && v >= -128 && v <= 127;
      break;
      case 'u16':
      return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 65535;
      break;
      case 's16':
      return typeof v === 'number' && Number.isInteger(v) && v >= -32768 && v <= 32767;
      case 'u32':
      return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 4_294_967_295;
      case 's32':
      return typeof v === 'number' && Number.isInteger(v) && v >= -2_147_483_648 && v <= 2_147_483_647;
      case 'u64':
      return typeof v === 'bigint' && v >= 0 && v <= 18_446_744_073_709_551_615n;
      case 's64':
      return typeof v === 'bigint' && v >= -9223372036854775808n && v <= 9223372036854775807n;
      break;
      case 'f32':
      case 'f64': return typeof v === 'number';
      default:
      return false;
    }
    return true;
  }
  
  function _requireValidNumericPrimitive(ty, v) {
    if (v === undefined  || v === null || !_isValidNumericPrimitive(ty, v)) {
      throw new TypeError(`invalid ${ty} value [${v}]`);
    }
    return true;
  }
  const utf16Decoder = new TextDecoder('utf-16', { fatal: true, ignoreBOM: true });
  
  const isLE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  
  function _utf16AllocateAndEncode(str, realloc, memory) {
    if (typeof str !== 'string') {
      throw new TypeError('expected a string, received [' + typeof str + ']');
    }
    const len = str.length;
    const ptr = realloc(0, 0, 2, len * 2);
    const out = new Uint16Array(memory.buffer, ptr, len);
    const put = isLE
    ? (i, ch) => { out[i] = ch; }
    : (i, ch) => { out[i] = (ch & 0xff) << 8 | ch >>> 8; };
    for (let i = 0; i < len; i++) {
      let ch = str.charCodeAt(i);
      if ((ch & 0xf800) === 0xd800) {
        if (ch < 0xdc00 && i + 1 < len && (str.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
          put(i++, ch);
          ch = str.charCodeAt(i);
        } else {
          // Unpaired surrogates are replaced, as when converting to a `USVString`
          ch = 0xfffd;
        }
      }
      put(i, ch);
    }
    return { ptr, len, codepoints: [...str].length };
  }
  
  const TEXT_DECODER_UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const TEXT_ENCODER_UTF8 = new TextEncoder();
  
  function _utf8AllocateAndEncode(s, realloc, memory) {
    if (typeof s !== 'string') {
      throw new TypeError('expected a string, received [' + typeof s + ']');
    }
    if (s.length === 0) { return { ptr: 1, len: 0 }; }
    // Compute the exact allocation size up front. Some older preview1
    // adapters only support an initial allocation, not a subsequent shrink.
    let len = 0;
    let codepoints = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      codepoints++;
      if (ch < 0x80) { len += 1; }
      else if (ch < 0x800) { len += 2; }
      else if (ch >= 0xd800 && ch <= 0xdbff &&
      i + 1 < s.length &&
      (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
        len += 4;
        i++;
      } else { len += 3; }
    }
    const ptr = realloc(0, 0, 1, len);
    const { read, written } = TEXT_ENCODER_UTF8.encodeInto(
    s,
    new Uint8Array(memory.buffer, ptr, len),
    );
    if (read !== s.length || written !== len) {
      throw new Error('failed to encode whole string');
    }
    const res = { ptr, len, codepoints };
    return res;
  }
  
  const T_FLAG = 1 << 30;
  const HANDLE_INDEX_SPACES = new Map();
  
  function getHandleIndexSpace(key) {
    let space = HANDLE_INDEX_SPACES.get(key);
    if (space === undefined) {
      // One index space per component instance (Canonical ABI
      // `inst.handles`): resource handles, waitables, waitable sets and
      // error contexts share it. Freed indices are reused LIFO, as
      // `Table.add` does. Index 0 is never a handle.
      space = {
        next: 1,
        free: [],
        alloc() { return this.free.length > 0 ? this.free.pop() : this.next++; },
        release(idx) { this.free.push(idx); },
      };
      HANDLE_INDEX_SPACES.set(key, space);
    }
    return space;
  }
  
  
  function rscTableCreateOwn(table, rep) {
    table._createdReps.add(rep);
    const handle = getHandleIndexSpace(table._componentIdx ?? table).alloc();
    table[handle << 1] = 0;
    table[(handle << 1) + 1] = rep | T_FLAG;
    return handle;
  }
  
  const RESOURCE_SCOPE_TASKS = new Map();
  const WebAssemblyRuntimeError = WebAssembly.RuntimeError;
  
  function rscTableRemove(table, handle) {
    const scope = table[handle << 1];
    const val = table[(handle << 1) + 1];
    const own = (val & T_FLAG) !== 0;
    const rep = val & ~T_FLAG;
    if (val === undefined || val === 0 || (scope & T_FLAG) !== 0) {
      throw new WebAssemblyRuntimeError(`unknown handle index ${handle}`);
    }
    if (own && scope !== 0) {
      throw new WebAssemblyRuntimeError('cannot remove owned resource while borrowed');
    }
    const borrowTask = own ? undefined : RESOURCE_SCOPE_TASKS.get(scope);
    // Mark the slot freed and give its index back to the instance's space.
    table[handle << 1] = T_FLAG;
    table[(handle << 1) + 1] = 0;
    getHandleIndexSpace(table._componentIdx ?? table).release(handle);
    borrowTask?.removeBorrowedHandle();
    return { rep, scope, own };
  }
  
  let RESOURCE_SCOPE_ID = 0;
  
  let curResourceBorrows = [];
  const ASYNC_TASKS_BY_COMPONENT_IDX = new Map();
  const ASYNC_CURRENT_COMPONENT_IDXS = [];
  const CURRENT_TASK_META = {};
  
  function getCurrentTask(componentIdx, taskID) {
    let usedGlobal = false;
    if (componentIdx === undefined || componentIdx === null) {
      throw new Error('missing component idx'); // TODO(fix)
      // componentIdx = ASYNC_CURRENT_COMPONENT_IDXS.at(-1);
      // usedGlobal = true;
    }
    
    const taskMetas = ASYNC_TASKS_BY_COMPONENT_IDX.get(componentIdx);
    if (taskMetas === undefined || taskMetas.length === 0) { return undefined; }
    
    if (taskID) {
      return taskMetas.find(meta => meta.task.id() === taskID);
    }
    
    // The task whose guest code is running is the one the metadata
    // wrappers record for the component (and restore when a suspended
    // stack resumes). The component's most recently created task may
    // be another one, e.g. a prepared callee that has not entered yet
    // while an earlier task of the component is suspended.
    const current = CURRENT_TASK_META[componentIdx];
    if (current && current.taskID !== undefined) {
      const currentMeta = taskMetas.find(meta => meta.task.id() === current.taskID);
      if (currentMeta) { return currentMeta; }
    }
    
    const taskMeta = taskMetas[taskMetas.length - 1];
    if (!taskMeta || !taskMeta.task) { return undefined; }
    
    return taskMeta;
  }
  
  const _debugLog = (...args) => {
    if (!globalThis?.process?.env?.JCO_DEBUG) { return; }
    console.debug(...args);
  };
  
  const I32_MAX= 2_147_483_647;
  
  const I32_MIN = -2_147_483_648;
  
  const _typeCheckValidI32 = (n) => typeof n === 'number' && n >= I32_MIN && n <= I32_MAX;
  
  
  function _getGlobalCurrentTaskMeta(componentIdx) {
    const v = componentIdx === undefined || componentIdx === null
    ? CURRENT_TASK_META.current
    : CURRENT_TASK_META[componentIdx];
    if (v === undefined || v === null) {
      return undefined;
    }
    return { ...v };
  }
  
  
  function contextSet(ctx, value) {
    const { slot } = ctx;
    if (slot === undefined) { throw new TypeError("missing slot"); }
    if (!(_typeCheckValidI32(value))) { throw new Error('invalid value for context set (not valid i32)'); }
    
    // Guest callbacks use their component's task register. FACT
    // adapters have no component index; post-return also runs
    // after the callee register is cleared. Both use the executing
    // task, whose context FACT temporarily saves and restores.
    let currentTaskMeta = _getGlobalCurrentTaskMeta(ctx.componentIdx);
    let taskMeta = currentTaskMeta
    ? getCurrentTask(currentTaskMeta.componentIdx, currentTaskMeta.taskID)
    : undefined;
    
    // A post-return may run after the callee has exited. Its
    // per-component register can therefore name a task which is
    // no longer live; fall back to FACT's executing task.
    if (!taskMeta) {
      currentTaskMeta = _getGlobalCurrentTaskMeta();
      taskMeta = currentTaskMeta
      ? getCurrentTask(currentTaskMeta.componentIdx, currentTaskMeta.taskID)
      : undefined;
    }
    if (!currentTaskMeta) {
      throw new Error(`missing/incomplete global current task meta for component idx [${ctx.componentIdx}] during context set`);
    }
    if (!taskMeta) { throw new Error('failed to retrieve current task'); }
    
    let task = taskMeta.task;
    if (!task) { throw new Error('invalid/missing current task in metadata while setting context'); }
    
    _debugLog('[contextSet()] args', {
      slot,
      value,
      storage: task.storage,
      taskID: task.id(),
      componentIdx: task.componentIdx(),
    });
    
    if (slot < 0 || slot >= task.storage.length) { throw new Error('invalid slot for current task'); }
    task.storage[slot] = value;
  }
  
  
  function contextGet(ctx) {
    const { slot } = ctx;
    if (slot === undefined) { throw new TypeError("missing slot"); }
    
    // Guest callbacks use their component's task register. FACT
    // adapters have no component index; post-return also runs
    // after the callee register is cleared. Both use the executing
    // task, whose context FACT temporarily saves and restores.
    let currentTaskMeta = _getGlobalCurrentTaskMeta(ctx.componentIdx);
    let taskMeta = currentTaskMeta
    ? getCurrentTask(currentTaskMeta.componentIdx, currentTaskMeta.taskID)
    : undefined;
    
    // A post-return may run after the callee has exited. Its
    // per-component register can therefore name a task which is
    // no longer live; fall back to FACT's executing task.
    if (!taskMeta) {
      currentTaskMeta = _getGlobalCurrentTaskMeta();
      taskMeta = currentTaskMeta
      ? getCurrentTask(currentTaskMeta.componentIdx, currentTaskMeta.taskID)
      : undefined;
    }
    if (!currentTaskMeta) {
      throw new Error(`missing/incomplete global current task meta for component idx [${ctx.componentIdx}] during context get`);
    }
    if (!taskMeta) { throw new Error('failed to retrieve current task'); }
    
    let task = taskMeta.task;
    if (!task) { throw new Error('invalid/missing current task in metadata while getting context'); }
    
    _debugLog('[contextGet()] args', {
      slot,
      storage: task.storage,
      taskID: task.id(),
      componentIdx: task.componentIdx(),
    });
    
    if (slot < 0 || slot >= task.storage.length) { throw new Error('invalid slot for current task'); }
    
    return task.storage[slot];
  }
  
  
  function _withGlobalCurrentTaskMeta(args) {
    _debugLog('[_withGlobalCurrentTaskMeta()] args', args);
    if (!args) { throw new TypeError('args missing'); }
    if (args.taskID === undefined) { throw new TypeError('missing task ID'); }
    if (args.componentIdx === undefined) { throw new TypeError('missing component idx'); }
    if (!args.fn) { throw new TypeError('missing fn'); }
    const { taskID, componentIdx, fn } = args;
    const previous = CURRENT_TASK_META[componentIdx] ?? null;
    const previousCurrent = CURRENT_TASK_META.current ?? null;
    
    try {
      CURRENT_TASK_META.current =
      CURRENT_TASK_META[componentIdx] = { taskID, componentIdx };
      return fn();
    } catch (err) {
      _debugLog("error while executing sync callee/callback", {
        ...args,
        err,
      });
      throw err;
    } finally {
      // Synchronous wrappers can nest without any intervening JS
      // scheduling. Restore the caller rather than clearing it so
      // helper core exports (for example fused return adapters) can
      // temporarily run under a different task of the same component.
      CURRENT_TASK_META[componentIdx] = previous;
      CURRENT_TASK_META.current = previousCurrent;
    }
  }
  
  function taskReturn(ctx) {
    const {
      componentIdx,
      getMemoryFn,
      memoryIdx,
      callbackFnIdx,
      liftFns,
      lowerFns,
      stringEncoding,
    } = ctx;
    const params = [...arguments].slice(1);
    const memory = getMemoryFn();
    let useDirectParams = ctx.useDirectParams;
    
    const { taskID } = _getGlobalCurrentTaskMeta(componentIdx);
    
    const taskMeta = getCurrentTask(componentIdx, taskID);
    if (!taskMeta) { throw new Error('failed to retrieve current task metadata'); }
    
    const task = taskMeta.task;
    if (!task) { throw new Error('invalid/missing current task in metadata'); }
    task.validateResourceBorrowScope();
    
    // Canonical ABI `canon_task_return`: the result type must be the one of
    // the task's function type.
    const expectedResultType = task.returnResultTypeIdx();
    if (expectedResultType !== null && ctx.resultTypeIdx !== undefined && ctx.resultTypeIdx !== expectedResultType) {
      throw new WebAssemblyRuntimeError('task.return result type does not match the function type');
    }
    
    _debugLog('[taskReturn()] args', {
      componentIdx,
      taskID: task.id(),
      subtaskID: task.getParentSubtask()?.id(),
      callbackFnIdx,
      memoryIdx,
      liftFns,
      lowerFns,
      params,
    });
    
    // If we are in a subtask, and have a fused helper function provided to use
    // via PrepareCall, we can use that function rather than performing lifting manually.
    //
    // See also documentation on `HostIntrinsic::PrepareCall`
    const subtaskCallMetadata = task.getParentSubtask()?.getCallMetadata();
    if (subtaskCallMetadata?.returnFn && !subtaskCallMetadata.returnFnCalled) {
      _debugLog('[taskReturn()] calling return fn on subtask', {
        componentIdx,
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        returnFnParams: [...params, subtaskCallMetadata.resultPtr],
      });
      const callerTask = task.getParentSubtask().getParentTask();
      const res = _withGlobalCurrentTaskMeta({
        taskID: callerTask.id(),
        componentIdx: callerTask.componentIdx(),
        fn: () => subtaskCallMetadata.returnFn.apply(null, [...params, subtaskCallMetadata.resultPtr]),
      });
      // For sync-lowered calls the fused [return-call] helper returns
      // the lowering's flat result directly; stash it for
      // _syncStartCall to return to the blocked caller.
      subtaskCallMetadata.returnFnResult = res;
      subtaskCallMetadata.returnFnCalled = true;
      task.resolve([]);
      return;
    }
    
    const expectedMemoryIdx = task.getReturnMemoryIdx();
    if (expectedMemoryIdx !== null && memoryIdx !== null && expectedMemoryIdx !== memoryIdx) {
      _debugLog("[taskReturn()] mismatched memory indices", { expectedMemoryIdx, memoryIdx });
      throw new Error('task.return memory [' + memoryIdx + '] does not match task [' + expectedMemoryIdx + ']');
    }
    
    task.callbackFnIdx = callbackFnIdx;
    
    if (!memory && liftFns.length > 4) {
      _debugLog("[taskReturn()] memory not present for max async flat lifts");
      throw new Error('memory must be present if more than max async flat lifts are performed');
    }
    
    let liftCtx = { memory, useDirectParams, params, componentIdx, stringEncoding };
    if (!useDirectParams) {
      if (!memory) {
        _debugLog('missing memory despite indirect param usage', { useDirectParams, liftCtx, ctx });
        throw new Error('missing memory despite indirect param usage');
      }
      liftCtx.storagePtr = params[0] >>> 0;
      liftCtx.storageLen = params[1];
    }
    
    const liftedResults = [];
    _debugLog('[taskReturn()] lifting results out of memory', { liftCtx });
    for (const liftFn of liftFns) {
      if (liftCtx.storageLen !== undefined && liftCtx.storageLen <= 0) {
        _debugLog(`[taskReturn()] ran out of range while writing storageLen = [${liftCtx.storageLen}]`);
        throw new Error('ran out of storage while writing');
      }
      const [ val, newLiftCtx ] = liftFn(liftCtx);
      liftCtx = newLiftCtx;
      liftedResults.push(val);
    }
    
    task.resolve(liftedResults);
  }
  const ASYNC_STATE = new Map();
  
  function promiseWithResolvers() {
    if (Promise.withResolvers) {
      return Promise.withResolvers();
    } else {
      let resolve;
      let reject;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    }
  }
  
  class Waitable {
    #componentIdx;
    
    #pendingEventFn = null;
    
    #promise;
    #resolve;
    #reject;
    
    #waitableSet = null;
    
    #hasSyncWaiter = false;
    
    #idx = null; // to component-global waitables
    
    target;
    
    constructor(args) {
      const { componentIdx, target } = args;
      this.#componentIdx = componentIdx;
      this.target = args.target;
      this.#resetPromise();
    }
    
    componentIdx() { return this.#componentIdx; }
    isInSet() { return this.#waitableSet !== null; }
    
    idx() { return this.#idx; }
    setIdx(idx) {
      if (idx === 0) { throw new Error("waitable idx cannot be zero"); }
      this.#idx = idx;
    }
    
    setTarget(tgt) { this.target = tgt; }
    
    #resetPromise() {
      const { promise, resolve, reject } = promiseWithResolvers()
      this.#promise = promise;
      this.#resolve = resolve;
      this.#reject = reject;
    }
    
    resolve() { this.#resolve(); }
    reject(err) { this.#reject(err); }
    promise() { return this.#promise; }
    
    hasPendingEvent() {
      // _debugLog('[Waitable#hasPendingEvent()]', {
        //     componentIdx: this.#componentIdx,
        //     waitable: this,
        //     waitableSet: this.#waitableSet,
        //     hasPendingEvent: this.#pendingEventFn !== null,
        // });
        return this.#pendingEventFn !== null;
      }
      
      setPendingEvent(fn) {
        _debugLog('[Waitable#setPendingEvent()] args', {
          waitable: this,
          inSet: this.#waitableSet,
        });
        this.#pendingEventFn = fn;
      }
      
      getPendingEvent() {
        _debugLog('[Waitable#getPendingEvent()] args', {
          waitable: this,
          inSet: this.#waitableSet,
          hasPendingEvent: this.#pendingEventFn !== null,
        });
        if (this.#pendingEventFn === null) { return null; }
        const eventFn = this.#pendingEventFn;
        this.#pendingEventFn = null;
        const e = eventFn();
        this.#resetPromise();
        return e;
      }
      
      join(waitableSet) {
        _debugLog('[Waitable#join()] args', {
          waitable: this,
          waitableSet: waitableSet,
          isRemoval: waitableSet === null,
        });
        
        if (this.#waitableSet === undefined) {
          throw new TypeError('waitable set must be not be undefined');
        }
        
        if (this.#waitableSet) {
          this.#waitableSet.removeWaitable(this);
        }
        
        this.#waitableSet = waitableSet;
        
        if (waitableSet) {
          this.#waitableSet.addWaitable(this);
        }
      }
      
      drop() {
        _debugLog('[Waitable#drop()] args', {
          componentIdx: this.#componentIdx,
          waitable: this,
        });
        this.join(null);
      }
      
      async waitForPendingEvent(args) {
        const { cstate } = args;
        if (!cstate) { throw new TypeError('missing component state'); }
        
        if (this.#waitableSet !== null || this.#hasSyncWaiter) {
          throw new Error("waitable is already in a set/has a sync waiter");
        }
        this.#hasSyncWaiter = true;
        await cstate.waitUntil({
          cancellable: false,
          readyFn: () => this.hasPendingEvent(),
        });
        this.#hasSyncWaiter = false;
      }
      
    }
    const INSTANCE_FLAGS = new Map();
    const STORE_TRAP = { error: null };
    const STORE_ASYNC_STATE = { deadlockCheck: null, pendingHostOperations: 0 };
    
    function _checkForDeadlock() {
      if (STORE_ASYNC_STATE.deadlockCheck !== null || STORE_TRAP.error !== null) { return; }
      STORE_ASYNC_STATE.deadlockCheck = setTimeout(() => {
        STORE_ASYNC_STATE.deadlockCheck = null;
        if (STORE_TRAP.error !== null || STORE_ASYNC_STATE.pendingHostOperations > 0) { return; }
        
        const suspendedTasks = new Set();
        for (const state of ASYNC_STATE.values()) {
          if (state.hasPendingSchedulerWork()) {
            state.runTickLoop();
            return;
          }
          for (const meta of state.suspendedTaskMetas()) {
            suspendedTasks.add(meta.task);
          }
        }
        
        const unresolvedRoots = new Set();
        for (const task of suspendedTasks) {
          const root = task.getRootTask();
          if (!root.isResolvedState()) { unresolvedRoots.add(root); }
        }
        if (unresolvedRoots.size === 0) { return; }
        
        const err = new WebAssemblyRuntimeError('wasm trap: deadlock detected: event loop cannot make further progress');
        // Which tasks were waiting, and on whose behalf. The message stays
        // exactly what the Canonical ABI calls for, so this rides alongside
        // it: a deadlock reported from a real program is otherwise a bare
        // sentence, and the state that produced it is gone by the time
        // anyone reads the failure.
        err.deadlockDetail = {
          pendingHostOperations: STORE_ASYNC_STATE.pendingHostOperations,
          suspendedTasks: [...suspendedTasks].map((task) => ({
            taskID: task.id(),
            componentIdx: task.componentIdx(),
            state: task.taskState(),
            rootTaskID: task.getRootTask().id(),
          })),
          unresolvedRootTaskIDs: [...unresolvedRoots].map((root) => root.id()),
        };
        STORE_TRAP.error = err;
        for (const root of unresolvedRoots) {
          root.setErrored(err);
          root.reject(err);
        }
        for (const task of suspendedTasks) {
          if (!task.isResolvedState() && unresolvedRoots.has(task.getRootTask())) {
            task.setErrored(err);
            task.reject(err);
          }
        }
        // A deadlock is a trap of the whole store: no instance may be entered again.
        for (const state of ASYNC_STATE.values()) { state.markTrapped(err); }
        for (const state of ASYNC_STATE.values()) { state.abandonLockWaiters(); }
        for (const state of ASYNC_STATE.values()) { state.abandonAdmissionWaiters(); }
        for (const state of ASYNC_STATE.values()) { state.runTickLoop(); }
      }, 0);
    }
    
    const CORE_TRAP_MESSAGES = new Map([
    ['unreachable', "wasm trap: wasm `unreachable` instruction executed"],
    ['memory access out of bounds', "wasm trap: out of bounds memory access"],
    ['divide by zero', "wasm trap: integer divide by zero"],
    ['remainder by zero', "wasm trap: integer divide by zero"],
    ['divide result unrepresentable', "wasm trap: integer overflow"],
    ['float unrepresentable in integer range', "wasm trap: invalid conversion to integer"],
    ['table index is out of bounds', "wasm trap: undefined element: out of bounds table access"],
    ['function signature mismatch', "wasm trap: indirect call type mismatch"],
    ['call stack exhausted', "wasm trap: call stack exhausted"],
    ]);
    function _normalizeCoreTrap(err) {
      if (!(err instanceof WebAssemblyRuntimeError)) { return err; }
      const message = CORE_TRAP_MESSAGES.get(err.message);
      if (message !== undefined) { err.message = message; }
      return err;
    }
    
    class RepTable {
      // Sentinel marking a freed slot; the freelist link for a freed slot
      // lives in the odd cell. This keeps get()/contains()/remove() on freed
      // reps well-defined (previously they returned/corrupted freelist links).
      static FREE = Symbol('RepTable.free');
      
      #data = [0, null];
      #size = 0;
      #target;
      // An index space shared with the other handle kinds of a component
      // instance (see `getHandleIndexSpace`); without one, this table keeps
      // its own free list.
      #space = null;
      
      constructor(args) {
        this.target = args?.target;
        this.#space = args?.space ?? null;
      }
      
      data() { return this.#data; }
      
      insert(val) {
        if (this.#space !== null) {
          const rep = this.#space.alloc();
          this.#data[rep << 1] = val;
          this.#data[(rep << 1) + 1] = null;
          this.#size += 1;
          return rep;
        }
        _debugLog('[RepTable#insert()] args', { val, target: this.target });
        const freeIdx = this.#data[0];
        if (freeIdx === 0) {
          this.#data.push(val);
          this.#data.push(null);
          const rep = (this.#data.length >> 1) - 1;
          _debugLog('[RepTable#insert()] inserted', { val, target: this.target, rep });
          this.#size += 1;
          return rep;
        }
        const placementIdx = freeIdx << 1;
        if (this.#data[placementIdx] !== RepTable.FREE) {
          throw new Error('corrupt rep table freelist: head does not point at a freed slot');
        }
        this.#data[0] = this.#data[placementIdx + 1];
        this.#data[placementIdx] = val;
        this.#data[placementIdx + 1] = null;
        _debugLog('[RepTable#insert()] inserted', { val, target: this.target, rep: freeIdx });
        this.#size += 1;
        return freeIdx;
      }
      
      get(rep) {
        _debugLog('[RepTable#get()] args', { rep, target: this.target });
        if (rep === 0) { throw new WebAssemblyRuntimeError('invalid resource rep during get, (cannot be 0)'); }
        
        const baseIdx = rep << 1;
        const val = this.#data[baseIdx];
        if (val === RepTable.FREE) { return undefined; }
        return val;
      }
      
      contains(rep) {
        _debugLog('[RepTable#contains()] args', { rep, target: this.target });
        if (rep === 0) { throw new Error('invalid resource rep during contains, (cannot be 0)'); }
        
        const baseIdx = rep << 1;
        const val = this.#data[baseIdx];
        return val !== RepTable.FREE && !!val;
      }
      
      remove(rep) {
        _debugLog('[RepTable#remove()] args', { rep, target: this.target });
        if (rep === 0) { throw new Error('invalid resource rep during remove, (cannot be 0)'); }
        if (this.#space !== null) {
          const baseIdx = rep << 1;
          const val = this.#data[baseIdx];
          if (val === undefined || val === RepTable.FREE) {
            throw new WebAssemblyRuntimeError(`unknown handle index ${rep}`);
          }
          this.#data[baseIdx] = RepTable.FREE;
          this.#data[baseIdx + 1] = null;
          this.#size -= 1;
          this.#space.release(rep);
          return val;
        }
        if (this.#data.length === 2) { throw new Error('invalid'); }
        
        const baseIdx = rep << 1;
        if (baseIdx >= this.#data.length) {
          throw new Error(`invalid rep [${rep}] during remove, out of range`);
        }
        const val = this.#data[baseIdx];
        if (val === RepTable.FREE) {
          throw new WebAssemblyRuntimeError(`double removal of rep [${rep}] (already freed)`);
        }
        
        this.#data[baseIdx] = RepTable.FREE;
        this.#data[baseIdx + 1] = this.#data[0];
        this.#data[0] = rep;
        this.#size -= 1;
        
        return val;
      }
      
      size() { return this.#size; }
      
      clear() {
        _debugLog('[RepTable#clear()] args', { rep, target: this.target });
        this.#data = [0, null];
      }
    }
    
    class ComponentAsyncState {
      static EVENT_HANDLER_EVENTS = [ 'backpressure-change' ];
      
      static TickResult = {
        // no suspended tasks remain
        DONE: 'done',
        // a suspended task was resumed (more may be ready)
        RESUMED: 'resumed',
        // suspended tasks remain but none were ready
        IDLE: 'idle',
      };
      
      #componentIdx;
      #callingAsyncImport = false;
      #syncImportWait = promiseWithResolvers();
      #lockHolderTaskID = null;
      #lockWaiters = [];
      #admissionQueue = [];
      #lockHandoffScheduled = false;
      #pendingTaskStarts = 0;
      #parkedTasks = new Map();
      #suspendedTasksByTaskID = new Map();
      #suspendedTaskIDs = [];
      #errored = null;
      #trapped = false;
      #trapError = null;
      #backpressure = 0;
      #backpressureWaiters = 0n;
      
      #handlerMap = new Map();
      #nextHandlerID = 0n;
      
      #tickLoop = null;
      #tickLoopInterval = null;
      
      #onExclusiveReleaseHandlers = [];
      
      #mayLeave = true;
      
      handles;
      subtasks;
      
      constructor(args) {
        this.#componentIdx = args.componentIdx;
        this.handles = new RepTable({
          target: `component [${this.#componentIdx}] handles (waitable objects)`,
          space: getHandleIndexSpace(this.#componentIdx),
        });
        this.subtasks = new RepTable({ target: `component [${this.#componentIdx}] subtasks` });
      };
      
      componentIdx() { return this.#componentIdx; }
      
      get mayLeave() {
        const flags = INSTANCE_FLAGS.get(this.#componentIdx);
        return flags === undefined ? this.#mayLeave : flags.value === 1;
      }
      set mayLeave(value) {
        if (typeof value !== 'boolean') { throw new TypeError('mayLeave must be a boolean'); }
        this.#mayLeave = value;
        const flags = INSTANCE_FLAGS.get(this.#componentIdx);
        if (flags !== undefined) { flags.value = value ? 1 : 0; }
      }
      
      errored() { return this.#errored !== null; }
      setErrored(err) {
        _debugLog('[ComponentAsyncState#setErrored()] component errored', { err, componentIdx: this.#componentIdx });
        if (this.#errored) { return; }
        if (!err) {
          err = new Error('error elswehere (see other component instance error)')
          err.componentIdx = this.#componentIdx;
        }
        this.#errored = err;
      }
      
      markTrapped(err) {
        if (!(err instanceof WebAssemblyRuntimeError)) {
          return false;
        }
        err = _normalizeCoreTrap(err);
        this.#trapped = true;
        if (this.#trapError === null) { this.#trapError = err; }
        _debugLog('[ComponentAsyncState#markTrapped()] component trapped', { err, componentIdx: this.#componentIdx });
        if (STORE_TRAP.error === null) { STORE_TRAP.error = err; }
        return true;
      }
      
      isTrapped() { return this.#trapped; }
      // For work that was already under way or queued when the instance
      // trapped: it fails with that trap (nothing runs after a trap).
      throwIfInterrupted() {
        if (this.#trapped) {
          throw this.#trapError ?? new WebAssemblyRuntimeError("wasm trap: cannot enter component instance");
        }
      }
      throwIfTrapped() {
        if (this.#trapped) {
          throw new WebAssemblyRuntimeError("wasm trap: cannot enter component instance");
        }
      }
      
      callingSyncImport(val) {
        if (val === undefined) { return this.#callingAsyncImport; }
        if (typeof val !== 'boolean') { throw new TypeError('invalid setting for async import'); }
        const prev = this.#callingAsyncImport;
        this.#callingAsyncImport = val;
        if (prev === true && this.#callingAsyncImport === false) {
          this.#notifySyncImportEnd();
        }
      }
      
      #notifySyncImportEnd() {
        const existing = this.#syncImportWait;
        this.#syncImportWait = promiseWithResolvers();
        existing.resolve();
      }
      
      async waitForSyncImportCallEnd() {
        await this.#syncImportWait.promise;
      }
      
      setBackpressure(v) {
        this.#backpressure = v;
        return this.#backpressure
      }
      getBackpressure() { return this.#backpressure; }
      
      incrementBackpressure() {
        const current = this.#backpressure;
        if (current < 0 || current > 2**16) {
          throw new Error(`invalid current backpressure value [${current}]`);
        }
        const newValue = this.getBackpressure() + 1;
        if (newValue >= 2**16) {
          throw new Error(`invalid new backpressure value [${newValue}], overflow`);
        }
        return this.setBackpressure(newValue);
      }
      
      decrementBackpressure() {
        const current = this.#backpressure;
        if (current < 0 || current > 2**16) {
          throw new Error(`invalid current backpressure value [${current}]`);
        }
        // Canonical ABI `backpressure.dec`: trap if the counter would go
        // below zero.
        const newValue = current - 1;
        if (newValue < 0) {
          throw new WebAssemblyRuntimeError('backpressure counter underflow');
        }
        return this.setBackpressure(newValue);
      }
      hasBackpressure() { return this.#backpressure > 0; }
      
      waitForBackpressure() {
        let backpressureCleared = false;
        const cstate = this;
        cstate.addBackpressureWaiter();
        const handlerID = this.registerHandler({
          event: 'backpressure-change',
          fn: (bp) => {
            if (bp === 0) {
              cstate.removeHandler(handlerID);
              backpressureCleared = true;
            }
          }
        });
        return new Promise((resolve) => {
          const interval = setInterval(() => {
            if (backpressureCleared) { return; }
            clearInterval(interval);
            cstate.removeBackpressureWaiter();
            resolve(null);
          }, 0);
        });
      }
      
      registerHandler(args) {
        const { event, fn } = args;
        if (!event) { throw new Error("missing handler event"); }
        if (!fn) { throw new Error("missing handler fn"); }
        
        if (!ComponentAsyncState.EVENT_HANDLER_EVENTS.includes(event)) {
          throw new Error(`unrecognized event handler [${event}]`);
        }
        
        const handlerID = this.#nextHandlerID++;
        let handlers = this.#handlerMap.get(event);
        if (!handlers) {
          handlers = [];
          this.#handlerMap.set(event, handlers)
        }
        
        handlers.push({ id: handlerID, fn, event });
        return handlerID;
      }
      
      removeHandler(args) {
        const { event, handlerID } = args;
        const registeredHandlers = this.#handlerMap.get(event);
        if (!registeredHandlers) { return; }
        const found = registeredHandlers.find(h => h.id === handlerID);
        if (!found) { return; }
        this.#handlerMap.set(event, this.#handlerMap.get(event).filter(h => h.id !== handlerID));
      }
      
      getBackpressureWaiters() { return this.#backpressureWaiters; }
      addBackpressureWaiter() { this.#backpressureWaiters++; }
      removeBackpressureWaiter() {
        this.#backpressureWaiters--;
        if (this.#backpressureWaiters < 0) {
          throw new Error("unexepctedly negative number of backpressure waiters");
        }
      }
      
      // The per-slice mutual-exclusion lock for guest execution in this
      // component instance. Guest slices (callback invocations and
      // sync-lifted bodies) must be atomic per component even across the
      // JSPI suspensions jco introduces for host imports: wit-bindgen's
      // executors publish per-task state in single linear-memory cells
      // (the wasip3-task pointer, context-local storage discipline) that
      // an interleaved slice of the same component corrupts
      //
      // The lock is *owned*: acquisition records the holder task and
      // release is a no-op for anyone else, so a task exiting can no
      // longer drop a hold it does not own (blind acquire/release-any
      // was the previous discipline). Contended acquisition queues
      // FIFO; release hands the lock to the next waiter directly.
      isExclusivelyLocked() { return this.#lockHolderTaskID !== null; }
      exclusivelyLockedBy(taskID) { return this.#lockHolderTaskID === taskID; }
      
      exclusiveLock(taskID) {
        _debugLog('[ComponentAsyncState#exclusiveLock()]', {
          holder: this.#lockHolderTaskID,
          requester: taskID,
          componentIdx: this.#componentIdx,
        });
        if (taskID === undefined || taskID === null) {
          throw new Error('exclusive lock requires the acquiring task id');
        }
        if (this.#lockHolderTaskID !== null) {
          throw new Error(`component [${this.#componentIdx}] exclusive lock held by task [${this.#lockHolderTaskID}], requested by [${taskID}]`);
        }
        this.#lockHolderTaskID = taskID;
      }
      
      // Awaitable acquisition: takes the lock immediately when free,
      // otherwise queues FIFO behind the current holder and earlier
      // waiters. The resolved promise implies ownership.
      acquireExclusiveLock(taskID) {
        if (taskID === undefined || taskID === null) {
          throw new Error('exclusive lock requires the acquiring task id');
        }
        if (this.#lockHolderTaskID === null) {
          this.#lockHolderTaskID = taskID;
          _debugLog('[ComponentAsyncState#acquireExclusiveLock()] acquired', {
            holder: taskID,
            componentIdx: this.#componentIdx,
          });
          return;
        }
        if (this.#lockHolderTaskID === taskID) {
          throw new Error(`task [${taskID}] already holds the lock for component [${this.#componentIdx}]`);
        }
        _debugLog('[ComponentAsyncState#acquireExclusiveLock()] waiting', {
          holder: this.#lockHolderTaskID,
          requester: taskID,
          componentIdx: this.#componentIdx,
          queued: this.#lockWaiters.length,
        });
        return new Promise((resolve) => {
          this.#lockWaiters.push({ taskID, resolve });
        });
      }
      
      // Release every queued entry without granting ownership, so that
      // calls waiting to enter a trapped store fail instead of hanging.
      // FIFO admission of tasks entering this instance (Canonical ABI
      // `inst.pending`): a task enters only after every task that asked to
      // enter before it has entered or given up, so calls enter in the order
      // they were made, whatever each waits for on the way.
      takeAdmissionTicket(taskID) {
        const ticket = { taskID, ...promiseWithResolvers() };
        this.#admissionQueue.push(ticket);
        return ticket;
      }
      hasPendingAdmissions() { return this.#admissionQueue.length > 0; }
      waitForAdmissionTurn(ticket) {
        if (this.#admissionQueue[0] === ticket) { return; }
        return ticket.promise;
      }
      releaseAdmissionTicket(ticket) {
        const idx = this.#admissionQueue.indexOf(ticket);
        if (idx === -1) { return; }
        this.#admissionQueue.splice(idx, 1);
        if (idx === 0 && this.#admissionQueue.length > 0) {
          this.#admissionQueue[0].resolve();
        }
      }
      // Release every queued entry (the instance trapped): each then fails
      // in `enter()` instead of waiting forever.
      abandonAdmissionWaiters() {
        const tickets = this.#admissionQueue.splice(0);
        for (const ticket of tickets) { ticket.resolve(); }
      }
      
      abandonLockWaiters() {
        const waiters = this.#lockWaiters.splice(0);
        for (const waiter of waiters) { waiter.resolve(); }
      }
      
      cancelExclusiveLockWaiter(taskID) {
        const idx = this.#lockWaiters.findIndex(waiter => waiter.taskID === taskID);
        if (idx === -1) { return false; }
        const [waiter] = this.#lockWaiters.splice(idx, 1);
        // Release the awaiting `enter()` continuation without granting
        // ownership. It observes the task's resolved cancellation state
        // before attempting to execute guest code.
        waiter.resolve();
        return true;
      }
      
      exclusiveRelease(taskID) {
        _debugLog('[ComponentAsyncState#exclusiveRelease()] args', {
          holder: this.#lockHolderTaskID,
          releaser: taskID,
          componentIdx: this.#componentIdx,
        });
        if (this.#lockHolderTaskID !== taskID) {
          // Ownerless releases were the historical behavior; a foreign
          // release now leaves the hold intact
          _debugLog('[ComponentAsyncState#exclusiveRelease()] ignoring foreign release', {
            holder: this.#lockHolderTaskID,
            releaser: taskID,
            componentIdx: this.#componentIdx,
          });
          return false;
        }
        
        // Make the release observable before handing the lock to the next
        // asynchronous guest slice.
        //
        // Release handlers may expose a lifted value whose consumer immediately
        // performs a synchronous call on the same component; that call must run
        // while the instance is genuinely unlocked, not via enterSync's
        // lock-free fallback code.
        this.#lockHolderTaskID = null;
        
        this.#onExclusiveReleaseHandlers = this.#onExclusiveReleaseHandlers.filter(v => !!v);
        for (const [idx, f] of this.#onExclusiveReleaseHandlers.entries()) {
          try {
            this.#onExclusiveReleaseHandlers[idx] = null;
            f();
          } catch (err) {
            _debugLog("error while executing handler for next exclusive release", err);
            throw err;
          }
        }
        this.#scheduleLockHandoff();
        return true;
      }
      
      #scheduleLockHandoff() {
        if (this.#lockHandoffScheduled || this.#lockWaiters.length === 0) { return; }
        this.#lockHandoffScheduled = true;
        queueMicrotask(() => {
          this.#lockHandoffScheduled = false;
          // A synchronous call triggered by a release handler gets the
          // first opportunity to use the unlocked component. Its own
          // release schedules the next handoff; re-queueing one here
          // would spin the microtask queue for as long as the holder
          // stays blocked (e.g. in a synchronous wait), starving every
          // timer, the deadlock detector included.
          if (this.#lockHolderTaskID !== null) { return; }
          const next = this.#lockWaiters.shift();
          if (!next) { return; }
          this.#lockHolderTaskID = next.taskID;
          next.resolve();
        });
      }
      
      onNextExclusiveRelease(fn) {
        _debugLog('[ComponentAsyncState#()onNextExclusiveRelease] registering');
        this.#onExclusiveReleaseHandlers.push(fn);
      }
      
      async waitForExclusiveRelease() {
        while (this.isExclusivelyLocked()) {
          await new Promise(resolve => this.onNextExclusiveRelease(resolve));
        }
      }
      
      #getSuspendedTaskMeta(taskID) {
        return this.#suspendedTasksByTaskID.get(taskID);
      }
      
      #removeSuspendedTaskMeta(taskID) {
        _debugLog('[ComponentAsyncState#removeSuspendedTaskMeta()] removing suspended task', {
          taskID,
          componentIdx: this.#componentIdx,
        });
        const idx = this.#suspendedTaskIDs.findIndex(t => t === taskID);
        const meta = this.#suspendedTasksByTaskID.get(taskID);
        this.#suspendedTaskIDs[idx] = null;
        this.#suspendedTasksByTaskID.delete(taskID);
        return meta;
      }
      
      #addSuspendedTaskMeta(meta) {
        if (!meta) { throw new Error('missing task meta'); }
        const taskID = meta.taskID;
        this.#suspendedTasksByTaskID.set(taskID, meta);
        this.#suspendedTaskIDs.push(taskID);
        if (this.#suspendedTasksByTaskID.size < this.#suspendedTaskIDs.length - 10) {
          this.#suspendedTaskIDs = this.#suspendedTaskIDs.filter(t => t !== null);
        }
      }
      
      // TODO(threads): readyFn is normally on the thread
      suspendTask(args) {
        const { task, readyFn, cancellable, onResume } = args;
        const taskID = task.id();
        const componentIdx = task.componentIdx();
        // (a blocked task ended its first slice)
        task.endFirstSlice();
        _debugLog('[ComponentAsyncState#suspendTask()]', {
          taskID,
          componentIdx: this.#componentIdx,
          taskEntryFnName: task.entryFnName(),
          subtask: task.getParentSubtask(),
        });
        
        if (componentIdx !== this.#componentIdx) {
          throw new Error('assert: task component idx should match async state');
        }
        
        if (this.#getSuspendedTaskMeta(taskID)) {
          throw new Error(`task [${taskID}] already suspended`);
        }
        
        let promise;
        let resume;
        if (onResume) {
          resume = () => onResume(!task.isCancelled());
        } else {
          const resolvers = promiseWithResolvers();
          promise = resolvers.promise;
          resume = () => resolvers.resolve(!task.isCancelled());
        }
        this.#addSuspendedTaskMeta({
          task,
          taskID,
          cancellable,
          readyFn,
          resume: () => {
            _debugLog('[ComponentAsyncState] resuming suspended task', {
              taskID,
              componentIdx: this.#componentIdx,
            });
            // TODO(threads): it's thread cancellation we should be checking for below, not task
            resume();
          },
        });
        
        // A caller synchronously driving one task quantum (for
        // example, subtask.cancel) waits for the resumed task to
        // either resolve or suspend again.
        task.notifyProgress();
        
        this.runTickLoop();
        _checkForDeadlock();
        
        return promise;
      }
      
      resumeTaskByID(taskID) {
        const meta = this.#removeSuspendedTaskMeta(taskID);
        if (!meta) { return false; }
        if (meta.taskID !== taskID) { throw new Error('task ID does not match'); }
        meta.resume();
        return true;
      }
      
      suspendedTaskReady(taskID) {
        const meta = this.#getSuspendedTaskMeta(taskID);
        if (!meta) { return false; }
        if (!meta.readyFn) {
          throw new Error(`suspended task [${taskID}] is missing a readiness function`);
        }
        if (meta.task.isRejected()) { return true; }
        if (!meta.readyFn()) { return false; }
        return !meta.task.needsExclusiveLock()
        || !this.isExclusivelyLocked()
        || this.exclusivelyLockedBy(taskID);
      }
      
      suspendedTaskCancellable(taskID) {
        return !!this.#getSuspendedTaskMeta(taskID)?.cancellable;
      }
      
      isTaskSuspended(taskID) {
        return this.#suspendedTasksByTaskID.has(taskID);
      }
      
      suspendedTaskMetas() {
        return this.#suspendedTasksByTaskID.values();
      }
      
      addPendingTaskStart() { this.#pendingTaskStarts++; }
      removePendingTaskStart() { this.#pendingTaskStarts--; }
      
      hasPendingSchedulerWork() {
        if (this.#pendingTaskStarts > 0) { return true; }
        if (this.#lockHandoffScheduled) { return true; }
        for (const meta of this.#suspendedTasksByTaskID.values()) {
          if (meta.task.isRejected() || meta.readyFn()) { return true; }
        }
        return false;
      }
      
      async runTickLoop() {
        if (this.#tickLoop !== null) { return; }
        this.#tickLoop = 1;
        setTimeout(async () => {
          let result = this.tick();
          while (result !== ComponentAsyncState.TickResult.DONE) {
            if (result === ComponentAsyncState.TickResult.IDLE) {
              _checkForDeadlock();
            }
            // After resuming a task, re-tick as soon as the resumed
            // slice's microtask continuations have drained (timeout 0)
            // so queued sibling resumptions aren't charged the idle
            // polling interval; otherwise poll at the idle cadence.
            const delay = result === ComponentAsyncState.TickResult.RESUMED ? 0 : 10;
            await new Promise((resolve) => setTimeout(resolve, delay));
            result = this.tick();
          }
          this.#tickLoop = null;
        }, 10);
      }
      
      tick() {
        // _debugLog('[ComponentAsyncState#tick()]', { suspendedTaskIDs: this.#suspendedTaskIDs });
        
        const resumableTasks = this.#suspendedTaskIDs.filter(t => t !== null);
        for (const taskID of resumableTasks) {
          const meta = this.#suspendedTasksByTaskID.get(taskID);
          if (!meta || !meta.readyFn) {
            throw new Error(`missing/invalid task despite ID [${taskID}] being present`);
          }
          
          // If the task failed via any means, allow the task to resume because
          // it's been cancelled -- the callback should immediately exit as well
          if (meta.task.isRejected()) {
            _debugLog('[ComponentAsyncState#tick()] detected task rejection, leaving early', { meta });
            this.resumeTaskByID(taskID);
            return ComponentAsyncState.TickResult.RESUMED;
          }
          
          const isReady = this.suspendedTaskReady(taskID);
          if (!isReady) { continue; }
          
          _debugLog('[ComponentAsyncState#tick()] resuming task via tick', {
            taskID,
            componentIdx: this.#componentIdx,
          });
          this.resumeTaskByID(taskID);
          
          // NOTE: during single-flight resumption, we should resume at most one task per
          // tick so that the resumed slice (a microtask continuation)
          // runs -- and its current-task register window opens and
          // closes -- before any sibling task of this component is
          // resumed.
          //
          // Resuming multiple suspended tasks in one synchronous
          // cascade interleaves their register save/restore windows
          // ([restoreA, restoreB, resumeA, resumeB]), re-entering wasm
          // with the register naming the wrong task, and the
          // 'known residual' of the JSPI current-task register
          // fix); with concurrent task lifetimes per component this
          // corrupts guest context-local storage.
          return ComponentAsyncState.TickResult.RESUMED;
        }
        
        const idle = this.#suspendedTaskIDs.filter(t => t !== null).length > 0;
        return idle
        ? ComponentAsyncState.TickResult.IDLE
        : ComponentAsyncState.TickResult.DONE;
      }
      
      createWaitable(args) {
        return new Waitable({ target: args?.target, });
      }
    }
    
    function getOrCreateAsyncState(componentIdx, init) {
      if (!ASYNC_STATE.has(componentIdx)) {
        const newState = new ComponentAsyncState({ componentIdx });
        ASYNC_STATE.set(componentIdx, newState);
      }
      return ASYNC_STATE.get(componentIdx);
    }
    
    function taskCancel(componentIdx) {
      _debugLog('[taskCancel()] args', { componentIdx });
      
      const state = getOrCreateAsyncState(componentIdx);
      if (!state.mayLeave) { throw new Error('component instance is not marked as may leave, cannot be cancelled'); }
      
      const { taskID } = _getGlobalCurrentTaskMeta(componentIdx);
      
      const taskMeta = getCurrentTask(componentIdx, taskID);
      if (!taskMeta) { throw new Error('invalid/missing async task meta'); }
      
      const task = taskMeta.task;
      if (!task) { throw new Error('invalid/missing async task'); }
      
      if (task.sync && !task.alwaysTaskReturn) {
        throw new Error('cannot cancel sync tasks without always task return set');
      }
      
      task.cancel();
    }
    const ASYNC_CURRENT_TASK_IDS = [];
    
    function clearCurrentTask(componentIdx, taskID) {
      _debugLog('[clearCurrentTask()] args', { componentIdx, taskID });
      
      if (componentIdx === undefined || componentIdx === null) {
        throw new Error('missing/invalid component instance index while ending current task');
      }
      
      const tasks = ASYNC_TASKS_BY_COMPONENT_IDX.get(componentIdx);
      if (!tasks || !Array.isArray(tasks)) {
        throw new Error('missing/invalid tasks for component instance while ending task');
      }
      if (tasks.length == 0) {
        throw new Error(`no current tasks for component instance [${componentIdx}] while ending task`);
      }
      
      const taskIdx = taskID === undefined
      ? tasks.length - 1
      : tasks.findIndex(meta => meta.id === taskID);
      if (taskIdx === -1) { return; }
      
      const taskMeta = tasks.splice(taskIdx, 1)[0];
      const globalTaskIdx = ASYNC_CURRENT_TASK_IDS.lastIndexOf(taskMeta.id);
      if (globalTaskIdx !== -1) {
        ASYNC_CURRENT_TASK_IDS.splice(globalTaskIdx, 1);
        ASYNC_CURRENT_COMPONENT_IDXS.splice(globalTaskIdx, 1);
      }
      return taskMeta.task;
    }
    const symbolDispose = Symbol.dispose || Symbol.for('dispose');
    
    // Dispose of a host-provided value that a guest discarded, using `disposeFn`
    // if provided, otherwise the value's `Symbol.asyncDispose` or `Symbol.dispose`.
    //
    // Disposal runs in a microtask, so host code never runs inside a canonical
    // built-in (where it could re-enter the component), and errors are reported
    // rather than surfaced to the guest.
    function _disposeHostValue(value, disposeFn) {
      if (!disposeFn) {
        if (value === null || (typeof value !== 'object' && typeof value !== 'function')) { return; }
        if (typeof Symbol.asyncDispose === 'symbol' && typeof value[Symbol.asyncDispose] === 'function') {
          disposeFn = value[Symbol.asyncDispose];
        } else if (typeof value[symbolDispose] === 'function') {
          disposeFn = value[symbolDispose];
        } else {
          return;
        }
      }
      const reportErr = (err) => console.error('[jco] error while disposing discarded host value', err);
      queueMicrotask(() => {
        try {
          const res = disposeFn.call(value);
          if (res && typeof res.then === 'function') { res.then(undefined, reportErr); }
        } catch (err) {
          reportErr(err);
        }
      });
    }
    
    const GLOBAL_COMPONENT_MEMORY_MAP = new Map();
    
    function lookupMemoriesForComponent(args) {
      const { componentIdx } = args ?? {};
      if (args.componentIdx === undefined) { throw new TypeError("missing component idx"); }
      
      const metas = GLOBAL_COMPONENT_MEMORY_MAP.get(componentIdx);
      if (!metas) { return []; }
      
      if (args.memoryIdx === undefined) {
        return Object.values(metas);
      }
      
      const meta = metas[args.memoryIdx];
      return meta?.memory;
    }
    
    class AsyncSubtask {
      static _ID = 0n;
      
      static State = {
        STARTING: 0,
        STARTED: 1,
        RETURNED: 2,
        CANCELLED_BEFORE_STARTED: 3,
        CANCELLED_BEFORE_RETURNED: 4,
      };
      
      #id;
      #state = AsyncSubtask.State.STARTING;
      #componentIdx;
      
      #parentTask;
      #childTask = null;
      
      #dropped = false;
      #cancelRequested = false;
      
      #memoryIdx = null;
      #lenders = null;
      
      #waitable = null;
      
      #callbackFn = null;
      #callbackFnName = null;
      
      #postReturnFn = null;
      #onProgressFn = null;
      #pendingEventFn = null;
      
      #callMetadata = {};
      
      #resolved = false;
      
      #onResolveHandlers = [];
      #onStartHandlers = [];
      
      #result = null;
      #resultSet = false;
      
      // Pending value returned by a host implementation of this (async import)
      // subtask, held so it can be disposed if the guest discards the call
      #hostPendingResult = null;
      
      fnName;
      target;
      isAsync;
      isManualAsync;
      // One execution slice awaited by the conditional cancel trampoline.
      cancelProgress = null;
      
      constructor(args) {
        if (typeof args.componentIdx !== 'number') {
          throw new Error('invalid componentIdx for subtask creation');
        }
        this.#componentIdx = args.componentIdx;
        
        this.#id = ++AsyncSubtask._ID;
        this.fnName = args.fnName;
        
        if (!args.parentTask) { throw new Error('missing parent task during subtask creation'); }
        this.#parentTask = args.parentTask;
        
        if (args.childTask) { this.#childTask = args.childTask; }
        
        if (args.memoryIdx) { this.#memoryIdx = args.memoryIdx; }
        
        if (!args.waitable) { throw new Error("missing/invalid waitable"); }
        this.#waitable = args.waitable;
        
        if (args.callMetadata) { this.#callMetadata = args.callMetadata; }
        
        this.#lenders = [];
        this.target = args.target;
        this.isAsync = args.isAsync;
        this.isManualAsync = args.isManualAsync;
      }
      
      id() { return this.#id; }
      parentTaskID() { return this.#parentTask?.id(); }
      childTaskID() { return this.#childTask?.id(); }
      state() { return this.#state; }
      
      waitable() { return this.#waitable; }
      waitableRep() { return this.#waitable.idx(); }
      // The handle index is allocated only when the guest gets to see the
      // subtask (an async lower that did not complete at once), and after the
      // lifted arguments have freed theirs (Canonical ABI `canon_lower`).
      ensureHandle() {
        const existing = this.#waitable.idx();
        if (existing !== null && existing !== undefined) { return existing; }
        const idx = this.#getComponentState().handles.insert(this);
        this.#waitable.setIdx(idx);
        this.#waitable.setTarget(`waitable for subtask (waitable id [${idx}], subtask internal ID [${this.id()}])`);
        return idx;
      }
      
      join() { return this.#waitable.join(...arguments); }
      getPendingEvent() { return this.#waitable.getPendingEvent(...arguments); }
      hasPendingEvent() { return this.#waitable.hasPendingEvent(...arguments); }
      setPendingEvent() { return this.#waitable.setPendingEvent(...arguments); }
      
      setTarget(tgt) { this.target = tgt; }
      
      getResult() {
        if (!this.#resultSet) { throw new Error("subtask result has not been set") }
        return this.#result;
      }
      setResult(v) {
        if (this.#resultSet) { throw new Error("subtask result has already been set"); }
        this.#result = v;
        this.#resultSet = true;
      }
      
      componentIdx() { return this.#componentIdx; }
      
      setChildTask(t) {
        if (!t) { throw new Error('cannot set missing/invalid child task on subtask'); }
        if (this.#childTask) { throw new Error('child task is already set on subtask'); }
        if (this.#parentTask === t) { throw new Error("parent cannot be child"); }
        this.#childTask = t;
      }
      getChildTask(t) { return this.#childTask; }
      
      getParentTask() { return this.#parentTask; }
      
      setCallbackFn(f, name) {
        if (!f) { return; }
        if (this.#callbackFn) { throw new Error('callback fn can only be set once'); }
        this.#callbackFn = f;
        this.#callbackFnName = name;
      }
      
      getCallbackFnName() {
        if (!this.#callbackFn) { return undefined; }
        return this.#callbackFn.name;
      }
      
      setPostReturnFn(f) {
        if (!f) { return; }
        if (this.#postReturnFn) { throw new Error('postReturn fn can only be set once'); }
        this.#postReturnFn = f;
      }
      
      setOnProgressFn(f) {
        if (this.#onProgressFn) { throw new Error('on progress fn can only be set once'); }
        this.#onProgressFn = f;
      }
      
      isNotStarted() {
        return this.#state == AsyncSubtask.State.STARTING;
      }
      
      cancellationRequested() { return this.#cancelRequested; }
      
      // Request cooperative cancellation of this subtask, on behalf of the
      // supertask (i.e. `canon subtask.cancel`).
      //
      // If the callee is another guest task, the request is delivered to it and
      // the callee confirms via `task.cancel` (or still resolves via `task.return`).
      //
      // If the callee is a host function, the pending call is treated as
      // immediately cancelled -- consistent with hosts being expected to resolve
      // cancellation promptly -- and any later host resolution is discarded
      // (see `AsyncTask#onResolve`). The host is notified of the discard by
      // disposing the pending value it returned (see `setHostPendingResult`).
      requestCancellation() {
        _debugLog('[AsyncSubtask#requestCancellation()] args', {
          componentIdx: this.#componentIdx,
          subtaskID: this.#id,
          state: this.#state,
          childTaskID: this.childTaskID(),
          fnName: this.fnName,
        });
        if (this.#cancelRequested) {
          throw new Error('cancellation has already been requested for this subtask');
        }
        this.#cancelRequested = true;
        
        if (this.#resolved) { return; }
        
        if (this.#childTask) {
          this.#childTask.requestCancellation();
          return;
        }
        
        this.onResolve(null);
        this.#disposeHostPendingResult();
      }
      
      // Record the value returned by the host implementation of this subtask.
      //
      // Host imports may return a thenable that implements `Symbol.asyncDispose`
      // or `Symbol.dispose`. If the guest cancels the call before its result is
      // delivered, the result is discarded and the thenable is disposed so the
      // host can stop pending work and release anything it produced.
      setHostPendingResult(v) {
        if (v === null || (typeof v !== 'object' && typeof v !== 'function') || typeof v.then !== 'function') {
          return;
        }
        this.#hostPendingResult = v;
        if (this.#resolved && this.#state !== AsyncSubtask.State.RETURNED) {
          this.#disposeHostPendingResult();
        }
      }
      
      #disposeHostPendingResult() {
        const pending = this.#hostPendingResult;
        if (!pending) { return; }
        this.#hostPendingResult = null;
        _disposeHostValue(pending);
      }
      
      registerOnStartHandler(f) {
        this.#onStartHandlers.push(f);
      }
      
      onStart(args) {
        _debugLog('[AsyncSubtask#onStart()] args', {
          componentIdx: this.#componentIdx,
          subtaskID: this.#id,
          parentTaskID: this.parentTaskID(),
          fnName: this.fnName,
          args,
        });
        
        if (this.#onProgressFn) { this.#onProgressFn(); }
        
        // Starting a nested operation is a task execution boundary.
        // In particular, a cancellation handler may synchronously
        // enter an import which then suspends in the host.  Wake a
        // supertask that is driving one cancellation slice so an
        // async `subtask.cancel` can report BLOCKED without waiting
        // for that nested operation to finish.
        this.#parentTask.notifyProgress();
        
        this.#state = AsyncSubtask.State.STARTED;
        
        let result;
        
        // If we have been provided a helper start function as a result of
        // component fusion performed by wasmtime tooling, then we can call that helper and lifts/lowers will
        // be performed for us.
        //
        // See also documentation on `HostIntrinsic::PrepareCall`
        //
        if (this.#callMetadata.startFn) {
          result = this.#callMetadata.startFn.apply(null, args?.startFnParams ?? []);
        }
        
        return result;
      }
      
      
      registerOnResolveHandler(f) {
        this.#onResolveHandlers.push(f);
      }
      
      reject(subtaskErr) {
        if (this.#resolved) { return; }
        
        if (this.#onProgressFn) { this.#onProgressFn(); }
        
        if (this.#state === AsyncSubtask.State.STARTING) {
          this.#state = AsyncSubtask.State.CANCELLED_BEFORE_STARTED;
        } else if (this.#state === AsyncSubtask.State.STARTED) {
          this.#state = AsyncSubtask.State.CANCELLED_BEFORE_RETURNED;
        } else {
          throw new Error('cannot reject a completed subtask');
        }
        
        this.#resolved = true;
        this.#hostPendingResult = null;
        this.#parentTask.removeSubtask(this);
        this.#parentTask.reject(subtaskErr);
      }
      
      onResolve(subtaskValue) {
        _debugLog('[AsyncSubtask#onResolve()] args', {
          componentIdx: this.#componentIdx,
          subtaskID: this.#id,
          isAsync: this.isAsync,
          childTaskID: this.childTaskID(),
          parentTaskID: this.parentTaskID(),
          parentTaskFnName: this.#parentTask?.entryFnName(),
          fnName: this.fnName,
        });
        
        if (this.#resolved) {
          throw new Error('subtask has already been resolved');
        }
        
        if (this.#onProgressFn) { this.#onProgressFn(); }
        
        if (subtaskValue === null && this.#cancelRequested) {
          if (this.#state === AsyncSubtask.State.STARTING) {
            this.#state = AsyncSubtask.State.CANCELLED_BEFORE_STARTED;
          } else {
            if (this.#state !== AsyncSubtask.State.STARTED) {
              throw new Error('resolved subtask must have been started before cancellation');
            }
            this.#state = AsyncSubtask.State.CANCELLED_BEFORE_RETURNED;
          }
        } else {
          if (this.#state !== AsyncSubtask.State.STARTED) {
            throw new Error('resolved subtask must have been started before completion');
          }
          this.#state = AsyncSubtask.State.RETURNED;
          // The host result is delivered to the guest, so it is no longer ours to dispose
          this.#hostPendingResult = null;
        }
        
        this.setResult(subtaskValue);
        
        for (const f of this.#onResolveHandlers) {
          try {
            f(subtaskValue);
          } catch (err) {
            console.error("error during subtask resolve handler", err);
            throw err;
          }
        }
        
        const callMetadata = this.getCallMetadata();
        
        // TODO(fix): we should be able to easily have the caller's meomry
        // to lower into here, but it's not present in PrepareCall
        const memory = callMetadata.memory ?? this.#parentTask?.getReturnMemory() ?? lookupMemoriesForComponent({ componentIdx: this.#parentTask?.componentIdx() })[0];
        // NOTE: cancelled resolutions carry no value, so nothing is lowered
        const returned = this.#state === AsyncSubtask.State.RETURNED;
        if (returned && callMetadata && !callMetadata.returnFn && (this.isAsync || callMetadata.funcTypeIsAsync) && callMetadata.resultPtr && memory) {
          const { resultPtr, realloc } = callMetadata;
          const lowers = callMetadata.lowers; // may have been updated in task.return of the child
          if (lowers && lowers.length > 0) {
            lowers[0]({
              componentIdx: this.#componentIdx,
              memory,
              realloc,
              vals: [subtaskValue],
              storagePtr: resultPtr,
              stringEncoding: callMetadata.stringEncoding,
            });
          }
        }
        
        this.#resolved = true;
        this.#parentTask.removeSubtask(this);
        
        if (!this.isAsync) {
          this.deliverResolve();
          const rep = this.waitableRep();
          if (rep) {
            try {
              const removed = this.#getComponentState().handles.remove(rep);
              if (removed !== this) {
                throw new Error("unexpectedly received non-self Subtask from handle removal");
              }
              this.drop();
            } catch (err) {
              _debugLog('[AsyncSubtask#onResolve()] failed to remove subtask after sync subtask completion', err);
            }
          }
        }
      }
      
      getStateNumber() { return this.#state; }
      isReturned() { return this.#state === AsyncSubtask.State.RETURNED; }
      
      getCallMetadata() { return this.#callMetadata; }
      
      isResolved() {
        if (this.#state === AsyncSubtask.State.STARTING
        || this.#state === AsyncSubtask.State.STARTED) {
          return false;
        }
        if (this.#state === AsyncSubtask.State.RETURNED
        || this.#state === AsyncSubtask.State.CANCELLED_BEFORE_STARTED
        || this.#state === AsyncSubtask.State.CANCELLED_BEFORE_RETURNED) {
          return true;
        }
        throw new Error('unrecognized internal Subtask state [' + this.#state + ']');
      }
      
      addLender(handle) {
        _debugLog('[AsyncSubtask#addLender()] args', { handle });
        if (!Number.isNumber(handle)) { throw new Error('missing/invalid lender handle [' + handle + ']'); }
        
        if (this.#lenders.length === 0 || this.isResolved()) {
          throw new Error('subtask has no lendors or has already been resolved');
        }
        
        handle.lends++;
        this.#lenders.push(handle);
      }
      
      deliverResolve() {
        _debugLog('[AsyncSubtask#deliverResolve()] args', {
          lenders: this.#lenders,
          parentTaskID: this.parentTaskID(),
          subtaskID: this.#id,
          childTaskID: this.childTaskID(),
          resolved: this.isResolved(),
          resolveDelivered: this.resolveDelivered(),
        });
        
        const cannotDeliverResolve = this.resolveDelivered() || !this.isResolved();
        if (cannotDeliverResolve) {
          throw new Error('subtask cannot deliver resolution twice, and the subtask must be resolved');
        }
        
        for (const lender of this.#lenders) {
          lender.lends--;
        }
        
        this.#lenders = null;
      }
      
      resolveDelivered() {
        _debugLog('[AsyncSubtask#resolveDelivered()] args', { });
        if (this.#lenders === null && !this.isResolved()) {
          throw new Error('invalid subtask state, lenders missing and subtask has not been resolved');
        }
        return this.#lenders === null;
      }
      
      drop() {
        _debugLog('[AsyncSubtask#drop()] args', {
          componentIdx: this.#componentIdx,
          parentTaskID: this.#parentTask?.id(),
          parentTaskFnName: this.#parentTask?.entryFnName(),
          childTaskID: this.#childTask?.id(),
          childTaskFnName: this.#childTask?.entryFnName(),
          subtaskFnName: this.fnName,
        });
        if (!this.#waitable) { throw new Error('missing/invalid inner waitable'); }
        if (!this.resolveDelivered()) {
          throw new Error('cannot drop a subtask which has not yet resolved');
        }
        if (this.#waitable) { this.#waitable.drop() }
        this.#dropped = true;
      }
      
      #getComponentState() {
        const state = getOrCreateAsyncState(this.#componentIdx);
        if (!state) {
          throw new Error('invalid/missing async state for component [' + componentIdx + ']');
        }
        return state;
      }
      
      getWaitableHandleIdx() {
        _debugLog('[AsyncSubtask#getWaitableHandleIdx()] args', { });
        if (!this.#waitable) { throw new Error('missing/invalid waitable'); }
        return this.waitableRep();
      }
    }
    
    class FutureValue {
      #start;
      #settled;
      #hideThen = 0;
      #thenFn;
      
      constructor(start) {
        if (typeof start !== 'function') {
          throw new TypeError('future start operation must be a function');
        }
        this.#start = start;
        this.#thenFn = this.#then.bind(this);
      }
      
      get then() {
        return this.#hideThen === 0 ? this.#thenFn : undefined;
      }
      
      #read() {
        if (!this.#settled) {
          // The start operation resolves to a non-thenable box so a
          // future-valued payload cannot be assimilated by this Promise.
          this.#settled = Promise.resolve().then(this.#start);
        }
        return this.#settled;
      }
      
      resolveAsValue(resolve) {
        this.#hideThen++;
        try {
          resolve(this);
        } finally {
          this.#hideThen--;
        }
      }
      
      #deliver(resolve, value) {
        if (value instanceof FutureValue) {
          // Promise resolution reads `then` synchronously. Hide it only
          // for that lookup so resolving this layer yields the inner
          // FutureValue instead of recursively awaiting it.
          value.resolveAsValue(resolve);
          return;
        }
        resolve(value);
      }
      
      #then(resolve, reject) {
        return this.#read().then(
        box => this.#deliver(resolve, box.value),
        reject,
        );
      }
    }
    const ASYNC_DETERMINISM = 'random';
    const _coinFlip = () => { return Math.random() > 0.5; };
    
    const ASYNC_EVENT_CODE = {
      NONE: 0,
      SUBTASK: 1,
      STREAM_READ: 2,
      STREAM_WRITE: 3,
      FUTURE_READ: 4,
      FUTURE_WRITE: 5,
      TASK_CANCELLED: 6,
    };
    
    async function _withGlobalCurrentTaskMetaAsync(args) {
      _debugLog('[_withGlobalCurrentTaskMetaAsync()] args', args);
      if (!args) { throw new TypeError('args missing'); }
      if (args.taskID === undefined) { throw new TypeError('missing task ID'); }
      if (args.componentIdx === undefined) { throw new TypeError('missing component idx'); }
      if (!args.fn) { throw new TypeError('missing fn'); }
      
      const { taskID, componentIdx, fn } = args;
      
      try {
        CURRENT_TASK_META.current =
        CURRENT_TASK_META[componentIdx] = { taskID, componentIdx };
        return await fn();
      } catch (err) {
        _debugLog("error while executing async callee/callback", {
          ...args,
          err,
        });
        throw err;
      } finally {
        CURRENT_TASK_META[componentIdx] = null;
        if (CURRENT_TASK_META.current?.taskID === taskID) {
          CURRENT_TASK_META.current = null;
        }
      }
    }
    
    class AsyncTask {
      static _ID = 0n;
      
      static State = {
        INITIAL: 'initial',
        CANCELLED: 'cancelled',
        CANCEL_PENDING: 'cancel-pending',
        CANCEL_DELIVERED: 'cancel-delivered',
        RESOLVED: 'resolved',
      }
      
      static BlockResult = {
        CANCELLED: 'block.cancelled',
        NOT_CANCELLED: 'block.not-cancelled',
      }
      
      #id;
      #componentIdx;
      #state;
      #isAsync;
      #isManualAsync;
      #callingWasmExport = true;
      #lockFreeEntry = false;
      #preserveFutureResult;
      #entryFnName = null;
      
      #onResolveHandlers = [];
      #progressWaiters = [];
      #completionPromise = null;
      #completionValue;
      #completionReady = false;
      #settleCompletionPromise;
      #rejected = false;
      
      #exitPromise = null;
      #onExitHandlers = [];
      
      #memoryIdx = null;
      #memory = null;
      
      #callbackFn = null;
      #callbackFnName = null;
      
      #postReturnFn = null;
      
      #getCalleeParamsFn = null;
      #calleeIsAsync = null;
      #admissionTicket = null;
      #funcTypeIsAsync = false;
      #returnResultTypeIdx = null;
      
      #stringEncoding = null;
      
      #parentSubtask = null;
      
      #errHandling;
      
      #backpressurePromise;
      #backpressureWaiters = 0n;
      
      #returnLowerFns = null;
      
      #resourceScopeId;
      #resourceBorrowCount = 0;
      #resourceLenders = [];
      #resourceScopeExited = false;
      
      #subtasks = [];
      
      #entered = false;
      #exited = false;
      #errored = null;
      
      cancelled = false;
      cancelRequested = false;
      alwaysTaskReturn = false;
      
      returnCalls =  0;
      storage = [0, 0];
      tmpRetI64HighBits = 0|0;
      
      constructor(opts) {
        this.#id = ++AsyncTask._ID;
        this.#resourceScopeId = ++RESOURCE_SCOPE_ID;
        RESOURCE_SCOPE_TASKS.set(this.#resourceScopeId, this);
        
        if (opts?.componentIdx === undefined) {
          throw new TypeError('missing component id during task creation');
        }
        this.#componentIdx = opts.componentIdx;
        
        this.#state = AsyncTask.State.INITIAL;
        this.#isAsync = opts?.isAsync ?? false;
        this.#isManualAsync = opts?.isManualAsync ?? false;
        this.#preserveFutureResult = opts?.preserveFutureResult ?? false;
        this.#entryFnName = opts.entryFnName;
        // Tasks that execute guest slices (export calls, fused
        // callees) default to true; import-handler tasks pass false
        // explicitly (they run host code nested inside the caller's
        // already-locked slice).
        this.#callingWasmExport = opts?.callingWasmExport !== false;
        
        const {
          promise: completionPromise,
          resolve: resolveCompletionPromise,
          reject: rejectCompletionPromise,
        } = promiseWithResolvers();
        this.#completionPromise = completionPromise;
        // A nested rejection can reach the root task while its Wasm
        // entrypoint is still suspended, before the export wrapper awaits
        // this promise. Mark it handled immediately while preserving the
        // original rejected promise for the eventual caller.
        completionPromise.catch(() => {});
        
        let completionSettled = false;
        const settleCompletionPromise = () => {
          if (completionSettled || !this.#completionReady) { return; }
          completionSettled = true;
          if (this.#errored !== null) {
            rejectCompletionPromise(this.#errored);
          } else if (this.#rejected) {
            rejectCompletionPromise(this.#completionValue);
          } else if (
          this.#preserveFutureResult
          && this.#completionValue instanceof FutureValue
          ) {
            this.#completionValue.resolveAsValue(resolveCompletionPromise);
          } else {
            resolveCompletionPromise(this.#completionValue);
          }
        };
        
        this.#settleCompletionPromise = settleCompletionPromise;
        this.#onResolveHandlers.push((results) => {
          if (this.#parentSubtask !== null) { return; }
          if (!this.#isAsync && !this.#isManualAsync) { return; }
          this.#completionValue = results;
          this.#completionReady = true;
          // Publish after the current guest slice returns, so a trap
          // in that slice can still reject the call. Do not wait for
          // task exit: detached work may require further host calls
          // or consumption of a returned resource's stream.
        });
        
        const {
          promise: exitPromise,
          resolve: resolveExitPromise,
          reject: rejectExitPromise,
        } = promiseWithResolvers();
        this.#exitPromise = exitPromise;
        
        this.#onExitHandlers.push(() => {
          if (this.#parentSubtask === null && (this.#isAsync || this.#isManualAsync)) {
            settleCompletionPromise();
          }
          resolveExitPromise();
        });
        
        if (opts.callbackFn) { this.#callbackFn = opts.callbackFn; }
        if (opts.callbackFnName) { this.#callbackFnName = opts.callbackFnName; }
        
        if (opts.getCalleeParamsFn) { this.#getCalleeParamsFn = opts.getCalleeParamsFn; }
        if (opts.stringEncoding) { this.#stringEncoding = opts.stringEncoding; }
        
        if (opts.parentSubtask) { this.#parentSubtask = opts.parentSubtask; }
        
        
        if (opts.errHandling) { this.#errHandling = opts.errHandling; }
      }
      
      taskState() { return this.#state; }
      id() { return this.#id; }
      componentIdx() { return this.#componentIdx; }
      entryFnName() { return this.#entryFnName; }
      
      resourceScopeId() { return this.#resourceScopeId; }
      
      addBorrowedHandle() {
        if (this.#resourceScopeExited) {
          throw new Error('cannot add a borrow to an exited resource scope');
        }
        this.#resourceBorrowCount++;
      }
      
      removeBorrowedHandle() {
        if (this.#resourceBorrowCount === 0) {
          throw new Error('resource borrow count underflow');
        }
        this.#resourceBorrowCount--;
      }
      
      addResourceLender(table, handle) {
        if (this.#resourceScopeExited) {
          throw new Error('cannot add a lender to an exited resource scope');
        }
        this.#resourceLenders.push({ table, handle });
      }
      
      validateResourceBorrowScope() {
        if (this.#resourceScopeExited) { return; }
        if (this.#resourceBorrowCount !== 0) {
          throw new WebAssemblyRuntimeError('borrow handles still remain at the end of the call');
        }
        for (const { table, handle } of this.#resourceLenders) {
          const idx = handle << 1;
          const lendCount = table[idx];
          if (!Number.isInteger(lendCount) || lendCount <= 0 || lendCount >= 2**30) {
            throw new Error('invalid resource lender state at scope exit');
          }
          table[idx] = lendCount - 1;
        }
        this.#resourceLenders = [];
        this.#resourceScopeExited = true;
        RESOURCE_SCOPE_TASKS.delete(this.#resourceScopeId);
      }
      
      completionPromise() { return this.#completionPromise; }
      settleCompletion() { this.#settleCompletionPromise(); }
      exitPromise() { return this.#exitPromise; }
      
      waitForProgress() {
        const { promise, resolve } = promiseWithResolvers();
        this.#progressWaiters.push(resolve);
        return promise;
      }
      
      notifyProgress() {
        const waiters = this.#progressWaiters;
        this.#progressWaiters = [];
        for (const resolve of waiters) { resolve(); }
      }
      
      isAsync() { return this.#isAsync; }
      isManualAsync() { return this.#isManualAsync; }
      isSync() { return !this.isAsync(); }
      
      getErrHandling() { return this.#errHandling; }
      
      hasCallback() { return this.#callbackFn !== null; }
      
      getReturnMemoryIdx() { return this.#memoryIdx; }
      setReturnMemoryIdx(idx) {
        if (idx === null) { return; }
        this.#memoryIdx = idx;
      }
      
      getReturnMemory() { return this.#memory; }
      setReturnMemory(m) {
        if (m === null) { return; }
        this.#memory = m;
      }
      
      setReturnLowerFns(fns) { this.#returnLowerFns = fns; }
      getReturnLowerFns() { return this.#returnLowerFns; }
      
      setCalleeIsAsync(value) {
        if (typeof value !== 'boolean') { throw new TypeError('callee async state must be a boolean'); }
        this.#calleeIsAsync = value;
      }
      
      setParentSubtask(subtask) {
        if (!subtask || !(subtask instanceof AsyncSubtask)) { return }
        if (this.#parentSubtask) { throw new Error('parent subtask can only be set once'); }
        this.#parentSubtask = subtask;
      }
      
      getParentSubtask() { return this.#parentSubtask; }
      
      // TODO(threads): this is very inefficient, we can pass along a root task,
      // and ideally do not need this once thread support is in place
      getRootTask() {
        let currentSubtask = this.getParentSubtask();
        let task = this;
        while (currentSubtask) {
          task = currentSubtask.getParentTask();
          currentSubtask = task.getParentSubtask();
        }
        return task;
      }
      
      setPostReturnFn(f) {
        if (!f) { return; }
        if (this.#postReturnFn) { throw new Error('postReturn fn can only be set once'); }
        this.#postReturnFn = f;
      }
      
      setCallbackFn(f, name) {
        if (!f) { return; }
        if (this.#callbackFn) { throw new Error('callback fn can only be set once'); }
        this.#callbackFn = f;
        this.#callbackFnName = name;
      }
      
      getCallbackFnName() {
        if (!this.#callbackFnName) { return undefined; }
        return this.#callbackFnName;
      }
      
      runCallbackFn(...args) {
        if (!this.#callbackFn) { throw new Error('no callback function has been set for task'); }
        if (this.#callbackFn._jcoMaySuspend === false) {
          return _withGlobalCurrentTaskMeta({
            taskID: this.#id,
            componentIdx: this.#componentIdx,
            fn: () => this.#callbackFn.apply(null, args),
          });
        }
        return _withGlobalCurrentTaskMetaAsync({
          taskID: this.#id,
          componentIdx: this.#componentIdx,
          fn: () => { return this.#callbackFn.apply(null, args); }
        });
      }
      
      getCalleeParams() {
        if (!this.#getCalleeParamsFn) { throw new Error('missing/invalid getCalleeParamsFn'); }
        return this.#getCalleeParamsFn();
      }
      
      // Legacy manually-async exports are sync-typed in the component
      // but use JSPI precisely so their guest stack may suspend.
      // Canonical ABI: only sync-typed callees may not block (`canon_lift`);
      // an async-lifted callee may, even when called through a sync lowering.
      mayBlock() { return this.isAsync() || this.isManualAsync() || this.isResolvedState() || this.#funcTypeIsAsync }
      // (an async-typed function may block however it was lifted)
      setFuncTypeIsAsync(v) { this.#funcTypeIsAsync = v; }
      // The interned result type of the task's function (checked by `task.return`)
      setReturnResultTypeIdx(v) { this.#returnResultTypeIdx = v; }
      returnResultTypeIdx() { return this.#returnResultTypeIdx; }
      
      mayEnter(task) {
        const cstate = getOrCreateAsyncState(this.#componentIdx);
        if (cstate.hasBackpressure()) {
          _debugLog('[AsyncTask#mayEnter()] disallowed due to backpressure', { taskID: this.#id });
          return false;
        }
        if (!cstate.callingSyncImport()) {
          _debugLog('[AsyncTask#mayEnter()] disallowed due to sync import call', { taskID: this.#id });
          return false;
        }
        const callingSyncExportWithSyncPending = cstate.callingSyncExport && !task.isAsync;
        if (!callingSyncExportWithSyncPending) {
          _debugLog('[AsyncTask#mayEnter()] disallowed due to sync export w/ sync pending', { taskID: this.#id });
          return false;
        }
        return true;
      }
      
      enterSync() {
        if (this.needsExclusiveLock()) {
          const cstate = getOrCreateAsyncState(this.#componentIdx);
          if (!cstate.isExclusivelyLocked()) {
            cstate.exclusiveLock(this.#id);
          } else {
            // A host-called sync export arriving while another
            // task's slice holds the lock: synchronous entry
            // cannot wait, and historically this entry silently
            // stole the hold. Run without the lock instead --
            // the holder's bookkeeping stays intact and its
            // release still pairs
            this.#lockFreeEntry = true;
            _debugLog('[AsyncTask#enterSync()] entering without exclusive lock', {
              taskID: this.#id,
              componentIdx: this.#componentIdx,
            });
          }
        }
        return true;
      }
      
      tryEnter() {
        if (this.#entered) {
          throw new Error(`task with ID [${this.#id}] should not be entered twice`);
        }
        
        if (this.deliverPendingCancel({ cancellable: true })) {
          this.cancel();
          return false;
        }
        
        const cstate = getOrCreateAsyncState(this.#componentIdx);
        if (this.isSync()) {
          this.#entered = true;
          return true;
        }
        if (cstate.hasBackpressure()) { return null; }
        // Entries already queued for this instance go first.
        if (cstate.hasPendingAdmissions()) { return null; }
        if (this.needsExclusiveLock()) {
          if (cstate.isExclusivelyLocked()) { return null; }
          cstate.exclusiveLock(this.#id);
        }
        
        if (this.deliverPendingCancel({ cancellable: true })) {
          cstate.exclusiveRelease(this.#id);
          this.cancel();
          return false;
        }
        
        this.#entered = true;
        return true;
      }
      
      async enter(opts) {
        _debugLog('[AsyncTask#enter()] args', {
          taskID: this.#id,
          componentIdx: this.#componentIdx,
          subtaskID: this.getParentSubtask()?.id(),
          args: opts,
          entryFnName: this.#entryFnName,
        });
        
        if (this.#entered) {
          throw new Error(`task with ID [${this.#id}] should not be entered twice`);
        }
        
        // If cancellation was requested before the task was entered, resolve
        // as cancelled without ever running guest code
        if (this.deliverPendingCancel({ cancellable: true })) {
          this.cancel();
          return false;
        }
        
        const cstate = getOrCreateAsyncState(this.#componentIdx);
        
        if (opts?.isHost) {
          this.#entered = true;
          // A guest task may be synchronously blocked in this
          // host entry. Propagate that boundary so an async
          // cancellation driver can yield BLOCKED while the host
          // operation is outstanding.
          const parentTask = this.#parentSubtask?.getParentTask();
          if (
          parentTask?.taskState() === AsyncTask.State.CANCEL_DELIVERED
          || (parentTask && !parentTask.hasCallback())
          ) {
            parentTask.notifyProgress();
          }
          return this.#entered;
        }
        
        // NOTE: concurrent task lifetimes within one component instance are
        // permitted by the Component Model: entry is governed by the
        // backpressure and exclusive-lock checks below (the lock is held per
        // execution slice, not for the task's lifetime).
        //
        // Serializing entire task lifetimes here (the former "execution slot" queue)
        // deadlocks pipelines where a parked long-lived task's progress depends on a
        // later entry into the same component.
        
        // If a task is synchronous then we can avoid component-relevant
        // tracking and immediately enter.
        if (this.isSync()) {
          this.#entered = true;
          
          // TODO(breaking): remove once manually-specifying async fns is removed
          // It is currently possible for an actually sync export to be specified
          // as async via JSPI
          if (this.#isManualAsync) {
            if (this.needsExclusiveLock()) { await cstate.acquireExclusiveLock(this.#id); }
          }
          
          return this.#entered;
        }
        
        // Enter in the order the calls were made: queue behind every
        // earlier entry into this instance, whatever it waits for.
        const ticket = cstate.takeAdmissionTicket(this.#id);
        this.#admissionTicket = ticket;
        let entered = false;
        try {
          entered = await this.#enterQueued(cstate, ticket);
          return entered;
        } finally {
          // An entered task keeps the slot until its first slice ends
          // (`endFirstSlice`): the next call is admitted once this one
          // returned, blocked or trapped, as `Store.invoke` runs a call.
          if (!entered) { this.endFirstSlice(); }
        }
      }
      
      // The first slice of this task ended (it returned, blocked or trapped):
      // the next entry into the instance may be admitted (Canonical ABI
      // `Store.invoke` runs a call until it first blocks or returns).
      endFirstSlice() {
        const ticket = this.#admissionTicket;
        if (ticket === null) { return; }
        this.#admissionTicket = null;
        getOrCreateAsyncState(this.#componentIdx).releaseAdmissionTicket(ticket);
      }
      
      async #enterQueued(cstate, ticket) {
        await cstate.waitForAdmissionTurn(ticket);
        // Cancelled before it started while it was queued: the task was
        // retired already and must not park in a wait as a dead entry.
        if (this.isResolvedState() || this.isCancelled()) { return false; }
        
        // Wait until there is no backpressure *and* the exclusive lock (if
        // needed) is ours. Backpressure can be set while we wait for the
        // lock (by the task holding it), so it's checked again once the lock
        // is acquired, as the Canonical ABI's `enter_implicit_thread` waits
        // for both together.
        while (true) {
          if (cstate.hasBackpressure()) {
            cstate.addBackpressureWaiter();
            
            const result = await this.waitUntil({
              readyFn: () => {
                return !cstate.hasBackpressure();
              },
              cancellable: true,
            });
            
            cstate.removeBackpressureWaiter();
            
            if (!result || this.isCancelled()) {
              if (!this.isResolvedState()) { this.cancel(); }
              return false;
            }
          }
          
          // Acquire the per-slice exclusive lock (FIFO-queued when
          // contended); the first slice runs under this hold and the
          // driver loop releases/re-acquires it per slice thereafter.
          if (this.needsExclusiveLock()) {
            await cstate.acquireExclusiveLock(this.#id);
            if (cstate.hasBackpressure()) {
              cstate.exclusiveRelease(this.#id);
              continue;
            }
          }
          break;
        }
        
        // The store may have trapped (e.g. a deadlock was detected) while
        // this task waited to enter: it must not run, and its call fails
        // with that trap.
        try {
          cstate.throwIfInterrupted();
        } catch (err) {
          cstate.exclusiveRelease(this.#id);
          this.setErrored(err);
          return false;
        }
        
        // Cancellation-before-start may resolve this task while its
        // queued lock acquisition is still pending. Acquiring the lock
        // does not make the already-resolved task runnable again.
        if (this.isResolvedState() || this.isCancelled()) {
          cstate.exclusiveRelease(this.#id);
          return false;
        }
        
        // Cancellation can be requested while entry is waiting for
        // backpressure or its exclusive lock. Do not execute the guest
        // after acquiring a lock for a task that should no longer start.
        if (this.deliverPendingCancel({ cancellable: true })) {
          cstate.exclusiveRelease(this.#id);
          this.cancel();
          return false;
        }
        
        this.#entered = true;
        return this.#entered;
      }
      
      isRunningState() { return this.#state !== AsyncTask.State.RESOLVED; }
      isResolvedState() { return this.#state === AsyncTask.State.RESOLVED; }
      isResolved() { return this.#state === AsyncTask.State.RESOLVED; }
      isExited() { return this.#exited; }
      
      async waitUntil(opts) {
        const { readyFn, cancellable } = opts;
        _debugLog('[AsyncTask#waitUntil()] args', { taskID: this.#id, args: { cancellable } });
        
        // TODO(fix): check for cancel
        // TODO(fix): determinism
        // TODO(threads): add this thread to waiting list
        
        const keepGoing = await this.suspendUntil({
          readyFn,
          cancellable,
        });
        
        return keepGoing;
      }
      
      async yieldUntil(opts) {
        const { readyFn, cancellable } = opts;
        _debugLog('[AsyncTask#yieldUntil()]', {
          taskID: this.#id,
          args: {
            cancellable,
          },
          componentIdx: this.#componentIdx,
        });
        
        // A callback YIELD is an explicit request to let other work run.
        // Unlike waits whose condition is already ready, it must always
        // suspend for at least one scheduler turn.
        const keepGoing = await this.immediateSuspend({ readyFn, cancellable });
        if (keepGoing) {
          return {
            code: ASYNC_EVENT_CODE.NONE,
            payload0: 0,
            payload1: 0,
          };
        }
        
        return {
          code: ASYNC_EVENT_CODE.TASK_CANCELLED,
          payload0: 0,
          payload1: 0,
        };
      }
      
      async suspendUntil(opts) {
        const { cancellable, readyFn } = opts;
        _debugLog('[AsyncTask#suspendUntil()] args', {
          taskID: this.#id,
          args: {
            cancellable,
          },
          componentIdx: this.#componentIdx,
        });
        
        const pendingCancelled = this.deliverPendingCancel({ cancellable });
        if (pendingCancelled) { return false; }
        
        const completed = await this.immediateSuspendUntil({ readyFn, cancellable });
        return completed;
      }
      
      suspendUntilCallback(opts, onResume) {
        const { cancellable, readyFn } = opts;
        if (this.deliverPendingCancel({ cancellable })) {
          onResume(false);
          return;
        }
        
        const cstate = getOrCreateAsyncState(this.#componentIdx);
        cstate.suspendTask({
          task: this,
          cancellable,
          readyFn: () => {
            if (cancellable && this.#state === AsyncTask.State.CANCEL_PENDING) {
              return true;
            }
            return readyFn();
          },
          onResume: (keepGoing) => {
            if (keepGoing && this.deliverPendingCancel({ cancellable })) {
              keepGoing = false;
            }
            onResume(keepGoing);
          },
        });
      }
      
      // TODO(threads): equivalent to thread.suspend_until()
      async immediateSuspendUntil(opts) {
        const { cancellable, readyFn } = opts;
        _debugLog('[AsyncTask#immediateSuspendUntil()] args', {
          args: {
            cancellable,
            readyFn,
          },
          taskID: this.#id,
          componentIdx: this.#componentIdx,
        });
        
        const ready = readyFn();
        if (ready && ASYNC_DETERMINISM === 'random') {
          const coinFlip = _coinFlip();
          if (coinFlip) { return true }
        }
        
        const keepGoing = await this.immediateSuspend({ cancellable, readyFn });
        return keepGoing;
      }
      
      async immediateSuspend(opts) { // NOTE: equivalent to thread.suspend()
      // A task that already resolved (via `task.return`) has delivered
      // its result: a caller must not wait for this block to end
      // (Canonical ABI: `on_resolve` runs at `task.return`).
      this.settleCompletion();
      // TODO(threads): store readyFn on the thread
      const { cancellable, readyFn } = opts;
      _debugLog('[AsyncTask#immediateSuspend()] args', { cancellable, readyFn });
      
      const pendingCancelled = this.deliverPendingCancel({ cancellable });
      if (pendingCancelled) { return false; }
      
      const cstate = getOrCreateAsyncState(this.#componentIdx);
      const keepGoing = await cstate.suspendTask({
        task: this,
        cancellable,
        readyFn: () => {
          // A pending cancellation request wakes cancellable waits
          if (cancellable && this.#state === AsyncTask.State.CANCEL_PENDING) {
            return true;
          }
          return readyFn();
        },
      });
      if (keepGoing && this.deliverPendingCancel({ cancellable })) { return false; }
      return keepGoing;
    }
    
    deliverPendingCancel(opts) {
      const { cancellable } = opts;
      _debugLog('[AsyncTask#deliverPendingCancel()]', {
        args: { cancellable },
        taskID: this.#id,
        componentIdx: this.#componentIdx,
      });
      
      if (cancellable && this.#state === AsyncTask.State.CANCEL_PENDING) {
        this.#state = AsyncTask.State.CANCEL_DELIVERED;
        return true;
      }
      
      return false;
    }
    
    isCancelled() { return this.cancelled }
    cancellationRequested() { return this.cancelRequested; }
    
    // Request cooperative cancellation of this task, called on behalf of a
    // supertask performing `subtask.cancel` on the subtask this task backs.
    //
    // The request is delivered at this task's next cancellable wait
    // (see suspendUntil/immediateSuspend), at which point the task is
    // expected to acknowledge via `task.cancel` or still resolve via
    // `task.return`.
    requestCancellation() {
      _debugLog('[AsyncTask#requestCancellation()] args', {
        taskID: this.#id,
        componentIdx: this.#componentIdx,
        state: this.#state,
      });
      if (this.isResolvedState() || this.cancelRequested) { return; }
      this.cancelRequested = true;
      if (this.#state === AsyncTask.State.INITIAL) {
        this.#state = AsyncTask.State.CANCEL_PENDING;
        // A task still waiting for backpressure or its
        // initial instance lock has no guest thread to
        // resume. Cancellation is therefore delivered
        // and acknowledged eagerly as
        // CANCELLED_BEFORE_STARTED.
        if (!this.#entered) {
          this.deliverPendingCancel({ cancellable: true });
          this.cancel();
          
          const cstate = getOrCreateAsyncState(this.#componentIdx);
          // `enter()` may already be parked either in the scheduler's
          // explicit-backpressure wait or in the exclusive-lock FIFO.
          // Wake/remove that entry work now so it cannot retain a timer,
          // waiter count, or lock-queue slot after cancellation.
          cstate.resumeTaskByID(this.#id);
          cstate.cancelExclusiveLockWaiter(this.#id);
          
          // No guest thread was registered, so no driver loop will call
          // `exit()`. Retire the task's JS bookkeeping explicitly.
          this.exit({ skipExclusiveLockCheck: true });
          return;
        }
      }
      // Nudge the component's tick loop so that any suspended cancellable
      // wait observes the pending cancellation promptly
      getOrCreateAsyncState(this.#componentIdx).runTickLoop();
    }
    
    cancel(args) {
      _debugLog('[AsyncTask#cancel()] args', { });
      if (this.taskState() !== AsyncTask.State.CANCEL_DELIVERED) {
        throw new Error('`task.cancel` called by task which has not been cancelled');
      }
      this.validateResourceBorrowScope();
      this.cancelled = true;
      // Cancelled tasks resolve with no value (spec: `Task.cancel` calls
      // `on_resolve(None)`); an explicit error is only present on the
      // host-driven rejection path (see `reject()`).
      this.onResolve(args?.error ?? null);
      this.#state = AsyncTask.State.RESOLVED;
      // A task cancelled before entry has no driver loop that can
      // report its exit. Entered tasks notify after releasing their
      // component slice in `exit()`.
      if (!this.#entered) { this.notifyProgress(); }
    }
    
    onResolve(taskValue) {
      const handlers = this.#onResolveHandlers;
      this.#onResolveHandlers = [];
      for (const f of handlers) {
        try {
          f(taskValue);
        } catch (err) {
          _debugLog("[AsyncTask#onResolve] error during task resolve handler", err);
          throw err;
        }
      }
      
      // Rejections are control-flow failures, not canonical ABI results.
      // Propagate them through the subtask chain without running return
      // lowering or post-return hooks for a successful result.
      if (this.#rejected) {
        this.#parentSubtask?.reject(taskValue);
        return;
      }
      
      // NOTE: if the parent subtask has already been resolved (e.g. it was
      // cancelled via `subtask.cancel` while this task was still pending),
      // this task's resolution must be discarded rather than delivered.
      const parentSubtaskPending = this.#parentSubtask && !this.#parentSubtask.isResolved();
      const taskReturned = !this.isCancelled();
      
      if (parentSubtaskPending && taskReturned) {
        const meta = this.#parentSubtask.getCallMetadata();
        // Run the rturn fn if it has not already been called -- this *should* have happened in
        // `task.return`, but some paths do not go through task.return (e.g. async lower of sync fn
        // which goes through prepare + async-start-call)
        if (meta.returnFn && !meta.returnFnCalled) {
          _debugLog('[AsyncTask#onResolve()] running returnFn', {
            componentIdx: this.#componentIdx,
            taskID: this.#id,
            subtaskID: this.#parentSubtask.id(),
          });
          const callerTask = this.#parentSubtask.getParentTask();
          _withGlobalCurrentTaskMeta({
            taskID: callerTask.id(),
            componentIdx: callerTask.componentIdx(),
            fn: () => meta.returnFn.apply(null, [taskValue, meta.resultPtr]),
          });
          meta.returnFnCalled = true;
        }
      }
      
      if (this.#postReturnFn && taskReturned) {
        _debugLog('[AsyncTask#onResolve()] running post return ', {
          componentIdx: this.#componentIdx,
          taskID: this.#id,
        });
        try {
          _withGlobalCurrentTaskMeta({
            taskID: this.#id,
            componentIdx: this.#componentIdx,
            fn: () => this.#postReturnFn(taskValue),
          });
        } catch (err) {
          _debugLog("[AsyncTask#onResolve] error during task resolve handler", err);
          throw err;
        }
      }
      
      if (parentSubtaskPending) {
        this.#parentSubtask.onResolve(taskValue);
      }
    }
    
    registerOnResolveHandler(f) {
      this.#onResolveHandlers.push(f);
    }
    
    isRejected() { return this.#rejected; }
    
    isErrored() { return this.#errored; }
    setErrored(err) {
      // Preserve the originating trap when unwinding through
      // additional guest frames produces secondary traps (often
      // an `unreachable` after a call which was expected to trap).
      if (this.#errored === null) { this.#errored = err; }
    }
    
    reject(taskErr) {
      _debugLog('[AsyncTask#reject()] args', {
        componentIdx: this.#componentIdx,
        taskID: this.#id,
        parentSubtask: this.#parentSubtask,
        parentSubtaskID: this.#parentSubtask?.id(),
        entryFnName: this.entryFnName(),
        callbackFnName: this.#callbackFnName,
        errMsg: taskErr.message,
      });
      
      this.setErrored(taskErr);
      if (this.#rejected) { return; }
      
      // A task may call `task.return` before its callback exits.
      // A trap in cleanup or spawned work must still reject the
      // host call and poison the enclosing task chain.
      if (this.isResolvedState()) {
        this.#rejected = true;
        this.#errored = taskErr;
        const parentTask = this.#parentSubtask?.getParentTask();
        if (parentTask) { parentTask.reject(taskErr); }
        return;
      }
      
      this.#rejected = true;
      this.cancelRequested = true;
      this.#state = AsyncTask.State.CANCEL_PENDING;
      const cancelled = this.deliverPendingCancel({ cancellable: true });
      
      // TODO: do cleanup here to reset the machinery so we can run again?
      
      this.cancel({ error: taskErr });
    }
    
    resolve(results) {
      _debugLog('[AsyncTask#resolve()] args', {
        componentIdx: this.#componentIdx,
        taskID: this.#id,
        entryFnName: this.entryFnName(),
        callbackFnName: this.#callbackFnName,
      });
      
      if (this.#state === AsyncTask.State.RESOLVED) {
        if (this.#errored !== null) { throw this.#errored; }
        throw new Error(`(component [${this.#componentIdx}]) task [${this.#id}]  is already resolved (did you forget to wait for an import?)`);
      }
      
      this.validateResourceBorrowScope();
      
      this.#state = AsyncTask.State.RESOLVED;
      
      switch (results.length) {
        case 0:
        this.onResolve(undefined);
        break;
        case 1:
        this.onResolve(results[0]);
        break;
        default:
        _debugLog('[AsyncTask#resolve()] unexpected number of results', {
          componentIdx: this.#componentIdx,
          results,
          taskID: this.#id,
          subtaskID: this.#parentSubtask?.id(),
          entryFnName: this.#entryFnName,
          callbackFnName: this.#callbackFnName,
        });
        throw new Error('unexpected number of results');
      }
    }
    
    exit(args) {
      _debugLog('[AsyncTask#exit()]', {
        componentIdx: this.#componentIdx,
        taskID: this.#id,
      });
      
      this.endFirstSlice();
      if (this.#exited)  { throw new Error("task has already exited"); }
      
      if (this.#state !== AsyncTask.State.RESOLVED) {
        // (Canonical ABI `Task.exit_implicit_thread`: a task must resolve before it exits)
        throw new WebAssemblyRuntimeError(`(component [${this.#componentIdx}]) task [${this.#id}] exited without resolution`);
      }
      
      this.validateResourceBorrowScope();
      
      const state = getOrCreateAsyncState(this.#componentIdx);
      if (!state) { throw new Error('missing async state for component [' + this.#componentIdx + ']'); }
      
      // Exempt the host from exclusive lock check
      if (this.#componentIdx !== -1 && !args?.skipExclusiveLockCheck && !this.#lockFreeEntry) {
        if (this.needsExclusiveLock() && !state.exclusivelyLockedBy(this.#id)) {
          throw new Error(`task [${this.#id}] exit: component [${this.#componentIdx}] should have been exclusively locked by it`);
        }
      }
      
      // Ownership-checked: releases only this task's own hold (a
      // task exiting while another task's slice holds the lock no
      // longer clears the foreign hold).
      state.exclusiveRelease(this.#id);
      this.notifyProgress();
      
      for (const f of this.#onExitHandlers) {
        try {
          f();
        } catch (err) {
          console.error("error during task exit handler", err);
          throw err;
        }
      }
      
      this.#exited = true;
      clearCurrentTask(this.#componentIdx, this.id());
    }
    
    needsExclusiveLock() {
      // Host (-1) tasks model host-side import handling: there is no
      // guest linear memory or executor state to protect, and host
      // calls from unrelated guest components would contend spuriously.
      if (this.#componentIdx === -1) { return false; }
      // Import-handler tasks (CallInterface) run host code nested
      // inside the calling guest slice, which already holds the
      // lock; only tasks that execute guest slices need it.
      if (!this.#callingWasmExport) { return false; }
      // A sync-lifted callee cannot be reentered until the whole
      // stackful call returns. This is the Component Model's
      // automatic-backpressure rule for async-lowered calls.
      return !this.#isAsync || this.hasCallback() || this.#calleeIsAsync === false;
    }
    
    createSubtask(args) {
      _debugLog('[AsyncTask#createSubtask()] args', args);
      const { componentIdx, childTask, callMetadata, fnName, isAsync, isManualAsync } = args;
      
      const cstate = getOrCreateAsyncState(this.#componentIdx);
      if (!cstate) {
        throw new Error(`invalid/missing async state for component idx [${componentIdx}]`);
      }
      
      const waitable = new Waitable({
        componentIdx: this.#componentIdx,
        target: `subtask (internal ID [${this.#id}])`,
      });
      
      const newSubtask = new AsyncSubtask({
        componentIdx,
        childTask,
        parentTask: this,
        callMetadata,
        isAsync,
        isManualAsync,
        fnName,
        waitable,
      });
      this.#subtasks.push(newSubtask);
      newSubtask.setTarget(`subtask (internal ID [${newSubtask.id()}], waitable [${waitable.idx()}], component [${componentIdx}])`);
      // The subtask gets a handle index in this task's table only once the
      // guest is given it (see `AsyncSubtask#ensureHandle`).
      return newSubtask;
    }
    
    getLatestSubtask() {
      return this.#subtasks.at(-1);
    }
    
    getSubtaskByWaitableRep(rep) {
      if (rep === undefined) { throw new TypeError('missing rep'); }
      return this.#subtasks.find(s => s.waitableRep() === rep);
    }
    
    currentSubtask() {
      _debugLog('[AsyncTask#currentSubtask()]');
      if (this.#subtasks.length === 0) { return undefined; }
      return this.#subtasks.at(-1);
    }
    
    removeSubtask(subtask) {
      if (this.#subtasks.length === 0) {
        throw new Error('cannot end current subtask: no current subtask');
      }
      this.#subtasks = this.#subtasks.filter(t => t !== subtask);
      return subtask;
    }
  }
  
  function createNewCurrentTask(args) {
    _debugLog('[createNewCurrentTask()] args', args);
    const {
      componentIdx,
      isAsync,
      isManualAsync,
      preserveFutureResult,
      entryFnName,
      parentSubtaskID,
      callbackFnName,
      getCallbackFn,
      getParamsFn,
      stringEncoding,
      errHandling,
      getCalleeParamsFn,
      resultPtr,
      callingWasmExport,
    } = args;
    if (componentIdx === undefined || componentIdx === null) {
      throw new Error('missing/invalid component instance index while starting task');
    }
    let taskMetas = ASYNC_TASKS_BY_COMPONENT_IDX.get(componentIdx);
    const callbackFn = getCallbackFn ? getCallbackFn() : null;
    
    const newTask = new AsyncTask({
      componentIdx,
      isAsync,
      isManualAsync,
      preserveFutureResult,
      entryFnName,
      callbackFn,
      callbackFnName,
      stringEncoding,
      getCalleeParamsFn,
      resultPtr,
      errHandling,
      callingWasmExport,
    });
    
    const newTaskID = newTask.id();
    const newTaskMeta = { id: newTaskID, componentIdx, task: newTask };
    
    // NOTE: do not track host tasks
    ASYNC_CURRENT_TASK_IDS.push(newTaskID);
    ASYNC_CURRENT_COMPONENT_IDXS.push(componentIdx);
    
    if (!taskMetas) {
      taskMetas = [newTaskMeta];
      ASYNC_TASKS_BY_COMPONENT_IDX.set(componentIdx, [newTaskMeta]);
    } else {
      taskMetas.push(newTaskMeta);
    }
    
    return [newTask, newTaskID];
  }
  
  function unpackCallbackResult(result) {
    if (!(_typeCheckValidI32(result))) { throw new Error('invalid callback return value [' + result + '], not a valid i32'); }
    const eventCode = result & 0xF;
    if (eventCode < 0 || eventCode > 3) {
      throw new WebAssemblyRuntimeError('invalid async return value [' + eventCode + '], outside callback code range');
    }
    if (result < 0 || result >= 2**32) { throw new WebAssemblyRuntimeError('invalid callback result'); }
    // TODO: table max length check?
    const waitableSetRep = result >> 4;
    return [eventCode, waitableSetRep];
  }
  
  class WaitableSet {
    #componentIdx;
    #waitables = [];
    #pendingEvent = null;
    #waiting = 0;
    
    target;
    
    constructor(componentIdx) {
      if (componentIdx === undefined) { throw new TypeError("missing/invalid component idx"); }
      this.#componentIdx = componentIdx;
      this.target = `component [${this.#componentIdx}] waitable set`;
    }
    
    componentIdx() { return this.#componentIdx; }
    
    numWaitables() { return this.#waitables.length; }
    numWaiting() { return this.#waiting; }
    
    incrementNumWaiting(n) { this.#waiting += n ?? 1; }
    decrementNumWaiting(n) { this.#waiting -= n ?? 1; }
    
    targets() { return this.#waitables.map(w => w.target); }
    
    setTarget(tgt) { this.target = tgt; }
    
    shuffleWaitables() {
      this.#waitables = this.#waitables
      .map(value => ({ value, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map(({ value }) => value);
    }
    
    removeWaitable(waitable) {
      const existing = this.#waitables.find(w => w === waitable);
      if (!existing) { return undefined; }
      this.#waitables = this.#waitables.filter(w => w !== waitable);
      return waitable;
    }
    
    addWaitable(waitable) {
      this.removeWaitable(waitable);
      this.#waitables.push(waitable);
    }
    
    hasPendingEvent() {
      _debugLog('[WaitableSet#hasPendingEvent()] args', {
        componentIdx: this.#componentIdx,
        waitableSet: this,
        waitableSetTargets: this.targets(),
      });
      const waitable = this.#waitables.find(w => w.hasPendingEvent());
      return waitable !== undefined;
    }
    
    getPendingEvent() {
      _debugLog('[WaitableSet#getPendingEvent()] args', {
        componentIdx: this.#componentIdx,
        waitableSet: this,
      });
      for (const waitable of this.#waitables) {
        if (!waitable.hasPendingEvent()) { continue; }
        const event = waitable.getPendingEvent();
        _debugLog('[WaitableSet#getPendingEvent()] found pending event', {
          waitable,
          event,
        });
        return event;
      }
      throw new Error('no waitables had a pending event');
    }
    
    tryWait(opts) {
      _debugLog('[WaitableSet#tryWait()] args', { opts });
      // TODO(threads): this task should be the thread
      const { readyFn, task, cancellable } = opts;
      
      const isReady = () => {
        const hasPendingEvent = this.hasPendingEvent();
        const ready = readyFn();
        return ready && hasPendingEvent;
      };
      const finishWait = (keepGoing) => {
        const event = keepGoing
        ? this.getPendingEvent()
        : {
          code: ASYNC_EVENT_CODE.TASK_CANCELLED,
          payload0: 0,
          payload1: 0,
        };
        return event;
      };
      
      if (task.deliverPendingCancel({ cancellable })) {
        return finishWait(false);
      }
      if (isReady()) { return finishWait(true); }
      return null;
    }
    
    waitUntil(opts) {
      _debugLog('[WaitableSet#waitUntil()] args', { opts });
      const event = this.tryWait(opts);
      if (event !== null) { return event; }
      
      const { readyFn, task, cancellable } = opts;
      const isReady = () => readyFn() && this.hasPendingEvent();
      this.incrementNumWaiting();
      
      return task.suspendUntil({ readyFn: isReady, cancellable }).then(
      (keepGoing) => {
        // Resumed without an event because the task was torn down
        // (e.g. the store trapped): that is not a cancellation the
        // guest may observe and act on.
        if (!keepGoing && task.isErrored()) {
          this.decrementNumWaiting();
          throw task.isErrored();
        }
        const readyEvent = keepGoing
        ? this.getPendingEvent()
        : {
          code: ASYNC_EVENT_CODE.TASK_CANCELLED,
          payload0: 0,
          payload1: 0,
        };
        this.decrementNumWaiting();
        return readyEvent;
      },
      (err) => {
        this.decrementNumWaiting();
        throw err;
      },
      );
    }
    
    waitUntilCallback(opts, onEvent) {
      _debugLog('[WaitableSet#waitUntilCallback()] args', { opts });
      const event = this.tryWait(opts);
      if (event !== null) {
        onEvent(event);
        return;
      }
      
      const { readyFn, task, cancellable } = opts;
      this.incrementNumWaiting();
      task.suspendUntilCallback({
        readyFn: () => readyFn() && this.hasPendingEvent(),
        cancellable,
      }, (keepGoing) => {
        const resumedEvent = keepGoing
        ? this.getPendingEvent()
        : {
          code: ASYNC_EVENT_CODE.TASK_CANCELLED,
          payload0: 0,
          payload1: 0,
        };
        this.decrementNumWaiting();
        onEvent(resumedEvent);
      });
    }
    
  }
  
  function _driverLoop(args) {
    _debugLog('[_driverLoop()] args', args);
    const {
      componentState,
      task,
      fnName,
      isAsync,
    } = args;
    let callbackResult = args.callbackResult;
    
    const callbackFnName = task.getCallbackFnName();
    const componentIdx = task.componentIdx();
    
    if (callbackResult instanceof Promise) {
      throw new Error("callbackResult should be a value, not a promise");
    }
    
    if (callbackResult === undefined) {
      throw new Error("callback result should never be undefined");
    }
    
    let callbackCode;
    let waitableSetRep;
    let unpacked;
    const unpackCallback = (value) => {
      if (!(_typeCheckValidI32(value))) {
        throw new WebAssemblyRuntimeError('invalid callback result [' + value + '], not a number');
      }
      
      unpacked = unpackCallbackResult(value);
      callbackCode = unpacked[0];
      waitableSetRep = unpacked[1];
      if (callbackCode < 0 || callbackCode > 3) {
        throw new WebAssemblyRuntimeError('invalid async return value, outside callback code range');
      }
    };
    
    const cstate = getOrCreateAsyncState(componentIdx);
    
    let eventCode;
    let index;
    let result;
    let asyncRes;
    let wset;
    
    const handleError = (err) => {
      _debugLog('[_driverLoop()] error during async driver loop', {
        fnName,
        callbackFnName,
        componentIdx,
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        parentTaskID: task.getParentSubtask()?.getParentTask()?.id(),
        event: {
          eventCode,
          index,
          result,
        },
        err,
      });
      task.setErrored(err);
      task.reject(err);
      if (!task.isExited()) {
        task.exit({ skipExclusiveLockCheck: true });
      }
    };
    
    const drive = () => {
      try {
        if (callbackCode !== 0) { componentState.exclusiveRelease(task.id()); }
        
        switch (callbackCode) {
          case 0: // EXIT
          _debugLog('[_driverLoop()] async exit indicated', {
            fnName,
            componentIdx,
            callbackFnName,
            taskID: task.id()
          });
          task.exit({ skipExclusiveLockCheck: true });
          return;
          
          case 1: // YIELD
          _debugLog('[_driverLoop()] yield', {
            fnName,
            componentIdx,
            callbackFnName,
            taskID: task.id()
          });
          task.suspendUntilCallback({
            cancellable: true,
            readyFn: () => true,
          }, (keepGoing) => {
            continueWithEvent(keepGoing
            ? {
              code: ASYNC_EVENT_CODE.NONE,
              payload0: 0,
              payload1: 0,
            }
            : {
              code: ASYNC_EVENT_CODE.TASK_CANCELLED,
              payload0: 0,
              payload1: 0,
            });
          });
          task.settleCompletion();
          return;
          
          case 2: // WAIT for a given waitable set
          // (an invalid index traps, like `waitable-set.wait`)
          wset = waitableSetRep === 0 ? undefined : cstate.handles.get(waitableSetRep);
          if (!(wset instanceof WaitableSet)) {
            throw new WebAssemblyRuntimeError(`unknown handle index ${waitableSetRep}`);
          }
          
          _debugLog('[_driverLoop()] waiting for event', {
            fnName,
            componentIdx,
            callbackFnName,
            taskID: task.id(),
            waitableSetRep,
            waitableSetTargets: wset.targets(),
          });
          
          wset.waitUntilCallback({
            readyFn: () => true,
            task,
            cancellable: true,
          }, continueWithEvent);
          task.settleCompletion();
          return;
          
          default:
          throw new Error(`Unrecognized async function result [${callbackCode}]`);
        }
      } catch (err) {
        handleError(err);
      }
    };
    
    const continueWithCallbackResult = (callbackRes) => {
      try {
        unpackCallback(callbackRes);
        
        _debugLog('[_driverLoop()] callback result unpacked', {
          fnName,
          componentIdx,
          callbackFnName,
          callbackRes,
          callbackCode,
          waitableSetRep,
        });
        return drive();
      } catch (err) {
        handleError(err);
      }
    };
    
    const runCallback = () => {
      try {
        // No callback runs once the component instance has trapped.
        if (!task.isRejected()) {
          try {
            componentState.throwIfInterrupted();
          } catch (err) {
            task.setErrored(err);
            task.reject(err);
          }
        }
        if (task.isRejected()) {
          _debugLog('[_driverLoop()] detected task rejection, leaving early');
          componentState.exclusiveRelease(task.id());
          if (!task.isExited()) {
            task.exit({ skipExclusiveLockCheck: true });
          }
          return;
        }
        if (asyncRes.code === undefined) { throw new Error("missing event code from event"); }
        if (asyncRes.payload0 === undefined) { throw new Error("missing payload0 from event"); }
        if (asyncRes.payload1 === undefined) { throw new Error("missing payload1 from event"); }
        
        eventCode = asyncRes.code; // async event enum code
        index = asyncRes.payload0; // varies (e.g. idx of related waitable set)
        result = asyncRes.payload1; // varies (e.g. task state)
        asyncRes = null;
        
        _debugLog('[_driverLoop()] performing callback', {
          fnName,
          componentIdx,
          taskID: task.id(),
          callbackFnName,
          eventCode,
          index,
          result
        });
        
        const callbackRes = task.runCallbackFn(
        toInt32(eventCode),
        toInt32(index),
        toInt32(result),
        );
        if (callbackRes && typeof callbackRes.then === 'function') {
          return callbackRes.then(continueWithCallbackResult, handleError);
        }
        return continueWithCallbackResult(callbackRes);
      } catch (err) {
        handleError(err);
      }
    };
    
    function continueWithEvent(event) {
      asyncRes = event;
      const lock = componentState.acquireExclusiveLock(task.id());
      if (lock && typeof lock.then === 'function') {
        return lock.then(runCallback, handleError);
      }
      return runCallback();
    }
    
    try {
      unpackCallback(callbackResult);
      return drive();
    } catch (err) {
      handleError(err);
    }
  }
  
  function _checkMayLeave(componentIdx) {
    if (INSTANCE_FLAGS.get(componentIdx)?.value !== 1) {
      throw new WebAssemblyRuntimeError('cannot leave component instance');
    }
  }
  
  async function _lowerImport(args) {
    const params = [...arguments].slice(1);
    _debugLog('[_lowerImport()] args', { args, params });
    const {
      functionIdx,
      componentIdx,
      isAsync,
      isManualAsync,
      paramLiftFns,
      resultLowerFns,
      hasResultPointer,
      funcTypeIsAsync,
      metadata,
      memoryIdx,
      getMemoryFn,
      getReallocFn,
      stringEncoding,
      importFn,
    } = args;
    
    _checkMayLeave(componentIdx);
    
    const { taskID } = _getGlobalCurrentTaskMeta(componentIdx);
    
    const taskMeta = getCurrentTask(componentIdx, taskID);
    if (!taskMeta) { throw new Error('invalid/missing async task meta'); }
    
    const task = taskMeta.task;
    if (!task) { throw new Error('invalid/missing async task'); }
    
    const cstate = getOrCreateAsyncState(componentIdx);
    
    if (!task.mayBlock() && funcTypeIsAsync && !isAsync) {
      throw new Error("non async exports cannot synchronously call async functions");
    }
    
    // If there is an existing task, this should be part of a subtask
    const memory = getMemoryFn();
    // Canonical ABI lower appends result storage as a trailing
    // param when async lower has any flat result, or sync lower
    // has more than one flat result.
    const resultPtr = hasResultPointer ? params[params.length - 1] >>> 0 : undefined;
    const subtask = task.createSubtask({
      componentIdx,
      parentTask: task,
      fnName: importFn.fnName,
      isAsync,
      isManualAsync,
      callMetadata: {
        memoryIdx,
        memory,
        realloc: getReallocFn?.(),
        getReallocFn,
        resultPtr,
        lowers: resultLowerFns,
        funcTypeIsAsync,
        stringEncoding,
      }
    });
    task.setReturnMemoryIdx(memoryIdx);
    task.setReturnMemory(getMemoryFn());
    
    subtask.onStart();
    
    // If dealing with a sync lowered sync function, we can directly return results
    //
    // TODO(breaking): remove once we get rid of manual async import specification,
    // as func types cannot be detected in that case only (and we don't need that w/ p3)
    if (!isManualAsync && !isAsync && !funcTypeIsAsync) {
      const res = importFn(...params);
      // TODO(breaking): remove once we get rid of manual async import specification,
      // as func types cannot be detected in that case only (and we don't need that w/ p3)
      if (!funcTypeIsAsync && !subtask.isReturned()) {
        throw new Error('post-execution subtasks must either be async or returned');
      }
      return subtask.getResult();
    }
    
    // Sync-lowered async functions requires async behavior because the callee *can* block,
    // but this call must *act* synchronously and return immediately with the result
    // (i.e. not returning until the work is done)
    //
    // TODO(breaking): remove checking for manual async specification here, once we can go p3-only
    //
    if (!isManualAsync && !isAsync && funcTypeIsAsync) {
      const { promise, resolve, reject } = promiseWithResolvers();
      queueMicrotask(async () => {
        try {
          await _withGlobalCurrentTaskMetaAsync({
            taskID: task.id(),
            componentIdx: task.componentIdx(),
            fn: () => importFn(...params),
          });
          if (!subtask.isResolved()) {
            await task.suspendUntil({ readyFn: () => subtask.isResolved() });
          }
          resolve(subtask.getResult());
        } catch (err) {
          reject(err);
        }
      });
      return promise;
    }
    
    // NOTE: at this point we know that we are working with an async lowered import
    
    subtask.setOnProgressFn(() => {
      subtask.setPendingEvent(() => {
        if (subtask.isResolved()) { subtask.deliverResolve(); }
        const event = {
          code: ASYNC_EVENT_CODE.SUBTASK,
          payload0: subtask.waitableRep(),
          payload1: subtask.getStateNumber(),
        }
        return event;
      });
    });
    
    // This is a hack to maintain backwards compatibility with
    // manually-specified async imports, used in wasm exports that are
    // not actually async (but are specified as so).
    //
    // This is not normal p3 sync behavior but instead anticipating that
    // the caller that is doing manual async will be waiting for a promise that
    // resolves to the *actual* result.
    //
    // TODO(breaking): remove once manually specified async is removed
    //
    // There are a few cases:
    // 1. sync function with async types (e.g. `f: func() -> stream<u32>`)
    // 2. async function with async types (e.g. `f: async func() -> stream<u32>`)
    // 3. async function with sync types (e.g. `f: async func() -> list<u32>`)
    // 4. sync function with non-async types (e.g. `f: func() -> list<u32>`)
    //
    // This hack *only* applies to 4 -- the case where an async JS host function
    // is supplied to a Wasm export which does *not* need to do any async abi
    // lifting/lowering (async ABI did not exist when JSPI integratiton was
    // initially merged to enable asynchronously returning values from the host)
    //
    const requiresManualAsyncResult = !isAsync && !funcTypeIsAsync && isManualAsync;
    let manualAsyncResult;
    if (requiresManualAsyncResult) {
      manualAsyncResult = promiseWithResolvers();
    }
    
    // Build a response that *may* resolve quickly
    
    queueMicrotask(async () => {
      try {
        // The async host call has not started yet. If the
        // enclosing guest task has pending cancellation,
        // leave this subtask for the guest cancellation callback
        // to retire without invoking host code after cancellation.
        // Imports issued by the cancellation callback itself
        // must still run so the guest can finish its cleanup.
        if (subtask.cancellationRequested() || task.taskState() === AsyncTask.State.CANCEL_PENDING) { return; }
        _debugLog('[_lowerImport()] calling lowered import', { importFn, params });
        await _withGlobalCurrentTaskMetaAsync({
          taskID: task.id(),
          componentIdx: task.componentIdx(),
          fn: () => importFn(...params),
        });
        if (requiresManualAsyncResult) {
          manualAsyncResult.resolve(subtask.getResult());
        }
      } catch (err) {
        _debugLog("[_lowerImport()] import fn error:", err);
        if (requiresManualAsyncResult) {
          manualAsyncResult.reject(err);
          return;
        }
        task.setErrored(err);
        task.reject(err);
      }
    });
    
    if (requiresManualAsyncResult) { return manualAsyncResult.promise; }
    
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // NOTE: whether the import settled before this timer fires is a race
        // between the import's settlement (microtask + any host timers), this
        // setTimeout(0), and JSPI resume scheduling -- engines order these
        // differently (e.g. V8 13.6 vs 14.x). Either outcome is CABI-legal,
        // but the invariants of each branch must hold independently, and this
        // promise must *always* settle (an unhandled throw here would leave a
        // JSPI-suspended guest suspended forever).
        try {
          const subtaskState = subtask.getStateNumber();
          if (subtaskState < 0 || subtaskState >= 2**4) {
            reject(new Error('invalid subtask state, out of valid range'));
            return;
          }
          let res;
          // An async-lowered import whose callee resolved synchronously returns
          // [Subtask.State.RETURNED] only and no subtask handle is exposed.
          if (subtask.isReturned()) {
            // The on-progress handler parked a pending SUBTASK event on the
            // waitable when the import settled. The guest never learns this
            // waitable's rep (we return a bare RETURNED state), so consume the
            // event now -- otherwise a stale event is left parked forever (and
            // the waitable can never be dropped).
            if (subtask.hasPendingEvent()) {
              subtask.getPendingEvent();
            }
            if (!subtask.resolveDelivered()) {
              subtask.deliverResolve();
            }
            if (subtask.waitableRep() !== null) {
              const removed = cstate.handles.remove(subtask.waitableRep());
              if (removed !== subtask) {
                reject(new Error('subtask handle cleanup removed unexpected entry'));
                return;
              }
            }
            subtask.drop();
            res = subtaskState;
          } else {
            res = Number(subtask.ensureHandle()) << 4 | subtaskState;
          }
          _debugLog('[_lowerImport()] async-lowered import return', {
            fnName: importFn.fnName,
            componentIdx,
            subtaskID: subtask.id(),
            waitableRep: subtask.waitableRep(),
            subtaskState,
            eagerReturn: subtask.isReturned(),
            packedResult: res,
          });
          resolve(res);
        } catch (err) {
          reject(err);
        }
      }, 0);
    });
  }
  
  function _setGlobalCurrentTaskMeta(args) {
    if (!args) { throw new TypeError('args missing'); }
    if (args.taskID === undefined) { throw new TypeError('missing task ID'); }
    if (args.componentIdx === undefined) { throw new TypeError('missing component idx'); }
    const { taskID, componentIdx } = args;
    return CURRENT_TASK_META.current =
    CURRENT_TASK_META[componentIdx] = { taskID, componentIdx };
  }
  
  
  async function _clearCurrentTask(args) {
    _debugLog('[_clearCurrentTask()] args', args);
    if (!args) { throw new TypeError('args missing'); }
    if (args.taskID === undefined) { throw new TypeError('missing task ID'); }
    if (args.componentIdx === undefined) { throw new TypeError('missing component idx'); }
    const { taskID, componentIdx } = args;
    
    const meta = CURRENT_TASK_META[componentIdx];
    if (!meta) { throw new Error(`missing current task meta for component idx [${componentIdx}]`); }
    
    if (meta.taskID !== taskID) {
      throw new Error(`task ID [${meta.taskID}] != requested ID [${taskID}]`);
    }
    if (meta.componentIdx !== componentIdx) {
      throw new Error(`component idx [${meta.componentIdx}] != requested idx [${componentIdx}]`);
    }
    
    CURRENT_TASK_META[componentIdx] = null;
    if (CURRENT_TASK_META.current?.taskID === taskID) {
      CURRENT_TASK_META.current = null;
    }
  }
  
  function _lowerImportBackwardsCompat(args) {
    const params = [...arguments].slice(1);
    _debugLog('[_lowerImportBackwardsCompat()] args', { args, params });
    const {
      functionIdx,
      componentIdx,
      isAsync,
      isManualAsync,
      paramLiftFns,
      resultLowerFns,
      hasResultPointer,
      funcTypeIsAsync,
      metadata,
      memoryIdx,
      getMemoryFn,
      getReallocFn,
      importFn,
      stringEncoding,
    } = args;
    
    _checkMayLeave(componentIdx);
    
    const meta = _getGlobalCurrentTaskMeta(componentIdx);
    let taskMeta = meta && getCurrentTask(componentIdx, meta.taskID);
    let createdTask;
    
    // Some components depend on initialization logic (i.e. `_initialize` or some such
    // core wasm export) that is embedded in the component, but is not executed or wizer'd
    // away before the transpiled component is attempted to be used.
    //
    // These components execut their initialization logic *when they are imported* in the
    // transpiled context -- so we may get a call to an export that is lowered without going
    // through `CallWasm` or `CallInterface`.
    //
    // A nested synchronous call can leave global metadata for a task
    // that has already exited. Treat it like a call with no current task.
    if (!taskMeta) {
      if (funcTypeIsAsync || (isAsync && !isManualAsync)) {
        throw new Error('p3 async wasm exports cannot use backwards compat auto-task init');
      }
      
      const [newTask, newTaskID] = createNewCurrentTask({
        componentIdx,
        isAsync,
        isManualAsync,
        callingWasmExport: false,
      });
      createdTask = newTask;
      
      // Since we're managing the task creation ourselves we must clear ourselves
      createdTask.registerOnResolveHandler(() => {
        _clearCurrentTask({
          taskID: task.id(),
          componentIdx: task.componentIdx(),
        });
      });
      
      _setGlobalCurrentTaskMeta({
        componentIdx,
        taskID: newTaskID,
      });
      
      taskMeta = getCurrentTask(componentIdx, newTaskID);
    }
    if (!taskMeta) {
      throw new Error('invalid/missing async task meta');
    }
    
    const task = taskMeta.task;
    if (!task) { throw new Error('invalid/missing async task'); }
    
    const cstate = getOrCreateAsyncState(componentIdx);
    
    if (!task.mayBlock() && funcTypeIsAsync && !isAsync) {
      throw new Error("non async exports cannot synchronously call async functions");
    }
    
    // If there is an existing task, this should be part of a subtask
    const memory = getMemoryFn();
    // Canonical ABI lower appends result storage as a trailing
    // param when async lower has any flat result, or sync lower
    // has more than one flat result.
    const resultPtr = hasResultPointer ? params[params.length - 1] >>> 0 : undefined;
    const subtask = task.createSubtask({
      componentIdx,
      parentTask: task,
      fnName: importFn.fnName,
      isAsync,
      isManualAsync,
      callMetadata: {
        memoryIdx,
        memory,
        realloc: getReallocFn?.(),
        getReallocFn,
        resultPtr,
        lowers: resultLowerFns,
        funcTypeIsAsync,
        stringEncoding,
      }
    });
    task.setReturnMemoryIdx(memoryIdx);
    task.setReturnMemory(getMemoryFn());
    
    subtask.onStart();
    
    // If dealing with a sync lowered sync function, we can directly return results
    //
    // TODO(breaking): remove once we get rid of manual async import specification,
    // as func types cannot be detected in that case only (and we don't need that w/ p3)
    if (!isManualAsync && !isAsync && !funcTypeIsAsync) {
      if (createdTask) { createdTask.enterSync(); }
      
      const res = importFn(...params);
      
      // TODO(breaking): remove once we get rid of manual async import specification,
      // as func types cannot be detected in that case only (and we don't need that w/ p3)
      if (!funcTypeIsAsync && !subtask.isReturned()) {
        throw new Error('post-execution subtasks must either be async or returned');
      }
      
      const syncRes = subtask.getResult();
      if (createdTask) { createdTask.resolve([syncRes]); }
      
      return syncRes;
    }
    
    // Sync-lowered async functions requires async behavior because the callee *can* block,
    // but this call must *act* synchronously and return immediately with the result
    // (i.e. not returning until the work is done)
    //
    // TODO(breaking): remove checking for manual async specification here, once we can go p3-only
    //
    if (!isManualAsync && !isAsync && funcTypeIsAsync) {
      const { promise, resolve, reject } = promiseWithResolvers();
      queueMicrotask(async () => {
        try {
          await importFn(...params);
          if (!subtask.isResolved()) {
            await task.suspendUntil({ readyFn: () => subtask.isResolved() });
          }
          resolve(subtask.getResult());
        } catch (err) {
          reject(err);
        }
      });
      return promise;
    }
    
    // NOTE: at this point we know that we are working with an async lowered import
    
    const subtaskState = subtask.getStateNumber();
    if (subtaskState < 0 || subtaskState >= 2**4) {
      throw new Error('invalid subtask state, out of valid range');
    }
    
    subtask.setOnProgressFn(() => {
      subtask.setPendingEvent(() => {
        if (subtask.isResolved()) { subtask.deliverResolve(); }
        const event = {
          code: ASYNC_EVENT_CODE.SUBTASK,
          payload0: subtask.waitableRep(),
          payload1: subtask.getStateNumber(),
        }
        return event;
      });
    });
    
    // This is a hack to maintain backwards compatibility with
    // manually-specified async imports, used in wasm exports that are
    // not actually async (but are specified as so).
    //
    // This is not normal p3 sync behavior but instead anticipating that
    // the caller that is doing manual async will be waiting for a promise that
    // resolves to the *actual* result.
    //
    // TODO(breaking): remove once manually specified async is removed
    //
    // There are a few cases:
    // 1. sync function with async types (e.g. `f: func() -> stream<u32>`)
    // 2. async function with async types (e.g. `f: async func() -> stream<u32>`)
    // 3. async function with sync types (e.g. `f: async func() -> list<u32>`)
    // 4. sync function with non-async types (e.g. `f: func() -> list<u32>`)
    //
    // This hack *only* applies to 4 -- the case where an async JS host function
    // is supplied to a Wasm export which does *not* need to do any async abi
    // lifting/lowering (async ABI did not exist when JSPI integratiton was
    // initially merged to enable asynchronously returning values from the host)
    //
    const requiresManualAsyncResult = !isAsync && !funcTypeIsAsync && isManualAsync;
    let manualAsyncResult;
    if (requiresManualAsyncResult) {
      manualAsyncResult = promiseWithResolvers();
    }
    
    queueMicrotask(async () => {
      try {
        _debugLog('[_lowerImportBackwardsCompat()] calling lowered import', { importFn, params });
        if (createdTask) { await createdTask.enter(); }
        
        const asyncRes = await importFn(...params);
        if (requiresManualAsyncResult) {
          manualAsyncResult.resolve(subtask.getResult());
        }
        
        if (createdTask) { createdTask.resolve([asyncRes]); }
        
        
      } catch (err) {
        _debugLog("[_lowerImportBackwardsCompat()] import fn error:", err);
        if (requiresManualAsyncResult) {
          manualAsyncResult.reject(err);
          return;
        }
        task.setErrored(err);
        task.reject(err);
      }
    });
    
    if (requiresManualAsyncResult) { return manualAsyncResult.promise; }
    
    _debugLog('[_lowerImportBackwardsCompat()] async-lowered import return', {
      fnName: importFn.fnName,
      componentIdx,
      subtaskID: subtask.id(),
      waitableRep: subtask.waitableRep(),
      subtaskState,
      packedResult: Number(subtask.waitableRep()) << 4 | subtaskState,
    });
    
    return Number(subtask.ensureHandle()) << 4 | subtaskState;
  }
  
  const CURRENT_TASK_MAY_BLOCK= typeof WebAssembly !== 'undefined' ? new WebAssembly.Global({ value: 'i32', mutable: true }, 0) : false;
  
  
  function waitableSetNew(componentIdx) {
    _debugLog('[waitableSetNew()] args', { componentIdx });
    
    const state = getOrCreateAsyncState(componentIdx);
    if (!state) {throw new Error(`missing async state for component idx [${componentIdx}]`); }
    
    const wset = new WaitableSet(componentIdx);
    const rep = state.handles.insert(wset);
    if (typeof rep !== 'number') { throw new Error(`invalid/missing waitable set rep [${rep}]`); }
    
    _debugLog('[waitableSetNew()] created waitable set', { componentIdx, rep });
    return rep;
  }
  
  function _storeEventInComponentMemory(args) {
    _debugLog('[_storeEventInComponentMemory()] args', args);
    const { memory, ptr, event } = args;
    
    if (!memory) { throw new Error('unexpectedly missing memory'); }
    if (ptr === undefined || ptr === null) { throw new Error('unexpectedly missing pointer'); }
    if (!event) { throw new Error('event object missing'); }
    if (event.code === undefined) { throw new Error('invalid event object, missing code'); }
    if (event.payload0 === undefined) { throw new Error('invalid event object, missing payload0'); }
    if (event.payload1 === undefined) { throw new Error('invalid event object, missing payload1'); }
    
    const dv = new DataView(memory.buffer);
    dv.setUint32(ptr >>> 0, event.payload0, true);
    dv.setUint32((ptr >>> 0) + 4, event.payload1, true);
    
    return event.code;
  }
  
  function waitableSetPoll(ctx, waitableSetRep, resultPtr) {
    const { componentIdx, memoryIdx, getMemoryFn, isAsync } = ctx;
    _debugLog('[waitableSetPoll()] args', {
      componentIdx,
      memoryIdx,
      waitableSetRep,
      resultPtr,
    });
    
    const taskMeta = getCurrentTask(componentIdx);
    if (!taskMeta) { throw Error('invalid/missing current task meta'); }
    if (taskMeta.componentIdx !== componentIdx) {
      throw Error('task component idx [' + task.componentIdx + '] != component instance ID [' + componentIdx + ']');
    }
    
    const task = taskMeta.task;
    if (!task) { throw Error('invalid/missing async task in task meta'); }
    
    if (task.componentIdx() !== componentIdx) {
      throw Error(`task component idx [${task.componentIdx()}] does not match generated [${componentIdx}]`);
    }
    
    const cstate = getOrCreateAsyncState(task.componentIdx());
    // (the index must name a waitable set, as for `waitable-set.wait`)
    const wset = waitableSetRep === 0 ? undefined : cstate.handles.get(waitableSetRep);
    if (!(wset instanceof WaitableSet)) {
      throw new WebAssemblyRuntimeError(`unknown handle index ${waitableSetRep}`);
    }
    
    let event;
    if (!wset.hasPendingEvent()) {
      _debugLog('[waitableSetPoll()] no pending event', {
        componentIdx,
        waitableSetRep,
      });
      event = { code: ASYNC_EVENT_CODE.NONE, payload0: 0, payload1: 0 };
    } else {
      _debugLog('[waitableSetPoll()] retrieving waiting pending event', {
        componentIdx,
        waitableSetRep,
      });
      event = wset.getPendingEvent();
    }
    
    const eventCode = _storeEventInComponentMemory({
      event,
      ptr: resultPtr,
      memory: getMemoryFn(),
      componentIdx,
      task,
      memoryIdx,
    });
    
    return eventCode;
  }
  
  function _removeWaitableSet(args) {
    _debugLog('[_removeWaitableSet()] args', args);
    const { state, waitableSetRep } = args;
    if (!state) { throw new TypeError("missing component state"); }
    if (!waitableSetRep) { throw new TypeError("missing component waitableSetRep"); }
    
    const ws = state.handles.get(waitableSetRep);
    if (!ws) {
      throw new WebAssemblyRuntimeError('cannot remove waitable set: no set present with rep [' + waitableSetRep + ']');
    }
    if (ws.hasPendingEvent()) {
      throw new Error('waitable set cannot be removed with pending items remaining');
    }
    
    const waitableSet = state.handles.get(waitableSetRep);
    if (ws.numWaitables() > 0) {
      throw new Error('waitable set still contains waitables');
    }
    if (ws.numWaiting() > 0) {
      throw new Error('cannot drop waitable set with waiters');
    }
    
    state.handles.remove(waitableSetRep);
  }
  
  function waitableSetDrop(componentIdx, waitableSetRep) {
    _debugLog('[waitableSetDrop()] args', { componentIdx, waitableSetRep });
    const task = getCurrentTask(componentIdx);
    
    if (!task) { throw new Error('invalid/missing async task'); }
    if (task.componentIdx !== componentIdx) {
      throw Error('task component idx [' + task.componentIdx + '] != component instance ID [' + componentIdx + ']');
    }
    
    const state = getOrCreateAsyncState(componentIdx);
    if (!state.mayLeave) { throw new Error('component instance is not marked as may leave, cannot be cancelled'); }
    
    _removeWaitableSet({ state, waitableSetRep });
  }
  
  function waitableJoin(componentIdx, waitableRep, waitableSetRep) {
    _debugLog('[waitableJoin()] args', {
      componentIdx,
      waitableSetRep,
      isRemoval: waitableSetRep === 0,
      waitableRep,
    });
    
    const state = getOrCreateAsyncState(componentIdx);
    if (!state) {
      throw new Error(`invalid/missing async state for component instance [${componentIdx}]`);
    }
    
    if (!state.mayLeave) {
      throw new Error('component instance is not marked as may leave, cannot join waitable');
    }
    
    const waitableObj = state.handles.get(waitableRep);
    if (!waitableObj) {
      throw new Error(`missing waitable obj (rep [${waitableRep}]), component idx [${componentIdx}])`);
    }
    const waitable = waitableObj.getWaitable ? waitableObj.getWaitable() : waitableObj;
    if (!waitable.join) {
      throw new Error("invalid waitable object, does not have join()");
    }
    
    const waitableSet = waitableSetRep === 0 ? null : state.handles.get(waitableSetRep);
    if (waitableSetRep !== 0 && !waitableSet) {
      throw new WebAssemblyRuntimeError(`missing waitable set [${waitableSetRep}] in component idx [${componentIdx}]`);
    }
    
    waitable.join(waitableSet);
  }
  
  function _liftFlatBool(ctx) {
    _debugLog('[_liftFlatBool()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length === 0) { throw new Error('expected at least a single i32 argument'); }
      val = ctx.params[0] === 1;
      ctx.params = ctx.params.slice(1);
      return [val, ctx];
    }
    
    if (ctx.storageLen !== undefined && ctx.storageLen < 1) {
      throw new Error(`insufficient storage ([${ctx.storageLen}] bytes) for lift (bool requires 1 byte)`);
    }
    
    val = new DataView(ctx.memory.buffer).getUint8(ctx.storagePtr, true) === 1;
    
    ctx.storagePtr += 1;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 1; }
    
    return [val, ctx];
  }
  
  
  function _liftFlatU8(ctx) {
    _debugLog('[_liftFlatU8()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length === 0) { throw new Error('expected at least a single i32 argument'); }
      val = ctx.params[0];
      ctx.params = ctx.params.slice(1);
      return [val, ctx];
    }
    
    if (ctx.storageLen !== undefined && ctx.storageLen < 1) {
      throw new Error(`insufficient storage ([${ctx.storageLen}] bytes) for lift (u8 requires 1 byte)`);
    }
    
    val = new DataView(ctx.memory.buffer).getUint8(ctx.storagePtr, true);
    
    ctx.storagePtr += 1;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 1; }
    
    return [val, ctx];
  }
  
  
  function _liftFlatU16(ctx) {
    _debugLog('[_liftFlatU16()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length === 0) { throw new Error('expected at least a single i32 argument'); }
      val = ctx.params[0];
      ctx.params = ctx.params.slice(1);
      return [val, ctx];
    }
    
    if (ctx.storageLen !== undefined && ctx.storageLen < 2) {
      throw new Error(`insufficient storage ([${ctx.storageLen}] bytes) for lift (u16 requires 2 bytes)`);
    }
    
    val = new DataView(ctx.memory.buffer).getUint16(ctx.storagePtr, true);
    
    ctx.storagePtr += 2;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 2; }
    
    const rem = ctx.storagePtr % 2;
    if (rem !== 0) { ctx.storagePtr += (2 - rem); }
    
    return [val, ctx];
  }
  
  
  function _liftFlatU32(ctx) {
    _debugLog('[_liftFlatU32()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length === 0) { throw new Error('expected at least a single i34 argument'); }
      // core i32 values arrive as signed numbers
      val = ctx.params[0] >>> 0;
      ctx.params = ctx.params.slice(1);
      return [val, ctx];
    }
    
    if (ctx.storageLen !== undefined && ctx.storageLen < 4) {
      throw new Error(`insufficient storage ([${ctx.storageLen}] bytes) for lift (u32 requires 4 bytes)`);
    }
    val = new DataView(ctx.memory.buffer).getUint32(ctx.storagePtr, true);
    ctx.storagePtr += 4;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 4; }
    
    return [val, ctx];
  }
  
  
  function _liftFlatU64(ctx) {
    _debugLog('[_liftFlatU64()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length === 0) { throw new Error('expected at least one single i64 argument'); }
      if (typeof ctx.params[0] !== 'bigint') { throw new Error('expected bigint'); }
      // core i64 values arrive as signed BigInts
      val = BigInt.asUintN(64, ctx.params[0]);
      ctx.params = ctx.params.slice(1);
      return [val, ctx];
    }
    
    if (ctx.storageLen !== undefined && ctx.storageLen < 8) {
      throw new Error(`insufficient storage ([${ctx.storageLen}] bytes) for lift (u64 requires 8 bytes)`);
    }
    
    val = new DataView(ctx.memory.buffer).getBigUint64(ctx.storagePtr, true);
    ctx.storagePtr += 8;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 8; }
    
    return [val, ctx];
  }
  
  
  function _liftFlatFloat64(ctx) {
    _debugLog('[_liftFlatFloat64()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length === 0) {
        throw new Error('expected at least one single f64 argument');
      }
      val = ctx.params[0];
      ctx.params = ctx.params.slice(1);
      
      return [val, ctx];
    }
    
    if (ctx.storageLen !== undefined && ctx.storageLen < 8) {
      throw new Error(`insufficient storage ([${ctx.storageLen}] bytes) for lift (f64 requires 8 bytes)`);
    }
    
    val = new DataView(ctx.memory.buffer).getFloat64(ctx.storagePtr, true);
    ctx.storagePtr += 8;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 8; }
    
    return [val, ctx];
  }
  
  
  function _liftFlatStringUTF8(ctx) {
    _debugLog('[_liftFlatStringUTF8()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length < 2) { throw new Error('expected at least two u32 arguments'); }
      let offset = ctx.params[0];
      if (typeof offset === 'bigint') { offset = Number(offset); } else { offset >>>= 0; }
      if (!Number.isSafeInteger(offset)) { throw new Error('invalid offset'); }
      const len = ctx.params[1];
      if (!Number.isSafeInteger(len)) {  throw new Error('invalid len'); }
      val = TEXT_DECODER_UTF8.decode(new DataView(ctx.memory.buffer, offset, len));
      ctx.params = ctx.params.slice(2);
      return [val, ctx];
    }
    
    const rem = ctx.storagePtr % 4;
    if (rem !== 0) { ctx.storagePtr += (4 - rem); }
    
    const dv = new DataView(ctx.memory.buffer);
    const start = dv.getUint32(ctx.storagePtr, true);
    const codeUnits = dv.getUint32(ctx.storagePtr + 4, true);
    
    val = TEXT_DECODER_UTF8.decode(new Uint8Array(ctx.memory.buffer, start, codeUnits));
    
    ctx.storagePtr += 8;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 8; }
    
    return [val, ctx];
  }
  
  function _liftFlatStringUTF16(ctx) {
    _debugLog('[_liftFlatStringUTF16()] args', { ctx });
    let val;
    
    if (ctx.useDirectParams) {
      if (ctx.params.length < 2) { throw new Error('expected at least two u32 arguments'); }
      let offset = ctx.params[0];
      if (typeof offset === 'bigint') { offset = Number(offset); } else { offset >>>= 0; }
      if (!Number.isSafeInteger(offset)) {  throw new Error('invalid offset'); }
      const len = ctx.params[1];
      if (!Number.isSafeInteger(len)) {  throw new Error('invalid len'); }
      val = utf16Decoder.decode(new DataView(ctx.memory.buffer, offset, len * 2));
      ctx.params = ctx.params.slice(2);
      return [val, ctx];
    }
    
    const rem = ctx.storagePtr % 4;
    if (rem !== 0) { ctx.storagePtr += (4 - rem); }
    
    const dv = new DataView(ctx.memory.buffer);
    const start = dv.getUint32(ctx.storagePtr, true);
    const codeUnits = dv.getUint32(ctx.storagePtr + 4, true);
    
    val = utf16Decoder.decode(new DataView(ctx.memory.buffer, start, codeUnits * 2));
    
    ctx.storagePtr += 8;
    if (ctx.storageLen !== undefined) { ctx.storageLen -= 8; }
    
    return [val, ctx];
  }
  
  function _liftFlatStringAny(ctx) {
    switch (ctx.stringEncoding) {
      case 'utf8':
      return _liftFlatStringUTF8(ctx);
      case 'utf16':
      return _liftFlatStringUTF16(ctx);
      default:
      throw new Error(`missing/unrecognized/unsupported string encoding [${ctx.stringEncoding}]`);
    }
  }
  
  function _liftFlatRecord(meta) {
    const { fieldMetas, size32: recordSize32, align32: recordAlign32 } = meta;
    return function _liftFlatRecordInner(ctx) {
      _debugLog('[_liftFlatRecord()] args', { ctx });
      
      const originalPtr = ctx.storagePtr;
      const res = {};
      for (const [key, liftFn, size32, align32] of fieldMetas) {
        let fieldPtr;
        if (ctx.storagePtr !== undefined) {
          const rem = ctx.storagePtr % align32;
          if (rem !== 0) { ctx.storagePtr += align32 - rem; }
          fieldPtr = ctx.storagePtr;
        }
        
        // A field occupies exactly size32 bytes of the record's
        // flat storage. Capture the remaining storage budget before
        // lifting the field and restore it afterwards: a field's own
        // lift fn may repurpose storageLen internally (e.g. a list
        // sets it to the element-buffer length while reading
        // out-of-line data and never restores it), which would
        // otherwise corrupt the budget the next field sees.
        // See https://github.com/bytecodealliance/jco/issues/1585.
        let fieldLen;
        if (ctx.storageLen !== undefined) { fieldLen = ctx.storageLen; }
        
        let [val, newCtx] = liftFn(ctx);
        res[key] = val;
        ctx = newCtx;
        
        if (fieldPtr !== undefined) {
          ctx.storagePtr = Math.max(ctx.storagePtr, fieldPtr + size32);
        }
        if (fieldLen !== undefined) {
          ctx.storageLen = fieldLen - size32;
        }
      }
      
      if (originalPtr !== undefined) {
        ctx.storagePtr = Math.max(ctx.storagePtr, originalPtr + recordSize32);
      }
      
      if (ctx.storagePtr !== undefined) {
        const rem = ctx.storagePtr % recordAlign32;
        if (rem !== 0) { ctx.storagePtr += recordAlign32 - rem; }
      }
      
      return [res, ctx];
    }
  }
  
  const _liftFlatVariantScratch = new DataView(new ArrayBuffer(8));
  
  function _liftFlatVariant(meta) {
    const {
      caseMetas,
      variantSize32,
      variantAlign32,
      variantPayloadOffset32,
      variantFlatCount,
      variantPayloadFlatTypes,
      isEnum,
    } = meta;
    
    return function _liftFlatVariantInner(ctx) {
      _debugLog('[_liftFlatVariant()] args', { ctx });
      const origUseParams = ctx.useDirectParams;
      
      let caseIdx;
      let liftRes;
      const originalPtr = ctx.storagePtr;
      const numCases =  caseMetas.length;
      if (caseMetas.length < 256) {
        liftRes = _liftFlatU8(ctx);
      } else if (numCases >= 256 && numCases < 65536) {
        liftRes = _liftFlatU16(ctx);
      } else if (numCases >= 65536 && numCases < 4_294_967_296) {
        liftRes = _liftFlatU32(ctx);
      } else {
        throw new Error(`unsupported number of variant cases [${numCases}]`);
      }
      caseIdx = liftRes[0];
      ctx = liftRes[1];
      
      const [
      tag,
      liftFn,
      caseSize32,
      caseAlign32,
      caseFlatCount,
      caseFlatTypes,
      ] = caseMetas[caseIdx];
      
      if (variantPayloadOffset32 === undefined) {
        throw new Error('unexpectedly missing payload offset');
      }
      
      if (originalPtr !== undefined) {
        ctx.storagePtr = originalPtr + variantPayloadOffset32;
      }
      
      let val;
      if (liftFn === null) {
        val = { tag };
        // NOTE: here we need to move past the entire object in memory
        // despite moving to the payload which we now know is missing/unnecessary
        if (originalPtr !== undefined) {
          ctx.storagePtr = originalPtr + variantSize32;
        }
      } else {
        // When lifting from direct params, the payload arrives as the
        // *join* of all case flat representations: each slot whose
        // joined core type differs from the selected case's core type
        // must be reinterpreted before the payload lift
        // (see CanonicalABI `lift_flat_variant`)
        if (ctx.useDirectParams) {
          if (!variantPayloadFlatTypes || !caseFlatTypes) {
            throw new Error('missing variant flat type metadata during direct-param lift');
          }
          const scratch = _liftFlatVariantScratch;
          for (let i = 0; i < caseFlatTypes.length; i++) {
            const have = variantPayloadFlatTypes[i];
            const want = caseFlatTypes[i];
            if (have === want) { continue; }
            const val = ctx.params[i];
            if (have === 'i64' && want === 'i32') {
              ctx.params[i] = Number(BigInt.asIntN(32, val));
            } else if (have === 'i64' && want === 'f32') {
              scratch.setInt32(0, Number(BigInt.asIntN(32, val)), true);
              ctx.params[i] = scratch.getFloat32(0, true);
            } else if (have === 'i64' && want === 'f64') {
              scratch.setBigInt64(0, val, true);
              ctx.params[i] = scratch.getFloat64(0, true);
            } else if (have === 'i32' && want === 'f32') {
              scratch.setInt32(0, val, true);
              ctx.params[i] = scratch.getFloat32(0, true);
            } else {
              throw new Error(`invalid variant payload coercion [${have}] -> [${want}]`);
            }
          }
        }
        
        const [newVal, newCtx] = liftFn(ctx);
        val = { tag, val: newVal };
        ctx = newCtx;
      }
      
      if (origUseParams) {
        if (variantFlatCount === undefined || variantFlatCount === null) {
          _debugLog('[_liftFlatVariant()] variant with unknown flat count', { ctx, meta });
          throw new Error('cannot lift variant with unknown flat count');
        }
        if (caseFlatCount === undefined || caseFlatCount === null) {
          _debugLog('[_liftFlatVariant()] case with unknown flat count', { ctx, meta, case: meta.caseMetas[caseIdx] });
          throw new Error('cannot lift case with unknown flat count');
        }
        // NOTE: enums can be tightly packed and do not have a descriminant
        const remainingPayloadParams = variantFlatCount - caseFlatCount - (isEnum ? 0 : 1);
        if (remainingPayloadParams < 0) {
          throw new Error(`invalid variant flat count metadata`);
        }
        if (ctx.params.length < remainingPayloadParams) {
          throw new Error(`expected at least [${remainingPayloadParams}] remaining variant payload params, but got [${ctx.params.length}]`);
        }
        ctx.params = ctx.params.slice(remainingPayloadParams);
      }
      
      if (ctx.storagePtr !== undefined) {
        const rem = ctx.storagePtr % variantAlign32;
        if (rem !== 0) { ctx.storagePtr += variantAlign32 - rem; }
      }
      
      return [val, ctx];
    }
  }
  
  function _liftFlatList(meta) {
    const { elemLiftFn, elemSize32, elemAlign32, knownLen, typedArray } = meta;
    
    const listValue =
    typedArray === undefined
    ? values => values
    : values => new typedArray(values);
    
    const readValuesAndReset = (ctx, originalPtr, originalLen, dataPtr, len) => {
      if (
      dataPtr < 0 || len < 0 ||
      (elemSize32 !== 0 && len > Math.floor(((1 << 28) - 1) / elemSize32)) ||
      dataPtr > ctx.memory.buffer.byteLength ||
      (elemSize32 !== 0 && len > Math.floor((ctx.memory.buffer.byteLength - dataPtr) / elemSize32))
      ) {
        throw new WebAssemblyRuntimeError('wasm trap: out of bounds memory access');
      }
      if (dataPtr % elemAlign32 !== 0) {
        throw new TypeError(`list pointer [${dataPtr}] is not aligned to ${elemAlign32}`);
      }
      ctx.storagePtr = dataPtr;
      const val = [];
      for (var i = 0; i < len; i++) {
        const elemPtr = dataPtr + i * elemSize32;
        ctx.storagePtr = elemPtr;
        const [res, nextCtx] = elemLiftFn(ctx);
        val.push(res);
        ctx = nextCtx;
        
        ctx.storagePtr = Math.max(ctx.storagePtr, elemPtr + elemSize32);
      }
      if (originalPtr !== null) { ctx.storagePtr = originalPtr; }
      if (originalLen !== null) { ctx.storageLen = originalLen; }
      return [listValue(val), ctx];
    };
    
    return function _liftFlatListInner(ctx) {
      _debugLog('[_liftFlatList()] args', { ctx });
      
      let liftResults;
      if (knownLen !== undefined) { // list with known length
      if (ctx.useDirectParams) {
        _debugLog('memory unexpectedly missing while lifting unknown length list', { ctx });
        liftResults = [listValue(ctx.params.slice(0, knownLen)), ctx];
        ctx.params = ctx.params.slice(knownLen);
      } else { // indirect params
      if (ctx.memory === null) {
        _debugLog('memory unexpectedly missing while lifting known length list', { knownLen, ctx });
        throw new Error(`memory missing while lifting known length (${knownLen}) list`);
      }
      
      const originalLen = ctx.storageLen;
      const originalPtr = ctx.storagePtr;
      
      ctx.storageLen = knownLen * elemSize32;
      liftResults = readValuesAndReset(ctx, null, originalLen, ctx.storagePtr, knownLen);
    }
    
  } else { // unknown length list
  
  if (ctx.useDirectParams) {
    // unknown length list ptr w/ direct params
    const dataPtr = ctx.params[0] >>> 0;
    const len = ctx.params[1];
    ctx.params = ctx.params.slice(2);
    
    ctx.useDirectParams = false;
    const originalPtr = ctx.storagePtr;
    const originalLen = ctx.storageLen;
    ctx.storageLen = len * elemSize32;
    
    liftResults = readValuesAndReset(ctx, originalPtr, originalLen, dataPtr, len);
    
    ctx.useDirectParams = true;
  } else {
    // unknown length list ptr w/ in-memory params
    const originalLen = ctx.storageLen;
    ctx.storageLen = 8;
    
    const dataPtrLiftRes = _liftFlatU32(ctx);
    const dataPtr = dataPtrLiftRes[0];
    ctx = dataPtrLiftRes[1];
    
    const lenLiftRes = _liftFlatU32(ctx);
    const len = lenLiftRes[0];
    ctx = lenLiftRes[1];
    
    const originalPtr = ctx.storagePtr;
    ctx.storagePtr = dataPtr;
    
    ctx.storageLen = len * elemSize32;
    liftResults = readValuesAndReset(ctx, originalPtr, originalLen, dataPtr, len);
  }
}

return liftResults;
}
}

function _liftFlatTuple(meta) {
  const { elemLiftFns, size32: tupleSize32, align32: tupleAlign32 } = meta;
  return function _liftFlatTupleInner(ctx) {
    _debugLog('[_liftFlatTuple()] args', { ctx });
    
    const originalPtr = ctx.storagePtr;
    const val = [];
    for (const [ liftFn, size32, align32 ]  of elemLiftFns) {
      let elemPtr;
      if (ctx.storagePtr !== undefined) {
        const rem = ctx.storagePtr % align32;
        if (rem !== 0) { ctx.storagePtr += align32 - rem; }
        elemPtr = ctx.storagePtr;
      }
      
      // As in _liftFlatRecord: an element occupies exactly size32
      // bytes of the tuple's flat storage, so capture and restore
      // the storage budget around the element lift to stop a
      // field's internal storageLen use (e.g. lists) leaking into
      // the next element.
      // See https://github.com/bytecodealliance/jco/issues/1585.
      let elemLen;
      if (ctx.storageLen !== undefined) { elemLen = ctx.storageLen; }
      
      const [newValue, newCtx] = liftFn(ctx);
      val.push(newValue);
      ctx = newCtx;
      
      if (elemPtr !== undefined) {
        ctx.storagePtr = Math.max(ctx.storagePtr, elemPtr + size32);
      }
      if (elemLen !== undefined) {
        ctx.storageLen = elemLen - size32;
      }
    }
    
    if (originalPtr !== undefined) {
      ctx.storagePtr = Math.max(ctx.storagePtr, originalPtr + tupleSize32);
    }
    
    if (ctx.storagePtr !== undefined) {
      const rem = ctx.storagePtr % tupleAlign32;
      if (rem !== 0) { ctx.storagePtr += tupleAlign32 - rem; }
    }
    
    return [val, ctx];
  }
}

function _liftFlatEnum(meta) {
  meta.isEnum = true;
  const f = _liftFlatVariant(meta);
  return function _liftFlatEnumInner(ctx) {
    _debugLog('[_liftFlatEnum()] args', { ctx });
    const res = f(ctx);
    res[0] = res[0].tag;
    return res;
  }
}

function _liftFlatOption(meta) {
  const { payloadMaybeNull } = meta;
  const f = _liftFlatVariant(meta);
  return function _liftFlatOptionInner(ctx) {
    _debugLog('[_liftFlatOption()] args', { ctx });
    const res = f(ctx);
    if (!payloadMaybeNull) {
      res[0] = res[0].tag === 'none' ? undefined : res[0].val;
    }
    return res;
  }
}

function _liftFlatResult(meta) {
  const f = _liftFlatVariant(meta);
  return function _liftFlatResultInner(ctx) {
    _debugLog('[_liftFlatResult()] args', { ctx });
    const res = f(ctx);
    if (!('val' in res[0])) { res[0].val = undefined; }
    return res;
  }
}

function _liftFlatBorrow(componentTableIdx, size, memory, vals, storagePtr, storageLen) {
  _debugLog('[_liftFlatBorrow()] args', { size, memory, vals, storagePtr, storageLen });
  throw new Error('flat lift for borrowed resources is not supported!');
}


function _lowerFlatBool(ctx) {
  _debugLog('[_lowerFlatBool()] args', { ctx });
  
  if (!ctx.memory) { throw new Error("missing memory for lower"); }
  if (ctx.vals.length !== 1) {
    throw new Error(`unexpected number [${ctx.vals.length}] of vals (expected 1)`);
  }
  
  
  new DataView(ctx.memory.buffer).setUint8(ctx.storagePtr, ctx.vals[0] ? 1 : 0);
  
  ctx.storagePtr += 1;
}

function _lowerFlatU8(ctx) {
  _debugLog('[_lowerFlatU8()] args', ctx);
  
  if (ctx.vals.length !== 1) {
    throw new Error(`unexpected number [${ctx.vals.length}] of vals (expected 1)`);
  }
  
  
  
  if (!ctx.memory) { throw new Error("missing memory for lower"); }
  new DataView(ctx.memory.buffer).setUint8(ctx.storagePtr, ctx.vals[0]);
  
  ctx.storagePtr += 1;
}

function _lowerFlatU16(ctx) {
  _debugLog('[_lowerFlatU16()] args', { ctx });
  
  if (!ctx.memory) { throw new Error("missing memory for lower"); }
  if (ctx.vals.length !== 1) {
    throw new Error(`unexpected number [${ctx.vals.length}] of vals (expected 1)`);
  }
  
  const rem = ctx.storagePtr % 2;
  if (rem !== 0) { ctx.storagePtr += (2 - rem); }
  
  
  new DataView(ctx.memory.buffer).setUint16(ctx.storagePtr, ctx.vals[0], true);
  
  ctx.storagePtr += 2;
}

function _lowerFlatU32(ctx) {
  _debugLog('[_lowerFlatU32()] args', { ctx });
  
  if (ctx.vals.length !== 1) {
    throw new Error(`expected single value to lower, got [${ctx.vals.length}]`);
  }
  
  const rem = ctx.storagePtr % 4;
  if (rem !== 0) { ctx.storagePtr += (4 - rem); }
  
  
  new DataView(ctx.memory.buffer).setUint32(ctx.storagePtr, ctx.vals[0], true);
  
  ctx.storagePtr += 4;
}

function _lowerFlatS64(ctx) {
  _debugLog('[_lowerFlatS64()] args', { ctx });
  
  if (ctx.vals.length !== 1) { throw new Error('unexpected number of vals'); }
  
  const rem = ctx.storagePtr % 8;
  if (rem !== 0) { ctx.storagePtr += (8 - rem); }
  
  
  new DataView(ctx.memory.buffer).setBigInt64(ctx.storagePtr, ctx.vals[0], true);
  
  
  ctx.storagePtr += 8;
}

function _lowerFlatU64(ctx) {
  _debugLog('[_lowerFlatU64()] args', { ctx });
  
  if (ctx.vals.length !== 1) { throw new Error('unexpected number of vals'); }
  
  const rem = ctx.storagePtr % 8;
  if (rem !== 0) { ctx.storagePtr += (8 - rem); }
  
  
  new DataView(ctx.memory.buffer).setBigUint64(ctx.storagePtr, ctx.vals[0], true);
  
  ctx.storagePtr += 8;
}

function _lowerFlatFloat64(ctx) {
  _debugLog('[_lowerFlatFloat64()] args', { ctx });
  
  if (ctx.vals.length !== 1) { throw new Error('unexpected number of vals'); }
  
  const rem = ctx.storagePtr % 8;
  if (rem !== 0) { ctx.storagePtr += (8 - rem); }
  
  
  new DataView(ctx.memory.buffer).setFloat64(ctx.storagePtr, ctx.vals[0], true);
  
  ctx.storagePtr += 8;
}

function _lowerFlatStringUTF8(ctx) {
  _debugLog('[_lowerFlatStringUTF8()] args', ctx);
  if (!ctx.realloc) { throw new Error('missing realloc during flat string lower'); }
  
  const { ptr, len } = _utf8AllocateAndEncode(ctx.vals[0], ctx.realloc, ctx.memory);
  
  const view = new DataView(ctx.memory.buffer);
  view.setUint32(ctx.storagePtr, ptr, true);
  view.setUint32(ctx.storagePtr + 4, len, true);
  
  ctx.storagePtr += 8;
}

function _lowerFlatStringUTF16(ctx) {
  _debugLog('[_lowerFlatStringUTF16()] args', { ctx });
  if (!ctx.realloc) { throw new Error('missing realloc during flat string lower'); }
  
  const { ptr, len } = _utf16AllocateAndEncode(ctx.vals[0], ctx.realloc, ctx.memory);
  
  const view = new DataView(ctx.memory.buffer);
  view.setUint32(ctx.storagePtr, ptr, true);
  view.setUint32(ctx.storagePtr + 4, len, true);
  
  ctx.storagePtr += 8;
}

function _lowerFlatStringAny(ctx) {
  switch (ctx.stringEncoding) {
    case 'utf8':
    return _lowerFlatStringUTF8(ctx);
    case 'utf16':
    return _lowerFlatStringUTF16(ctx);
    default:
    throw new Error(`missing/unrecognized/unsupported string encoding [${ctx.stringEncoding}]`);
  }
}

function _lowerFlatRecord(meta) {
  const { fieldMetas, size32: recordSize32, align32: recordAlign32 } = meta;
  return function _lowerFlatRecordInner(ctx) {
    _debugLog('[_lowerFlatRecord()] args', { ctx });
    
    const originalPtr = ctx.storagePtr;
    const r = ctx.vals[0];
    for (const [tag, lowerFn, size32, align32 ] of fieldMetas) {
      const rem = ctx.storagePtr % align32;
      if (rem !== 0) { ctx.storagePtr += align32 - rem; }
      
      const fieldPtr = ctx.storagePtr;
      ctx.vals = [r[tag]];
      lowerFn(ctx);
      
      ctx.storagePtr = Math.max(ctx.storagePtr, fieldPtr + size32);
    }
    
    ctx.storagePtr = Math.max(ctx.storagePtr, originalPtr + recordSize32);
    
    const rem = ctx.storagePtr % recordAlign32;
    if (rem !== 0) {
      ctx.storagePtr += recordAlign32 - rem;
    }
  }
}

function _lowerFlatVariant(meta) {
  const { variantSize32, variantAlign32, variantPayloadOffset32, caseMetas } = meta;
  
  let caseLookup = {};
  for (const [idx, meta] of caseMetas.entries()) {
    let tag = meta[0];
    caseLookup[tag] = { discriminant: idx, meta };
  }
  
  return function _lowerFlatVariantInner(ctx) {
    _debugLog('[_lowerFlatVariant()] args', { ctx });
    
    const { tag, val } = ctx.vals[0];
    const variantCase = caseLookup[tag];
    if (!variantCase) {
      throw new Error(`missing tag [${tag}] (valid tags: ${Object.keys(caseLookup)})`);
    }
    
    const [ _tag, lowerFn, caseSize32, caseAlign32, caseFlatCount ] = variantCase.meta;
    
    const originalPtr = ctx.storagePtr;
    ctx.vals = [variantCase.discriminant];
    let discLowerRes;
    if (caseMetas.length < 256) {
      discLowerRes = _lowerFlatU8(ctx);
    } else if (caseMetas.length >= 256 && caseMetas.length < 65536) {
      discLowerRes = _lowerFlatU16(ctx);
    } else if (caseMetas.length >= 65536 && caseMetas.length < 4_294_967_296) {
      discLowerRes = _lowerFlatU32(ctx);
    } else {
      throw new Error(`unsupported number of cases [${caseMetas.length}]`);
    }
    
    const payloadOffsetPtr = originalPtr + variantPayloadOffset32;
    ctx.storagePtr = payloadOffsetPtr;
    ctx.vals = [val];
    if (lowerFn) { lowerFn(ctx); }
    
    ctx.storagePtr = Math.max(ctx.storagePtr, originalPtr + variantSize32);
    
    const rem = ctx.storagePtr % variantAlign32;
    if (rem !== 0) { ctx.storagePtr += variantAlign32 - rem; }
  }
}

function _lowerFlatList(meta) {
  const {
    elemLowerFn,
    knownLen,
    size32,
    align32,
    elemSize32,
    elemAlign32,
  } = meta;
  
  if (!elemLowerFn) { throw new TypeError("missing/invalid element lower fn for list"); }
  
  return function _lowerFlatListInner(ctx) {
    _debugLog('[_lowerFlatList()] args', { ctx });
    
    if (ctx.useDirectParams) {
      if (ctx.params.length < 2) { throw new Error('insufficient params left to lower list'); }
      const storagePtr = ctx.params[0] >>> 0;
      const elemCount = ctx.params[1];
      ctx.params = ctx.params.slice(2);
      
      const list = ctx.vals[0];
      if (!list) { throw new Error("missing direct param value"); }
      
      const lowerCtx = {
        storagePtr,
        memory: ctx.memory,
        stringEncoding: ctx.stringEncoding,
      };
      for (let idx = 0; idx < list.length; idx++) {
        const elemPtr = storagePtr + idx * elemSize32;
        lowerCtx.storagePtr = elemPtr;
        lowerCtx.vals = list.slice(idx, idx+1);
        elemLowerFn(lowerCtx);
        lowerCtx.storagePtr = Math.max(lowerCtx.storagePtr, elemPtr + elemSize32);
      }
      ctx.storagePtr = lowerCtx.storagePtr;
      
      // TODO: implement parma-only known-length processing
      
      return;
    }
    
    // TODO(fix): is it possible to get a vals that are a addr and length here from
    // a component lower?
    
    const elems = ctx.vals[0];
    if (knownLen === undefined) {
      // unknown length
      if (!ctx.realloc) { throw new Error('missing realloc during flat string lower'); }
      const dataPtr = ctx.realloc(0, 0, elemAlign32, elemSize32 * elems.length);
      
      ctx.vals[0] = dataPtr;
      _lowerFlatU32(ctx);
      
      ctx.vals[0] = elems.length;
      _lowerFlatU32(ctx);
      
      const origPtr = ctx.storagePtr;
      ctx.storagePtr = dataPtr;
      
      for (const [idx, elem] of elems.entries()) {
        const elemPtr = dataPtr + idx * elemSize32;
        ctx.storagePtr = elemPtr;
        ctx.vals = [elem];
        elemLowerFn(ctx);
        ctx.storagePtr = Math.max(ctx.storagePtr, elemPtr + elemSize32);
      }
      
      ctx.storagePtr = origPtr;
      
    } else {
      // known length
      
      if (elems.length !== knownLen) {
        throw new TypeError(`invalid list input of length [${elems.length}], must be length [${knownLen}]`);
      }
      
      const originalPtr = ctx.storagePtr;
      for (const [idx, elem] of elems.entries()) {
        const elemPtr = originalPtr + idx * elemSize32;
        ctx.storagePtr = elemPtr;
        ctx.vals = [elem];
        elemLowerFn(ctx);
        ctx.storagePtr = Math.max(ctx.storagePtr, elemPtr + elemSize32);
      }
    }
    
    // TODO(fix): special case for u8/u16/etc, we can do a direct copy
    
    const totalSizeBytes = elems.length * size32;
    if (ctx.storageLen !== undefined && totalSizeBytes > ctx.storageLen) {
      throw new Error('not enough storage remaining for list flat lower');
    }
  }
}

function _lowerFlatTuple(meta) {
  const { elemLowerMetas, size32: tupleSize32, align32: tupleAlign32 } = meta;
  return function _lowerFlatTupleInner(ctx) {
    _debugLog('[_lowerFlatTuple()] args', { ctx });
    const originalPtr = ctx.storagePtr;
    const tuple = ctx.vals[0];
    for (const [idx, [ lowerFn, size32, align32 ]]  of elemLowerMetas.entries()) {
      const rem = ctx.storagePtr % align32;
      if (rem !== 0) { ctx.storagePtr += align32 - rem; }
      
      const elemPtr = ctx.storagePtr;
      ctx.vals = [tuple[idx]];
      lowerFn(ctx);
      ctx.storagePtr = Math.max(ctx.storagePtr, elemPtr + size32);
    }
    
    ctx.storagePtr = Math.max(ctx.storagePtr, originalPtr + tupleSize32);
    
    const rem = ctx.storagePtr % tupleAlign32;
    if (rem !== 0) {
      ctx.storagePtr += tupleAlign32 - rem;
    }
  }
}

function _lowerFlatEnum(meta) {
  const f = _lowerFlatVariant(meta);
  return function _lowerFlatEnumInner(ctx) {
    _debugLog('[_lowerFlatEnum()] args', { ctx });
    
    const v = ctx.vals[0];
    const isNotEnumObject = typeof v !== 'object'
    || Object.keys(v).length !== 2
    || !('tag' in v);
    if (isNotEnumObject) {
      ctx.vals[0] = { tag: v };
    }
    
    f(ctx);
  }
}

function _lowerFlatOption(meta) {
  const { payloadMaybeNull } = meta;
  const f = _lowerFlatVariant(meta);
  return function _lowerFlatOptionInner(ctx) {
    _debugLog('[_lowerFlatOption()] args', { ctx });
    
    const v = ctx.vals[0];
    if (v === null || v === undefined) {
      ctx.vals[0] = { tag: 'none' };
    } else if (payloadMaybeNull) {
      const isNotOptionObject = typeof v !== 'object'
      || Object.keys(v).length !== 2
      || !('tag' in v)
      || !(v.tag === 'some' || v.tag === 'none')
      || !('val' in v);
      if (isNotOptionObject) {
        ctx.vals[0] = { tag: 'some', val: v };
      }
    } else {
      ctx.vals[0] = { tag: 'some', val: v };
    }
    
    f(ctx);
  }
}

function _lowerFlatResult(meta) {
  const f = _lowerFlatVariant(meta);
  return function _lowerFlatResultInner(ctx) {
    _debugLog('[_lowerFlatResult()] args', { ctx });
    
    const v = ctx.vals[0];
    const isNotResultObject = typeof v !== 'object'
    || Object.keys(v).length !== 2
    || !('tag' in v)
    || !('ok' === v.tag || 'err' === v.tag)
    || !('val' in v);
    if (isNotResultObject) {
      ctx.vals[0] = { tag: 'ok', val: v };
    }
    
    f(ctx);
  };
}

function _lowerFlatOwn(meta) {
  const { lowerFn, componentIdx, tableIdx } = meta;
  
  return function _lowerFlatOwnInner(ctx) {
    _debugLog('[_lowerFlatOwn()] args', { ctx });
    const { createFn } = ctx;
    
    if (ctx.componentIdx !== componentIdx) {
      throw new Error(`component index mismatch (expected [${componentIdx}], lift called from [${ctx.componentIdx}])`);
    }
    
    const obj = ctx.vals[0];
    if (obj === undefined || obj === null) { throw new Error('missing resource'); }
    const handle = ctx.lowerResource
    ? ctx.lowerResource(obj, tableIdx)
    : lowerFn(obj);
    
    ctx.vals[0] = handle;
    _lowerFlatU32(ctx);
  };
}

function _trackHostOperation(operation) {
  const result = operation();
  if (result === null ||
  (typeof result !== 'object' && typeof result !== 'function') ||
  typeof result.then !== 'function') {
    return result;
  }
  
  STORE_ASYNC_STATE.pendingHostOperations++;
  const tracked = Promise.resolve(result).finally(() => {
    STORE_ASYNC_STATE.pendingHostOperations--;
    if (STORE_ASYNC_STATE.pendingHostOperations < 0) {
      throw new Error('negative pending host operation count');
    }
    for (const state of ASYNC_STATE.values()) { state.runTickLoop(); }
    _checkForDeadlock();
  });
  
  // Forward disposal to the host's value, so it is notified if a guest
  // discards the value (e.g. a future) produced from this operation
  for (const sym of [Symbol.asyncDispose, symbolDispose]) {
    if (typeof sym === 'symbol' && typeof result[sym] === 'function') {
      tracked[sym] = () => result[sym]();
    }
  }
  
  return tracked;
}

function _guardMayLeave(componentIdx, fn) {
  return function (...args) {
    _checkMayLeave(componentIdx);
    return fn.apply(this, args);
  };
}

function _recordTrap(componentIdx, err, convertsRangeErrors = false) {
  // A built-in reading or writing guest memory past its end fails with a
  // DataView RangeError: that is the Canonical ABI's out-of-bounds trap.
  if (convertsRangeErrors && err instanceof RangeError) {
    err = new WebAssemblyRuntimeError('out of bounds memory access');
  }
  if (err instanceof WebAssemblyRuntimeError) {
    // (a trampoline without a static instance records against the
    // component whose guest code is running)
    const idx = componentIdx ?? CURRENT_TASK_META.current?.componentIdx;
    if (idx !== undefined && idx !== null) {
      getOrCreateAsyncState(idx).markTrapped(err);
    }
  }
  return err;
}

function _guardTrap(componentIdx, fn, convertsRangeErrors = false) {
  return function (...args) {
    try {
      return fn.apply(this, args);
    } catch (err) {
      throw _recordTrap(componentIdx, err, convertsRangeErrors);
    }
  };
}

const isNode = typeof process !== 'undefined' && process.versions && process.versions.node;
let _fs;
async function fetchCompile (url) {
  if (isNode) {
    _fs = _fs || await import('node:fs/promises');
    return WebAssembly.compile(await _fs.readFile(url));
  }
  return fetch(url).then(WebAssembly.compileStreaming);
}

const symbolCabiDispose = Symbol.for('cabiDispose');

const symbolCabiLower = Symbol.for('cabiLower');

const symbolRscHandle = Symbol('handle');

const symbolRscRep = Symbol.for('cabiRep');

const HANDLE_TABLES= [];


class ComponentError extends Error {
  constructor (value) {
    const enumerable = typeof value !== 'string';
    super(enumerable ? `${String(value)} (see error.payload)` : value);
    Object.defineProperty(this, 'payload', { value, enumerable });
  }
}

const hasOwnProperty = Object.prototype.hasOwnProperty;

function getErrorPayload(e) {
  if (e && hasOwnProperty.call(e, 'payload')) return e.payload;
  if (e instanceof Error) throw e;
  return e;
}

function _suspendingImport(componentIdx, fn, syncOnly = false, switchesTask = false, convertsRangeErrors = true) {
  return function (...args) {
    _checkMayLeave(componentIdx);
    const saved = CURRENT_TASK_META[componentIdx] ?? null;
    
    const savedTask = saved
    ? getCurrentTask(saved.componentIdx, saved.taskID)?.task
    : null;
    const mayBlock = savedTask
    ? (savedTask?.mayBlock() ?? (CURRENT_TASK_MAY_BLOCK.value !== 0))
    : false;
    if (!saved && !mayBlock) {
      throw new WebAssemblyRuntimeError('cannot block a synchronous task before returning');
    }
    
    if (syncOnly || !mayBlock) {
      let result;
      try {
        result = fn.apply(null, args);
      } catch (err) {
        CURRENT_TASK_META[componentIdx] = saved;
        if (!switchesTask) { CURRENT_TASK_META.current = saved; }
        // A trap is recorded before it propagates: nothing else in
        // the store may run after it, not even a queued call.
        throw _recordTrap(componentIdx, err, convertsRangeErrors);
      }
      
      CURRENT_TASK_META[componentIdx] = saved;
      if (!switchesTask) { CURRENT_TASK_META.current = saved; }
      
      if (result !== null &&
      (typeof result === 'object' || typeof result === 'function') &&
      typeof result.then === 'function') {
        // The helper may already have returned a rejected promise.
        // Mark it handled before replacing it with the canonical
        // synchronous-task trap.
        Promise.resolve(result).catch(() => {});
        throw new WebAssemblyRuntimeError('cannot block a synchronous task before returning');
      }
      return result;
    }
    
    return (async () => {
      try {
        const result = await fn.apply(null, args);
        // The instance trapped while this stack was suspended: it
        // must not resume into guest code (Canonical ABI).
        getOrCreateAsyncState(componentIdx).throwIfInterrupted();
        return result;
      } catch (err) {
        throw _recordTrap(componentIdx, err, convertsRangeErrors);
      } finally {
        CURRENT_TASK_META[componentIdx] = saved;
        if (!switchesTask) { CURRENT_TASK_META.current = saved; }
      }
    })();
  };
}


if (!getCoreModule) getCoreModule = (name) => fetchCompile(new URL(`./${name}`, import.meta.url));
const module0 = getCoreModule('semio_hub_remodel_component.core.wasm.gz.bin');
const module1 = getCoreModule('semio_hub_remodel_component.core2.wasm.gz.bin');
const module2 = getCoreModule('semio_hub_remodel_component.core3.wasm.gz.bin');

const { actorExecutionClockUs, log, nowMs, offloadCapacity, offloadPoll, offloadSubmit, operationAllocation, operationBegin, operationClockUs, operationFinish, operationProgress, operationReserveReturn, reportFault } = imports['./🟨️.js'];

if (actorExecutionClockUs=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'actorExecutionClockUs', was 'actorExecutionClockUs' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (log=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'log', was 'log' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (nowMs=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'nowMs', was 'nowMs' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (offloadCapacity=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'offloadCapacity', was 'offloadCapacity' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (offloadPoll=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'offloadPoll', was 'offloadPoll' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (offloadSubmit=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'offloadSubmit', was 'offloadSubmit' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (operationAllocation=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'operationAllocation', was 'operationAllocation' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (operationBegin=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'operationBegin', was 'operationBegin' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (operationClockUs=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'operationClockUs', was 'operationClockUs' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (operationFinish=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'operationFinish', was 'operationFinish' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (operationProgress=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'operationProgress', was 'operationProgress' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (operationReserveReturn=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'operationReserveReturn', was 'operationReserveReturn' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (reportFault=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'reportFault', was 'reportFault' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getEnvironment } = imports['wasi:cli/environment'];

if (getEnvironment=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getEnvironment', was 'getEnvironment' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { exit } = imports['wasi:cli/exit'];

if (exit=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'exit', was 'exit' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getStderr } = imports['wasi:cli/stderr'];

if (getStderr=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getStderr', was 'getStderr' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getStdin } = imports['wasi:cli/stdin'];

if (getStdin=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getStdin', was 'getStdin' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getStdout } = imports['wasi:cli/stdout'];

if (getStdout=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getStdout', was 'getStdout' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { TerminalInput } = imports['wasi:cli/terminal-input'];

if (TerminalInput=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'TerminalInput', was 'TerminalInput' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { TerminalOutput } = imports['wasi:cli/terminal-output'];

if (TerminalOutput=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'TerminalOutput', was 'TerminalOutput' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getTerminalStderr } = imports['wasi:cli/terminal-stderr'];

if (getTerminalStderr=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getTerminalStderr', was 'getTerminalStderr' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getTerminalStdin } = imports['wasi:cli/terminal-stdin'];

if (getTerminalStdin=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getTerminalStdin', was 'getTerminalStdin' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getTerminalStdout } = imports['wasi:cli/terminal-stdout'];

if (getTerminalStdout=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getTerminalStdout', was 'getTerminalStdout' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { now, subscribeDuration } = imports['wasi:clocks/monotonic-clock'];

if (now=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'now', was 'now' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (subscribeDuration=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'subscribeDuration', was 'subscribeDuration' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { now: now$1 } = imports['wasi:clocks/wall-clock'];

if (now$1=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'now$1', was 'now' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { Error: Error$1 } = imports['wasi:io/error'];

if (Error$1=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'Error$1', was 'Error' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { Pollable, poll } = imports['wasi:io/poll'];

if (Pollable=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'Pollable', was 'Pollable' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (poll=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'poll', was 'poll' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { InputStream, OutputStream } = imports['wasi:io/streams'];

if (InputStream=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'InputStream', was 'InputStream' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}


if (OutputStream=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'OutputStream', was 'OutputStream' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { insecureSeed } = imports['wasi:random/insecure-seed'];

if (insecureSeed=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'insecureSeed', was 'insecureSeed' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

const { getRandomU64 } = imports['wasi:random/random'];

if (getRandomU64=== undefined) {
  const err = new Error("unexpectedly undefined instance import 'getRandomU64', was 'getRandomU64' available at instantiation?");
  console.error("ERROR:", err.toString());
  throw err;
}

let gen= (function* _initGenerator () {
  const instanceFlags0 = new WebAssembly.Global({ value: "i32", mutable: true }, 1);
  INSTANCE_FLAGS.set(0, instanceFlags0);
  let exports0;
  
  const _trampoline1 = async function(arg0, arg1, arg2) {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-progress"] [Instruction::CallInterface] (async, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: true,
        entryFnName: 'operationProgress',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    
    const started = await task.enter({ isHost: hostProvided });
    if (!started) {
      _debugLog('[Instruction::CallInterface] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    
    let ret;
    
    
    try {
      ret = await  _withGlobalCurrentTaskMetaAsync({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => {
          const hostRet = operationProgress(BigInt.asUintN(64, BigInt(arg0)), BigInt.asUintN(64, BigInt(arg1)), BigInt.asUintN(64, BigInt(arg2)));
          subtask?.setHostPendingResult(hostRet);
          return hostRet;
        }),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during async call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      return task.completionPromise();
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-progress"][Instruction::AsyncTaskReturn]', {
      funcName: '[task-return]operation-progress',
      paramCount: 1,
      componentIdx: 0,
      postReturn: false,
      hostProvided,
    });
    
    if (hostProvided) {
      _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
        task: task.id(),
        subtask: subtask?.id(),
        result: ret,
      })
      task.resolve([ret]);
      task.exit();
      return ret;
    }
    
    // An async lift without a callback (stackful) is done when its core
    // function returns, but that function returns no values: the result
    // comes only from `task.return`, and returning without having called
    // it traps (`task.exit()` throws in that case).
    if (!task.hasCallback()) {
      if (!task.isResolvedState() && ret !== undefined) {
        // (legacy: a core function that returns its result directly)
        
        task.resolve([ret]);
        task.exit();
        return ret;
      }
      task.exit();
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    }
    
    const componentState = getOrCreateAsyncState(0);
    if (!componentState) { throw new Error('failed to lookup current component state'); }
    
    queueMicrotask(async (resolve, reject) => {
      try {
        _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
          fnName: '[task-return]operation-progress',
          componentInstanceIdx: 0,
          taskID: task.id(),
        });
        await _driverLoop({
          componentInstanceIdx: 0,
          componentState,
          task,
          fnName: '[task-return]operation-progress',
          isAsync: true,
          callbackResult: ret,
        });
      } catch (err) {
        _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
      }
    });
    
    let taskRes = await task.completionPromise();
    if (task.getErrHandling() === 'throw-result-err') {
      if (typeof taskRes !== 'object') {
        return taskRes;
      }
      if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
      if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
    }
    
    return taskRes;
    
  }
  _trampoline1.fnName = 'semio:framework/pure@1.0.0#operationProgress';
  
  const _trampoline2 = function() {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="offload-capacity"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'offloadCapacity',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => offloadCapacity()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="offload-capacity"][Instruction::Return]', {
      funcName: 'offload-capacity',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([toUint32(ret)]);
    task.exit();
    return toUint32(ret);
  }
  _trampoline2.fnName = 'semio:framework/pure@1.0.0#offloadCapacity';
  
  const _trampoline3 = async function(arg0) {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-finish"] [Instruction::CallInterface] (async, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: true,
        entryFnName: 'operationFinish',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    
    const started = await task.enter({ isHost: hostProvided });
    if (!started) {
      _debugLog('[Instruction::CallInterface] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    
    let ret;
    
    
    try {
      ret = await  _withGlobalCurrentTaskMetaAsync({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => {
          const hostRet = operationFinish(BigInt.asUintN(64, BigInt(arg0)));
          subtask?.setHostPendingResult(hostRet);
          return hostRet;
        }),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during async call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      return task.completionPromise();
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-finish"][Instruction::AsyncTaskReturn]', {
      funcName: '[task-return]operation-finish',
      paramCount: 1,
      componentIdx: 0,
      postReturn: false,
      hostProvided,
    });
    
    if (hostProvided) {
      _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
        task: task.id(),
        subtask: subtask?.id(),
        result: ret,
      })
      task.resolve([ret]);
      task.exit();
      return ret;
    }
    
    // An async lift without a callback (stackful) is done when its core
    // function returns, but that function returns no values: the result
    // comes only from `task.return`, and returning without having called
    // it traps (`task.exit()` throws in that case).
    if (!task.hasCallback()) {
      if (!task.isResolvedState() && ret !== undefined) {
        // (legacy: a core function that returns its result directly)
        
        task.resolve([ret]);
        task.exit();
        return ret;
      }
      task.exit();
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    }
    
    const componentState = getOrCreateAsyncState(0);
    if (!componentState) { throw new Error('failed to lookup current component state'); }
    
    queueMicrotask(async (resolve, reject) => {
      try {
        _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
          fnName: '[task-return]operation-finish',
          componentInstanceIdx: 0,
          taskID: task.id(),
        });
        await _driverLoop({
          componentInstanceIdx: 0,
          componentState,
          task,
          fnName: '[task-return]operation-finish',
          isAsync: true,
          callbackResult: ret,
        });
      } catch (err) {
        _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
      }
    });
    
    let taskRes = await task.completionPromise();
    if (task.getErrHandling() === 'throw-result-err') {
      if (typeof taskRes !== 'object') {
        return taskRes;
      }
      if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
      if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
    }
    
    return taskRes;
    
  }
  _trampoline3.fnName = 'semio:framework/pure@1.0.0#operationFinish';
  
  const _trampoline4 = async function(arg0, arg1, arg2, arg3) {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-allocation"] [Instruction::CallInterface] (async, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: true,
        entryFnName: 'operationAllocation',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    
    const started = await task.enter({ isHost: hostProvided });
    if (!started) {
      _debugLog('[Instruction::CallInterface] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    
    let ret;
    
    
    try {
      ret = await  _withGlobalCurrentTaskMetaAsync({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => {
          const hostRet = operationAllocation(BigInt.asUintN(64, BigInt(arg0)), BigInt.asUintN(64, BigInt(arg1)), BigInt.asUintN(64, BigInt(arg2)), BigInt.asUintN(64, BigInt(arg3)));
          subtask?.setHostPendingResult(hostRet);
          return hostRet;
        }),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during async call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      return task.completionPromise();
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-allocation"][Instruction::AsyncTaskReturn]', {
      funcName: '[task-return]operation-allocation',
      paramCount: 1,
      componentIdx: 0,
      postReturn: false,
      hostProvided,
    });
    
    if (hostProvided) {
      _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
        task: task.id(),
        subtask: subtask?.id(),
        result: ret,
      })
      task.resolve([ret]);
      task.exit();
      return ret;
    }
    
    // An async lift without a callback (stackful) is done when its core
    // function returns, but that function returns no values: the result
    // comes only from `task.return`, and returning without having called
    // it traps (`task.exit()` throws in that case).
    if (!task.hasCallback()) {
      if (!task.isResolvedState() && ret !== undefined) {
        // (legacy: a core function that returns its result directly)
        
        task.resolve([ret]);
        task.exit();
        return ret;
      }
      task.exit();
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    }
    
    const componentState = getOrCreateAsyncState(0);
    if (!componentState) { throw new Error('failed to lookup current component state'); }
    
    queueMicrotask(async (resolve, reject) => {
      try {
        _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
          fnName: '[task-return]operation-allocation',
          componentInstanceIdx: 0,
          taskID: task.id(),
        });
        await _driverLoop({
          componentInstanceIdx: 0,
          componentState,
          task,
          fnName: '[task-return]operation-allocation',
          isAsync: true,
          callbackResult: ret,
        });
      } catch (err) {
        _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
      }
    });
    
    let taskRes = await task.completionPromise();
    if (task.getErrHandling() === 'throw-result-err') {
      if (typeof taskRes !== 'object') {
        return taskRes;
      }
      if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
      if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
    }
    
    return taskRes;
    
  }
  _trampoline4.fnName = 'semio:framework/pure@1.0.0#operationAllocation';
  
  const _trampoline5 = async function(arg0, arg1) {
    let enum0;
    switch (arg0) {
      case 0: {
        enum0 = 'bytes';
        break;
      }
      case 1: {
        enum0 = 'string-bytes';
        break;
      }
      case 2: {
        enum0 = 'u64-list';
        break;
      }
      case 3: {
        enum0 = 'ui-patch-list';
        break;
      }
      case 4: {
        enum0 = 'patch-op-list';
        break;
      }
      case 5: {
        enum0 = 'effect-list';
        break;
      }
      case 6: {
        enum0 = 'presence-update-list';
        break;
      }
      case 7: {
        enum0 = 'string-pair-list';
        break;
      }
      default: {
        throw new TypeError('invalid discriminant specified for OperationReturnAllocation');
      }
    }
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-reserve-return"] [Instruction::CallInterface] (async, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: true,
        entryFnName: 'operationReserveReturn',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    
    const started = await task.enter({ isHost: hostProvided });
    if (!started) {
      _debugLog('[Instruction::CallInterface] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    
    let ret;
    
    
    try {
      ret = await  _withGlobalCurrentTaskMetaAsync({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => {
          const hostRet = operationReserveReturn(enum0, BigInt.asUintN(64, BigInt(arg1)));
          subtask?.setHostPendingResult(hostRet);
          return hostRet;
        }),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during async call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      return task.completionPromise();
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-reserve-return"][Instruction::AsyncTaskReturn]', {
      funcName: '[task-return]operation-reserve-return',
      paramCount: 1,
      componentIdx: 0,
      postReturn: false,
      hostProvided,
    });
    
    if (hostProvided) {
      _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
        task: task.id(),
        subtask: subtask?.id(),
        result: ret,
      })
      task.resolve([ret]);
      task.exit();
      return ret;
    }
    
    // An async lift without a callback (stackful) is done when its core
    // function returns, but that function returns no values: the result
    // comes only from `task.return`, and returning without having called
    // it traps (`task.exit()` throws in that case).
    if (!task.hasCallback()) {
      if (!task.isResolvedState() && ret !== undefined) {
        // (legacy: a core function that returns its result directly)
        
        task.resolve([ret]);
        task.exit();
        return ret;
      }
      task.exit();
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    }
    
    const componentState = getOrCreateAsyncState(0);
    if (!componentState) { throw new Error('failed to lookup current component state'); }
    
    queueMicrotask(async (resolve, reject) => {
      try {
        _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
          fnName: '[task-return]operation-reserve-return',
          componentInstanceIdx: 0,
          taskID: task.id(),
        });
        await _driverLoop({
          componentInstanceIdx: 0,
          componentState,
          task,
          fnName: '[task-return]operation-reserve-return',
          isAsync: true,
          callbackResult: ret,
        });
      } catch (err) {
        _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
      }
    });
    
    let taskRes = await task.completionPromise();
    if (task.getErrHandling() === 'throw-result-err') {
      if (typeof taskRes !== 'object') {
        return taskRes;
      }
      if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
      if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
    }
    
    return taskRes;
    
  }
  _trampoline5.fnName = 'semio:framework/pure@1.0.0#operationReserveReturn';
  
  const _trampoline6 = function() {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="now-ms"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'nowMs',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => nowMs()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="now-ms"][Instruction::Return]', {
      funcName: 'now-ms',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([toInt64(ret)]);
    task.exit();
    return toInt64(ret);
  }
  _trampoline6.fnName = 'semio:framework/pure@1.0.0#nowMs';
  
  const _trampoline11 = function() {
    _debugLog('[iface="wasi:random/random@0.2.12", function="get-random-u64"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getRandomU64',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getRandomU64()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="wasi:random/random@0.2.12", function="get-random-u64"][Instruction::Return]', {
      funcName: 'get-random-u64',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([toUint64(ret)]);
    task.exit();
    return toUint64(ret);
  }
  _trampoline11.fnName = 'wasi:random/random@0.2.12#getRandomU64';
  
  const _trampoline18 = function(arg0) {
    let variant0;
    switch (arg0) {
      case 0: {
        variant0= {
          tag: 'ok',
          val: undefined
        };
        break;
      }
      case 1: {
        variant0= {
          tag: 'err',
          val: undefined
        };
        break;
      }
      default: {
        throw new TypeError('invalid variant discriminant for expected');
      }
    }
    _debugLog('[iface="wasi:cli/exit@0.2.12", function="exit"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'exit',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => exit(variant0)),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="wasi:cli/exit@0.2.12", function="exit"][Instruction::Return]', {
      funcName: 'exit',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline18.fnName = 'wasi:cli/exit@0.2.12#exit';
  
  const handleTable0 = [T_FLAG, 0];
  handleTable0._createdReps = new Set();
  handleTable0._componentIdx = 0;
  
  
  const captureTable0= new Map();
  let captureCnt0= 0;
  
  HANDLE_TABLES[0] = handleTable0;
  
  const _trampoline19 = function(arg0) {
    var handle1 = arg0;
    
    var rep2 = handleTable0[(handle1 << 1) + 1] & ~T_FLAG;
    var rsc0 = captureTable0.get(rep2);
    if (!rsc0) {
      rsc0 = Object.create(Pollable.prototype);
      Object.defineProperty(rsc0, symbolRscHandle, { writable: true, value: handle1});
      Object.defineProperty(rsc0, symbolRscRep, { writable: true, value: rep2});
    }
    
    curResourceBorrows.push(rsc0);
    _debugLog('[iface="wasi:io/poll@0.2.12", function="[method]pollable.block"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'block',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => rsc0.block()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    for (const entry of curResourceBorrows) {
      const rsc = entry.rsc ?? entry;
      if (entry.drop) {
        if (rsc[symbolRscHandle]) {
          entry.drop(rsc[symbolRscHandle]);
        }
      }
      rsc[symbolRscHandle] = undefined;
    }
    curResourceBorrows = [];
    _debugLog('[iface="wasi:io/poll@0.2.12", function="[method]pollable.block"][Instruction::Return]', {
      funcName: '[method]pollable.block',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline19.fnName = 'wasi:io/poll@0.2.12#block';
  
  const handleTable3 = [T_FLAG, 0];
  handleTable3._createdReps = new Set();
  handleTable3._componentIdx = 0;
  
  
  const captureTable3= new Map();
  let captureCnt3= 0;
  
  HANDLE_TABLES[3] = handleTable3;
  
  const _trampoline20 = function(arg0) {
    var handle1 = arg0;
    
    var rep2 = handleTable3[(handle1 << 1) + 1] & ~T_FLAG;
    var rsc0 = captureTable3.get(rep2);
    if (!rsc0) {
      rsc0 = Object.create(OutputStream.prototype);
      Object.defineProperty(rsc0, symbolRscHandle, { writable: true, value: handle1});
      Object.defineProperty(rsc0, symbolRscRep, { writable: true, value: rep2});
    }
    
    curResourceBorrows.push(rsc0);
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.subscribe"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'subscribe',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => rsc0.subscribe()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    for (const entry of curResourceBorrows) {
      const rsc = entry.rsc ?? entry;
      if (entry.drop) {
        if (rsc[symbolRscHandle]) {
          entry.drop(rsc[symbolRscHandle]);
        }
      }
      rsc[symbolRscHandle] = undefined;
    }
    curResourceBorrows = [];
    
    if (!(ret instanceof Pollable)) {
      throw new TypeError('Resource error: Not a valid \"Pollable\" resource.');
    }
    var handle3 = ret[symbolRscHandle];
    if (!handle3) {
      const rep = ret[symbolRscRep] || ++captureCnt0;
      captureTable0.set(rep, ret);
      handle3 = rscTableCreateOwn(handleTable0, rep);
    }
    
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.subscribe"][Instruction::Return]', {
      funcName: '[method]output-stream.subscribe',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([handle3]);
    task.exit();
    return handle3;
  }
  _trampoline20.fnName = 'wasi:io/streams@0.2.12#subscribe';
  
  const handleTable2 = [T_FLAG, 0];
  handleTable2._createdReps = new Set();
  handleTable2._componentIdx = 0;
  
  
  const captureTable2= new Map();
  let captureCnt2= 0;
  
  HANDLE_TABLES[2] = handleTable2;
  
  const _trampoline21 = function() {
    _debugLog('[iface="wasi:cli/stdin@0.2.12", function="get-stdin"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getStdin',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getStdin()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    
    if (!(ret instanceof InputStream)) {
      throw new TypeError('Resource error: Not a valid \"InputStream\" resource.');
    }
    var handle0 = ret[symbolRscHandle];
    if (!handle0) {
      const rep = ret[symbolRscRep] || ++captureCnt2;
      captureTable2.set(rep, ret);
      handle0 = rscTableCreateOwn(handleTable2, rep);
    }
    
    _debugLog('[iface="wasi:cli/stdin@0.2.12", function="get-stdin"][Instruction::Return]', {
      funcName: 'get-stdin',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([handle0]);
    task.exit();
    return handle0;
  }
  _trampoline21.fnName = 'wasi:cli/stdin@0.2.12#getStdin';
  
  const _trampoline22 = function() {
    _debugLog('[iface="wasi:cli/stdout@0.2.12", function="get-stdout"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getStdout',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getStdout()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    
    if (!(ret instanceof OutputStream)) {
      throw new TypeError('Resource error: Not a valid \"OutputStream\" resource.');
    }
    var handle0 = ret[symbolRscHandle];
    if (!handle0) {
      const rep = ret[symbolRscRep] || ++captureCnt3;
      captureTable3.set(rep, ret);
      handle0 = rscTableCreateOwn(handleTable3, rep);
    }
    
    _debugLog('[iface="wasi:cli/stdout@0.2.12", function="get-stdout"][Instruction::Return]', {
      funcName: 'get-stdout',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([handle0]);
    task.exit();
    return handle0;
  }
  _trampoline22.fnName = 'wasi:cli/stdout@0.2.12#getStdout';
  
  const _trampoline23 = function() {
    _debugLog('[iface="wasi:cli/stderr@0.2.12", function="get-stderr"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getStderr',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getStderr()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    
    if (!(ret instanceof OutputStream)) {
      throw new TypeError('Resource error: Not a valid \"OutputStream\" resource.');
    }
    var handle0 = ret[symbolRscHandle];
    if (!handle0) {
      const rep = ret[symbolRscRep] || ++captureCnt3;
      captureTable3.set(rep, ret);
      handle0 = rscTableCreateOwn(handleTable3, rep);
    }
    
    _debugLog('[iface="wasi:cli/stderr@0.2.12", function="get-stderr"][Instruction::Return]', {
      funcName: 'get-stderr',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([handle0]);
    task.exit();
    return handle0;
  }
  _trampoline23.fnName = 'wasi:cli/stderr@0.2.12#getStderr';
  
  const _trampoline24 = function() {
    _debugLog('[iface="wasi:clocks/monotonic-clock@0.2.12", function="now"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'now',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => now()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="wasi:clocks/monotonic-clock@0.2.12", function="now"][Instruction::Return]', {
      funcName: 'now',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([toUint64(ret)]);
    task.exit();
    return toUint64(ret);
  }
  _trampoline24.fnName = 'wasi:clocks/monotonic-clock@0.2.12#now';
  
  const _trampoline25 = function(arg0) {
    _debugLog('[iface="wasi:clocks/monotonic-clock@0.2.12", function="subscribe-duration"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'subscribeDuration',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => subscribeDuration(BigInt.asUintN(64, BigInt(arg0)))),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    
    if (!(ret instanceof Pollable)) {
      throw new TypeError('Resource error: Not a valid \"Pollable\" resource.');
    }
    var handle0 = ret[symbolRscHandle];
    if (!handle0) {
      const rep = ret[symbolRscRep] || ++captureCnt0;
      captureTable0.set(rep, ret);
      handle0 = rscTableCreateOwn(handleTable0, rep);
    }
    
    _debugLog('[iface="wasi:clocks/monotonic-clock@0.2.12", function="subscribe-duration"][Instruction::Return]', {
      funcName: 'subscribe-duration',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([handle0]);
    task.exit();
    return handle0;
  }
  _trampoline25.fnName = 'wasi:clocks/monotonic-clock@0.2.12#subscribeDuration';
  let exports1;
  let memory0;
  let realloc0;
  let realloc0Async;
  
  const _trampoline48 = function(arg0, arg1) {
    var ptr0 = (arg0 >>> 0) >>> 0;
    var len0 = arg1;
    if (ptr0 < 0 || len0 < 0 || len0 > 268435455 || ptr0 > memory0.buffer.byteLength || len0 > Math.floor((memory0.buffer.byteLength - ptr0) / 1)) throw new WebAssemblyRuntimeError('wasm trap: out of bounds memory access');
    if (ptr0 % 1 !== 0) throw new TypeError(`list pointer [${ptr0}] is not aligned to 1`);
    var result0 = new Uint8Array(memory0.buffer.slice(ptr0, ptr0 + len0 * 1));
    _debugLog('[iface="semio:framework/pure@1.0.0", function="report-fault"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'reportFault',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => reportFault(result0)),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="report-fault"][Instruction::Return]', {
      funcName: 'report-fault',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline48.fnName = 'semio:framework/pure@1.0.0#reportFault';
  
  const _trampoline49 = function(arg0, arg1) {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="offload-poll"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'offloadPoll',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => offloadPoll(BigInt.asUintN(64, BigInt(arg0)))),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var variant1 = ret;
    if (variant1 === null || variant1=== undefined) {
      dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 0, true);
    } else {
      const e = variant1;
      dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 1, true);
      var val0 = e;
      var len0 = Array.isArray(val0) ? val0.length : val0.byteLength;
      var ptr0 = realloc0(0, 0, 1, len0 * 1);
      
      let valData0;
      const valLenBytes0 = len0 * 1;
      if (Array.isArray(val0)) {
        // Regular array likely containing numbers, write values to memory
        let offset = 0;
        const dv0 = new DataView(memory0.buffer);
        for (const v of val0) {
          _requireValidNumericPrimitive.bind(null, 'u8')(v);
          dv0.setUint8(ptr0+ offset, v, true);
          offset += 1;
        }
      } else {
        // TypedArray / ArrayBuffer-like, direct copy
        valData0 = new Uint8Array(val0.buffer || val0, val0.byteOffset, valLenBytes0);
        const out0 = new Uint8Array(memory0.buffer, ptr0, valLenBytes0);
        out0.set(valData0);
      }
      
      dataView(memory0).setUint32(((arg1 >>> 0)) + 8, len0, true);
      dataView(memory0).setUint32(((arg1 >>> 0)) + 4, ptr0, true);
    }
    _debugLog('[iface="semio:framework/pure@1.0.0", function="offload-poll"][Instruction::Return]', {
      funcName: 'offload-poll',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline49.fnName = 'semio:framework/pure@1.0.0#offloadPoll';
  
  const _trampoline50 = function(arg0, arg1, arg2, arg3) {
    var ptr0 = (arg0 >>> 0) >>> 0;
    var len0 = arg1;
    var result0 = TEXT_DECODER_UTF8.decode(new Uint8Array(memory0.buffer, ptr0, len0));
    var ptr1 = (arg2 >>> 0) >>> 0;
    var len1 = arg3;
    if (ptr1 < 0 || len1 < 0 || len1 > 268435455 || ptr1 > memory0.buffer.byteLength || len1 > Math.floor((memory0.buffer.byteLength - ptr1) / 1)) throw new WebAssemblyRuntimeError('wasm trap: out of bounds memory access');
    if (ptr1 % 1 !== 0) throw new TypeError(`list pointer [${ptr1}] is not aligned to 1`);
    var result1 = new Uint8Array(memory0.buffer.slice(ptr1, ptr1 + len1 * 1));
    _debugLog('[iface="semio:framework/pure@1.0.0", function="offload-submit"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'offloadSubmit',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => offloadSubmit(result0, result1)),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="offload-submit"][Instruction::Return]', {
      funcName: 'offload-submit',
      paramCount: 1,
      async: false,
      postReturn: false
    });
    task.resolve([toUint64(ret)]);
    task.exit();
    return toUint64(ret);
  }
  _trampoline50.fnName = 'semio:framework/pure@1.0.0#offloadSubmit';
  
  const _trampoline51 = async function(arg0) {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-begin"] [Instruction::CallInterface] (async, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: true,
        entryFnName: 'operationBegin',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'result-catch-handler',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    
    const started = await task.enter({ isHost: hostProvided });
    if (!started) {
      _debugLog('[Instruction::CallInterface] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    
    let ret;
    
    try {
      const hostRet0 = await  _withGlobalCurrentTaskMetaAsync({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => {
          const hostRet = operationBegin();
          subtask?.setHostPendingResult(hostRet);
          return hostRet;
        }),
      })
      ;
      ret = hostRet0 !== null && typeof hostRet0 === 'object' && (hostRet0.tag === 'ok' || hostRet0.tag === 'err')
      ? hostRet0
      : { tag: 'ok', val: hostRet0};
    } catch (e) {
      if (getOrCreateAsyncState(0).markTrapped(e)) { throw e; }
      ret = { tag: 'err', val: getErrorPayload(e) };
    }
    
    var variant1 = ret;
    let variant1_0;
    let variant1_1;
    switch (variant1.tag) {
      case 'ok': {
        const e = variant1.val;
        variant1_0 = 0;
        variant1_1 = toUint64(e);
        
        break;
      }
      case 'err': {
        const e = variant1.val;
        variant1_0 = 1;
        variant1_1 = BigInt(toUint32(e));
        
        break;
      }
      default: {
        _debugLog("ERROR: invalid value (expected result as object with 'tag' member)", { value: variant1, valueType: typeof variant1});
        throw new TypeError('invalid variant specified for result');
      }
    }
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-begin"][Instruction::AsyncTaskReturn]', {
      funcName: '[task-return]operation-begin',
      paramCount: 2,
      componentIdx: 0,
      postReturn: false,
      hostProvided,
    });
    
    if (hostProvided) {
      _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
        task: task.id(),
        subtask: subtask?.id(),
        result: ret,
      })
      task.resolve([ret]);
      task.exit();
      return ret;
    }
    
    // An async lift without a callback (stackful) is done when its core
    // function returns, but that function returns no values: the result
    // comes only from `task.return`, and returning without having called
    // it traps (`task.exit()` throws in that case).
    if (!task.hasCallback()) {
      if (!task.isResolvedState() && ret !== undefined) {
        // (legacy: a core function that returns its result directly)
        
        task.resolve([ret]);
        task.exit();
        return ret;
      }
      task.exit();
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    }
    
    const componentState = getOrCreateAsyncState(0);
    if (!componentState) { throw new Error('failed to lookup current component state'); }
    
    queueMicrotask(async (resolve, reject) => {
      try {
        _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
          fnName: '[task-return]operation-begin',
          componentInstanceIdx: 0,
          taskID: task.id(),
        });
        await _driverLoop({
          componentInstanceIdx: 0,
          componentState,
          task,
          fnName: '[task-return]operation-begin',
          isAsync: true,
          callbackResult: ret,
        });
      } catch (err) {
        _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
      }
    });
    
    let taskRes = await task.completionPromise();
    if (task.getErrHandling() === 'throw-result-err') {
      if (typeof taskRes !== 'object') {
        return taskRes;
      }
      if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
      if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
    }
    
    return taskRes;
    
  }
  _trampoline51.fnName = 'semio:framework/pure@1.0.0#operationBegin';
  
  const _trampoline52 = function(arg0, arg1) {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-clock-us"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'operationClockUs',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => operationClockUs(BigInt.asUintN(64, BigInt(arg0)))),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var variant0 = ret;
    if (variant0 === null || variant0=== undefined) {
      dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 0, true);
    } else {
      const e = variant0;
      dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 1, true);
      dataView(memory0).setBigInt64(((arg1 >>> 0)) + 8, toUint64(e), true);
    }
    _debugLog('[iface="semio:framework/pure@1.0.0", function="operation-clock-us"][Instruction::Return]', {
      funcName: 'operation-clock-us',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline52.fnName = 'semio:framework/pure@1.0.0#operationClockUs';
  
  const _trampoline53 = function(arg0, arg1) {
    _debugLog('[iface="semio:framework/pure@1.0.0", function="actor-execution-clock-us"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'actorExecutionClockUs',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => actorExecutionClockUs(BigInt.asUintN(64, BigInt(arg0)))),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var variant0 = ret;
    if (variant0 === null || variant0=== undefined) {
      dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 0, true);
    } else {
      const e = variant0;
      dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 1, true);
      dataView(memory0).setBigInt64(((arg1 >>> 0)) + 8, toUint64(e), true);
    }
    _debugLog('[iface="semio:framework/pure@1.0.0", function="actor-execution-clock-us"][Instruction::Return]', {
      funcName: 'actor-execution-clock-us',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline53.fnName = 'semio:framework/pure@1.0.0#actorExecutionClockUs';
  
  const _trampoline54 = function(arg0, arg1, arg2, arg3) {
    var ptr0 = (arg0 >>> 0) >>> 0;
    var len0 = arg1;
    var result0 = TEXT_DECODER_UTF8.decode(new Uint8Array(memory0.buffer, ptr0, len0));
    var ptr1 = (arg2 >>> 0) >>> 0;
    var len1 = arg3;
    var result1 = TEXT_DECODER_UTF8.decode(new Uint8Array(memory0.buffer, ptr1, len1));
    _debugLog('[iface="semio:framework/pure@1.0.0", function="log"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'log',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => log(result0, result1)),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    _debugLog('[iface="semio:framework/pure@1.0.0", function="log"][Instruction::Return]', {
      funcName: 'log',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline54.fnName = 'semio:framework/pure@1.0.0#log';
  
  const _trampoline56 = function(arg0) {
    _debugLog('[iface="wasi:random/insecure-seed@0.2.12", function="insecure-seed"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'insecureSeed',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => insecureSeed()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var [tuple0_0, tuple0_1] = ret;
    dataView(memory0).setBigInt64(((arg0 >>> 0)) + 0, toUint64(tuple0_0), true);
    dataView(memory0).setBigInt64(((arg0 >>> 0)) + 8, toUint64(tuple0_1), true);
    _debugLog('[iface="wasi:random/insecure-seed@0.2.12", function="insecure-seed"][Instruction::Return]', {
      funcName: 'insecure-seed',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline56.fnName = 'wasi:random/insecure-seed@0.2.12#insecureSeed';
  
  const _trampoline57 = function(arg0, arg1, arg2) {
    var len3 = arg1;
    var base3 = (arg0 >>> 0) >>> 0;
    if (base3 < 0 || len3 < 0 || len3 > 67108863 || base3 > memory0.buffer.byteLength || len3 > Math.floor((memory0.buffer.byteLength - base3) / 4)) throw new WebAssemblyRuntimeError('wasm trap: out of bounds memory access');
    if (base3 % 4 !== 0) throw new TypeError(`list pointer [${base3}] is not aligned to 4`);
    var result3 = [];
    for (let i = 0; i < len3; i++) {
      const base = base3 + i * 4;
      var handle1 = dataView(memory0).getInt32((base) + 0, true);
      
      var rep2 = handleTable0[(handle1 << 1) + 1] & ~T_FLAG;
      var rsc0 = captureTable0.get(rep2);
      if (!rsc0) {
        rsc0 = Object.create(Pollable.prototype);
        Object.defineProperty(rsc0, symbolRscHandle, { writable: true, value: handle1});
        Object.defineProperty(rsc0, symbolRscRep, { writable: true, value: rep2});
      }
      
      curResourceBorrows.push(rsc0);
      result3.push(rsc0);
    }
    _debugLog('[iface="wasi:io/poll@0.2.12", function="poll"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'poll',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => poll(result3)),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    for (const entry of curResourceBorrows) {
      const rsc = entry.rsc ?? entry;
      if (entry.drop) {
        if (rsc[symbolRscHandle]) {
          entry.drop(rsc[symbolRscHandle]);
        }
      }
      rsc[symbolRscHandle] = undefined;
    }
    curResourceBorrows = [];
    var val4 = ret;
    var len4 = val4.length;
    var ptr4 = realloc0(0, 0, 4, len4 * 4);
    
    let valData4;
    const valLenBytes4 = len4 * 4;
    if (Array.isArray(val4)) {
      // Regular array likely containing numbers, write values to memory
      let offset = 0;
      const dv4 = new DataView(memory0.buffer);
      for (const v of val4) {
        _requireValidNumericPrimitive.bind(null, 'u32')(v);
        dv4.setUint32(ptr4+ offset, v, true);
        offset += 4;
      }
    } else {
      // TypedArray / ArrayBuffer-like, direct copy
      valData4 = new Uint8Array(val4.buffer || val4, val4.byteOffset, valLenBytes4);
      const out4 = new Uint8Array(memory0.buffer, ptr4, valLenBytes4);
      out4.set(valData4);
    }
    
    dataView(memory0).setUint32(((arg2 >>> 0)) + 4, len4, true);
    dataView(memory0).setUint32(((arg2 >>> 0)) + 0, ptr4, true);
    _debugLog('[iface="wasi:io/poll@0.2.12", function="poll"][Instruction::Return]', {
      funcName: 'poll',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline57.fnName = 'wasi:io/poll@0.2.12#poll';
  
  const handleTable1 = [T_FLAG, 0];
  handleTable1._createdReps = new Set();
  handleTable1._componentIdx = 0;
  
  
  const captureTable1= new Map();
  let captureCnt1= 0;
  
  HANDLE_TABLES[1] = handleTable1;
  
  const _trampoline58 = function(arg0, arg1) {
    var handle1 = arg0;
    
    var rep2 = handleTable3[(handle1 << 1) + 1] & ~T_FLAG;
    var rsc0 = captureTable3.get(rep2);
    if (!rsc0) {
      rsc0 = Object.create(OutputStream.prototype);
      Object.defineProperty(rsc0, symbolRscHandle, { writable: true, value: handle1});
      Object.defineProperty(rsc0, symbolRscRep, { writable: true, value: rep2});
    }
    
    curResourceBorrows.push(rsc0);
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.check-write"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'checkWrite',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'result-catch-handler',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    try {
      const hostRet3 = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => rsc0.checkWrite()),
      })
      ;
      ret = hostRet3 !== null && typeof hostRet3 === 'object' && (hostRet3.tag === 'ok' || hostRet3.tag === 'err')
      ? hostRet3
      : { tag: 'ok', val: hostRet3};
    } catch (e) {
      if (getOrCreateAsyncState(0).markTrapped(e)) { throw e; }
      ret = { tag: 'err', val: getErrorPayload(e) };
    }
    
    for (const entry of curResourceBorrows) {
      const rsc = entry.rsc ?? entry;
      if (entry.drop) {
        if (rsc[symbolRscHandle]) {
          entry.drop(rsc[symbolRscHandle]);
        }
      }
      rsc[symbolRscHandle] = undefined;
    }
    curResourceBorrows = [];
    var variant6 = ret;
    switch (variant6.tag) {
      case 'ok': {
        const e = variant6.val;
        dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 0, true);
        dataView(memory0).setBigInt64(((arg1 >>> 0)) + 8, toUint64(e), true);
        
        break;
      }
      case 'err': {
        const e = variant6.val;
        dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 1, true);
        var variant5 = e;
        switch (variant5.tag) {
          case 'last-operation-failed': {
            const e = variant5.val;
            dataView(memory0).setInt8(((arg1 >>> 0)) + 8, 0, true);
            
            if (!(e instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error\" resource.');
            }
            var handle4 = e[symbolRscHandle];
            if (!handle4) {
              const rep = e[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, e);
              handle4 = rscTableCreateOwn(handleTable1, rep);
            }
            
            dataView(memory0).setInt32(((arg1 >>> 0)) + 12, handle4, true);
            break;
          }
          case 'closed': {
            dataView(memory0).setInt8(((arg1 >>> 0)) + 8, 1, true);
            break;
          }
          default: {
            throw new TypeError(`invalid variant tag value \`${JSON.stringify(variant5.tag)}\` (received \`${variant5}\`) specified for \`StreamError\``);
          }
        }
        
        break;
      }
      default: {
        _debugLog("ERROR: invalid value (expected result as object with 'tag' member)", { value: variant6, valueType: typeof variant6});
        throw new TypeError('invalid variant specified for result');
      }
    }
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.check-write"][Instruction::Return]', {
      funcName: '[method]output-stream.check-write',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline58.fnName = 'wasi:io/streams@0.2.12#checkWrite';
  
  const _trampoline59 = function(arg0, arg1, arg2, arg3) {
    var handle1 = arg0;
    
    var rep2 = handleTable3[(handle1 << 1) + 1] & ~T_FLAG;
    var rsc0 = captureTable3.get(rep2);
    if (!rsc0) {
      rsc0 = Object.create(OutputStream.prototype);
      Object.defineProperty(rsc0, symbolRscHandle, { writable: true, value: handle1});
      Object.defineProperty(rsc0, symbolRscRep, { writable: true, value: rep2});
    }
    
    curResourceBorrows.push(rsc0);
    var ptr3 = (arg1 >>> 0) >>> 0;
    var len3 = arg2;
    if (ptr3 < 0 || len3 < 0 || len3 > 268435455 || ptr3 > memory0.buffer.byteLength || len3 > Math.floor((memory0.buffer.byteLength - ptr3) / 1)) throw new WebAssemblyRuntimeError('wasm trap: out of bounds memory access');
    if (ptr3 % 1 !== 0) throw new TypeError(`list pointer [${ptr3}] is not aligned to 1`);
    var result3 = new Uint8Array(memory0.buffer.slice(ptr3, ptr3 + len3 * 1));
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.write"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'write',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'result-catch-handler',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    try {
      const hostRet4 = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => rsc0.write(result3)),
      })
      ;
      ret = hostRet4 !== null && typeof hostRet4 === 'object' && (hostRet4.tag === 'ok' || hostRet4.tag === 'err')
      ? hostRet4
      : { tag: 'ok', val: hostRet4};
    } catch (e) {
      if (getOrCreateAsyncState(0).markTrapped(e)) { throw e; }
      ret = { tag: 'err', val: getErrorPayload(e) };
    }
    
    for (const entry of curResourceBorrows) {
      const rsc = entry.rsc ?? entry;
      if (entry.drop) {
        if (rsc[symbolRscHandle]) {
          entry.drop(rsc[symbolRscHandle]);
        }
      }
      rsc[symbolRscHandle] = undefined;
    }
    curResourceBorrows = [];
    var variant7 = ret;
    switch (variant7.tag) {
      case 'ok': {
        const e = variant7.val;
        dataView(memory0).setInt8(((arg3 >>> 0)) + 0, 0, true);
        
        break;
      }
      case 'err': {
        const e = variant7.val;
        dataView(memory0).setInt8(((arg3 >>> 0)) + 0, 1, true);
        var variant6 = e;
        switch (variant6.tag) {
          case 'last-operation-failed': {
            const e = variant6.val;
            dataView(memory0).setInt8(((arg3 >>> 0)) + 4, 0, true);
            
            if (!(e instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error\" resource.');
            }
            var handle5 = e[symbolRscHandle];
            if (!handle5) {
              const rep = e[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, e);
              handle5 = rscTableCreateOwn(handleTable1, rep);
            }
            
            dataView(memory0).setInt32(((arg3 >>> 0)) + 8, handle5, true);
            break;
          }
          case 'closed': {
            dataView(memory0).setInt8(((arg3 >>> 0)) + 4, 1, true);
            break;
          }
          default: {
            throw new TypeError(`invalid variant tag value \`${JSON.stringify(variant6.tag)}\` (received \`${variant6}\`) specified for \`StreamError\``);
          }
        }
        
        break;
      }
      default: {
        _debugLog("ERROR: invalid value (expected result as object with 'tag' member)", { value: variant7, valueType: typeof variant7});
        throw new TypeError('invalid variant specified for result');
      }
    }
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.write"][Instruction::Return]', {
      funcName: '[method]output-stream.write',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline59.fnName = 'wasi:io/streams@0.2.12#write';
  
  const _trampoline60 = function(arg0, arg1) {
    var handle1 = arg0;
    
    var rep2 = handleTable3[(handle1 << 1) + 1] & ~T_FLAG;
    var rsc0 = captureTable3.get(rep2);
    if (!rsc0) {
      rsc0 = Object.create(OutputStream.prototype);
      Object.defineProperty(rsc0, symbolRscHandle, { writable: true, value: handle1});
      Object.defineProperty(rsc0, symbolRscRep, { writable: true, value: rep2});
    }
    
    curResourceBorrows.push(rsc0);
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.blocking-flush"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'blockingFlush',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'result-catch-handler',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    try {
      const hostRet3 = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => rsc0.blockingFlush()),
      })
      ;
      ret = hostRet3 !== null && typeof hostRet3 === 'object' && (hostRet3.tag === 'ok' || hostRet3.tag === 'err')
      ? hostRet3
      : { tag: 'ok', val: hostRet3};
    } catch (e) {
      if (getOrCreateAsyncState(0).markTrapped(e)) { throw e; }
      ret = { tag: 'err', val: getErrorPayload(e) };
    }
    
    for (const entry of curResourceBorrows) {
      const rsc = entry.rsc ?? entry;
      if (entry.drop) {
        if (rsc[symbolRscHandle]) {
          entry.drop(rsc[symbolRscHandle]);
        }
      }
      rsc[symbolRscHandle] = undefined;
    }
    curResourceBorrows = [];
    var variant6 = ret;
    switch (variant6.tag) {
      case 'ok': {
        const e = variant6.val;
        dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 0, true);
        
        break;
      }
      case 'err': {
        const e = variant6.val;
        dataView(memory0).setInt8(((arg1 >>> 0)) + 0, 1, true);
        var variant5 = e;
        switch (variant5.tag) {
          case 'last-operation-failed': {
            const e = variant5.val;
            dataView(memory0).setInt8(((arg1 >>> 0)) + 4, 0, true);
            
            if (!(e instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error\" resource.');
            }
            var handle4 = e[symbolRscHandle];
            if (!handle4) {
              const rep = e[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, e);
              handle4 = rscTableCreateOwn(handleTable1, rep);
            }
            
            dataView(memory0).setInt32(((arg1 >>> 0)) + 8, handle4, true);
            break;
          }
          case 'closed': {
            dataView(memory0).setInt8(((arg1 >>> 0)) + 4, 1, true);
            break;
          }
          default: {
            throw new TypeError(`invalid variant tag value \`${JSON.stringify(variant5.tag)}\` (received \`${variant5}\`) specified for \`StreamError\``);
          }
        }
        
        break;
      }
      default: {
        _debugLog("ERROR: invalid value (expected result as object with 'tag' member)", { value: variant6, valueType: typeof variant6});
        throw new TypeError('invalid variant specified for result');
      }
    }
    _debugLog('[iface="wasi:io/streams@0.2.12", function="[method]output-stream.blocking-flush"][Instruction::Return]', {
      funcName: '[method]output-stream.blocking-flush',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline60.fnName = 'wasi:io/streams@0.2.12#blockingFlush';
  
  const _trampoline61 = function(arg0) {
    _debugLog('[iface="wasi:cli/environment@0.2.12", function="get-environment"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getEnvironment',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getEnvironment()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var vec3 = ret;
    var len3 = vec3.length;
    var result3 = realloc0(0, 0, 4, len3 * 16);
    if (result3 < 0 || len3 < 0 || len3 > 16777215 || result3 > memory0.buffer.byteLength || len3 > Math.floor((memory0.buffer.byteLength - result3) / 16)) throw new WebAssemblyRuntimeError('wasm trap: out of bounds memory access');
    for (let i = 0; i < vec3.length; i++) {
      const e = vec3[i];
      const base = result3 + i * 16;var [tuple0_0, tuple0_1] = e;
      
      var encodeRes = _utf8AllocateAndEncode(tuple0_0, realloc0, memory0);
      var ptr1= encodeRes.ptr;
      var len1 = encodeRes.len;
      
      dataView(memory0).setUint32((base) + 4, len1, true);
      dataView(memory0).setUint32((base) + 0, ptr1, true);
      
      var encodeRes = _utf8AllocateAndEncode(tuple0_1, realloc0, memory0);
      var ptr2= encodeRes.ptr;
      var len2 = encodeRes.len;
      
      dataView(memory0).setUint32((base) + 12, len2, true);
      dataView(memory0).setUint32((base) + 8, ptr2, true);
    }
    dataView(memory0).setUint32(((arg0 >>> 0)) + 4, len3, true);
    dataView(memory0).setUint32(((arg0 >>> 0)) + 0, result3, true);
    _debugLog('[iface="wasi:cli/environment@0.2.12", function="get-environment"][Instruction::Return]', {
      funcName: 'get-environment',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline61.fnName = 'wasi:cli/environment@0.2.12#getEnvironment';
  
  const handleTable4 = [T_FLAG, 0];
  handleTable4._createdReps = new Set();
  handleTable4._componentIdx = 0;
  
  
  const captureTable4= new Map();
  let captureCnt4= 0;
  
  HANDLE_TABLES[4] = handleTable4;
  
  const _trampoline62 = function(arg0) {
    _debugLog('[iface="wasi:cli/terminal-stdin@0.2.12", function="get-terminal-stdin"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getTerminalStdin',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getTerminalStdin()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var variant1 = ret;
    if (variant1 === null || variant1=== undefined) {
      dataView(memory0).setInt8(((arg0 >>> 0)) + 0, 0, true);
    } else {
      const e = variant1;
      dataView(memory0).setInt8(((arg0 >>> 0)) + 0, 1, true);
      
      if (!(e instanceof TerminalInput)) {
        throw new TypeError('Resource error: Not a valid \"TerminalInput\" resource.');
      }
      var handle0 = e[symbolRscHandle];
      if (!handle0) {
        const rep = e[symbolRscRep] || ++captureCnt4;
        captureTable4.set(rep, e);
        handle0 = rscTableCreateOwn(handleTable4, rep);
      }
      
      dataView(memory0).setInt32(((arg0 >>> 0)) + 4, handle0, true);
    }
    _debugLog('[iface="wasi:cli/terminal-stdin@0.2.12", function="get-terminal-stdin"][Instruction::Return]', {
      funcName: 'get-terminal-stdin',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline62.fnName = 'wasi:cli/terminal-stdin@0.2.12#getTerminalStdin';
  
  const handleTable5 = [T_FLAG, 0];
  handleTable5._createdReps = new Set();
  handleTable5._componentIdx = 0;
  
  
  const captureTable5= new Map();
  let captureCnt5= 0;
  
  HANDLE_TABLES[5] = handleTable5;
  
  const _trampoline63 = function(arg0) {
    _debugLog('[iface="wasi:cli/terminal-stdout@0.2.12", function="get-terminal-stdout"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getTerminalStdout',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getTerminalStdout()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var variant1 = ret;
    if (variant1 === null || variant1=== undefined) {
      dataView(memory0).setInt8(((arg0 >>> 0)) + 0, 0, true);
    } else {
      const e = variant1;
      dataView(memory0).setInt8(((arg0 >>> 0)) + 0, 1, true);
      
      if (!(e instanceof TerminalOutput)) {
        throw new TypeError('Resource error: Not a valid \"TerminalOutput\" resource.');
      }
      var handle0 = e[symbolRscHandle];
      if (!handle0) {
        const rep = e[symbolRscRep] || ++captureCnt5;
        captureTable5.set(rep, e);
        handle0 = rscTableCreateOwn(handleTable5, rep);
      }
      
      dataView(memory0).setInt32(((arg0 >>> 0)) + 4, handle0, true);
    }
    _debugLog('[iface="wasi:cli/terminal-stdout@0.2.12", function="get-terminal-stdout"][Instruction::Return]', {
      funcName: 'get-terminal-stdout',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline63.fnName = 'wasi:cli/terminal-stdout@0.2.12#getTerminalStdout';
  
  const _trampoline64 = function(arg0) {
    _debugLog('[iface="wasi:cli/terminal-stderr@0.2.12", function="get-terminal-stderr"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'getTerminalStderr',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => getTerminalStderr()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var variant1 = ret;
    if (variant1 === null || variant1=== undefined) {
      dataView(memory0).setInt8(((arg0 >>> 0)) + 0, 0, true);
    } else {
      const e = variant1;
      dataView(memory0).setInt8(((arg0 >>> 0)) + 0, 1, true);
      
      if (!(e instanceof TerminalOutput)) {
        throw new TypeError('Resource error: Not a valid \"TerminalOutput\" resource.');
      }
      var handle0 = e[symbolRscHandle];
      if (!handle0) {
        const rep = e[symbolRscRep] || ++captureCnt5;
        captureTable5.set(rep, e);
        handle0 = rscTableCreateOwn(handleTable5, rep);
      }
      
      dataView(memory0).setInt32(((arg0 >>> 0)) + 4, handle0, true);
    }
    _debugLog('[iface="wasi:cli/terminal-stderr@0.2.12", function="get-terminal-stderr"][Instruction::Return]', {
      funcName: 'get-terminal-stderr',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline64.fnName = 'wasi:cli/terminal-stderr@0.2.12#getTerminalStderr';
  
  const _trampoline65 = function(arg0) {
    _debugLog('[iface="wasi:clocks/wall-clock@0.2.12", function="now"] [Instruction::CallInterface] (sync, @ enter)');
    const hostProvided = true;
    
    let parentTask;
    let task;
    let subtask;
    
    const createTask = () => {
      const results = createNewCurrentTask({
        componentIdx: -1,
        isAsync: false,
        entryFnName: 'now$1',
        getCallbackFn: () => null,
        callbackFnName: null,
        errHandling: 'none',
        callingWasmExport: false,
      });
      task = results[0];
    };
    
    taskCreation: {
      parentTask = getCurrentTask(
      0,
      _getGlobalCurrentTaskMeta(0)?.taskID,
      )?.task;
      
      if (!parentTask) {
        createTask();
        break taskCreation;
      }
      
      createTask();
      
      if (hostProvided) {
        subtask = parentTask.getLatestSubtask();
        if (!subtask) {
          throw new Error(`Missing subtask (in parent task [${parentTask.id()}]) for host import, has the import been lowered? (ensure asyncImports are set properly)`);
        }
        task.setParentSubtask(subtask);
      }
    }
    
    const started = task.enterSync();
    let ret;
    
    
    try {
      ret = _withGlobalCurrentTaskMeta({
        componentIdx: task.componentIdx(),
        taskID: task.id(),
        fn: () => _trackHostOperation(() => now$1()),
      })
      ;
    } catch (err) {
      
      _debugLog('[Instruction::CallInterface] error during sync call', {
        taskID: task.id(),
        subtaskID: task.getParentSubtask()?.id(),
        err,
      });
      getOrCreateAsyncState(0).markTrapped(err);
      task.setErrored(err);
      task.reject(err);
      task.exit();
      throw err;
      
    }
    
    var {seconds: v0_0, nanoseconds: v0_1 } = ret;
    dataView(memory0).setBigInt64(((arg0 >>> 0)) + 0, toUint64(v0_0), true);
    dataView(memory0).setInt32(((arg0 >>> 0)) + 8, toUint32(v0_1), true);
    _debugLog('[iface="wasi:clocks/wall-clock@0.2.12", function="now"][Instruction::Return]', {
      funcName: 'now',
      paramCount: 0,
      async: false,
      postReturn: false
    });
    task.resolve([ret]);
    task.exit();
  }
  _trampoline65.fnName = 'wasi:clocks/wall-clock@0.2.12#now$1';
  let exports2;
  let callback_0;
  let postReturn0;
  let postReturn0Async;
  let callback_1;
  let callback_2;
  let callback_3;
  let callback_4;
  let callback_5;
  let callback_6;
  let callback_7;
  let callback_8;
  let callback_9;
  let callback_10;
  let callback_11;
  let callback_12;
  let callback_13;
  let callback_14;
  let callback_15;
  let callback_16;
  let callback_17;
  let callback_18;
  let callback_19;
  let callback_20;
  let callback_21;
  let callback_22;
  let callback_23;
  let callback_24;
  let callback_25;
  let callback_26;
  let callback_27;
  let callback_28;
  let callback_29;
  let callback_30;
  let callback_31;
  let callback_32;
  let reactor100StageCommandPage;
  
  async function stageCommandPage(arg0, arg1) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100StageCommandPage',
      getCallbackFn: () => callback_0,
      callbackFnName: callback_0,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(30);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var {owner: v0_0, generation: v0_1, commandIndex: v0_2, commandCount: v0_3, instance: v0_4, seq: v0_5, kind: v0_6, pageIndex: v0_7, pageCount: v0_8, itemCount: v0_9, metadata: v0_10 } = arg0;
          var val1 = arg1;
          var len1 = Array.isArray(val1) ? val1.length : val1.byteLength;
          var ptr1 = await realloc0Async(0, 0, 1, len1 * 1);
          
          let valData1;
          const valLenBytes1 = len1 * 1;
          if (Array.isArray(val1)) {
            // Regular array likely containing numbers, write values to memory
            let offset = 0;
            const dv1 = new DataView(memory0.buffer);
            for (const v of val1) {
              _requireValidNumericPrimitive.bind(null, 'u8')(v);
              dv1.setUint8(ptr1+ offset, v, true);
              offset += 1;
            }
          } else {
            // TypedArray / ArrayBuffer-like, direct copy
            valData1 = new Uint8Array(val1.buffer || val1, val1.byteOffset, valLenBytes1);
            const out1 = new Uint8Array(memory0.buffer, ptr1, valLenBytes1);
            out1.set(valData1);
          }
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="stage-command-page"][Instruction::CallWasm] enter', {
            funcName: 'stage-command-page',
            paramCount: 13,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100StageCommandPage(toUint64(v0_0), toUint64(v0_1), toUint32(v0_2), toUint32(v0_3), toUint32(v0_4), toUint64(v0_5), toUint8(v0_6), toUint32(v0_7), toUint32(v0_8), toUint32(v0_9), toUint32(v0_10), ptr1, len1),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="stage-command-page"][Instruction::AsyncTaskReturn]', {
            funcName: 'stage-command-page',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'stage-command-page',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'stage-command-page',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let reactor100StageColdPairPage;
  
  async function stageColdPairPage(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: false,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100StageColdPairPage',
      getCallbackFn: () => null,
      callbackFnName: null,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(false);
    task.setFuncTypeIsAsync(false);
    task.setReturnResultTypeIdx(30);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    return await _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var ptr0 = realloc0(0, 0, 8, 144);
          var {header: v1_0, pageIndex: v1_1, bytes: v1_2 } = arg0;
          var {lifetime: v2_0, transferGeneration: v2_1, descriptorSha256: v2_2, baselineFrontier: v2_3, packSha256: v2_4, sprSha256: v2_5, aggregateSha256: v2_6, packLength: v2_7, sprLength: v2_8, pageCount: v2_9 } = v1_0;
          var {activationGeneration: v3_0, instanceId: v3_1, guestLifetime: v3_2 } = v2_0;
          dataView(memory0).setBigInt64((ptr0) + 0, toUint64(v3_0), true);
          dataView(memory0).setInt32((ptr0) + 8, toUint32(v3_1), true);
          dataView(memory0).setBigInt64((ptr0) + 16, toUint64(v3_2), true);
          dataView(memory0).setBigInt64((ptr0) + 24, toUint64(v2_1), true);
          var val4 = v2_2;
          var len4 = Array.isArray(val4) ? val4.length : val4.byteLength;
          var ptr4 = realloc0(0, 0, 1, len4 * 1);
          
          let valData4;
          const valLenBytes4 = len4 * 1;
          if (Array.isArray(val4)) {
            // Regular array likely containing numbers, write values to memory
            let offset = 0;
            const dv4 = new DataView(memory0.buffer);
            for (const v of val4) {
              _requireValidNumericPrimitive.bind(null, 'u8')(v);
              dv4.setUint8(ptr4+ offset, v, true);
              offset += 1;
            }
          } else {
            // TypedArray / ArrayBuffer-like, direct copy
            valData4 = new Uint8Array(val4.buffer || val4, val4.byteOffset, valLenBytes4);
            const out4 = new Uint8Array(memory0.buffer, ptr4, valLenBytes4);
            out4.set(valData4);
          }
          
          dataView(memory0).setUint32((ptr0) + 36, len4, true);
          dataView(memory0).setUint32((ptr0) + 32, ptr4, true);
          var {documentId: v5_0, headEditOrdinal: v5_1, headEditId: v5_2, lastCommitSeq: v5_3, chainSha256: v5_4 } = v2_3;
          
          var encodeRes = _utf8AllocateAndEncode(v5_0, realloc0, memory0);
          var ptr6= encodeRes.ptr;
          var len6 = encodeRes.len;
          
          dataView(memory0).setUint32((ptr0) + 44, len6, true);
          dataView(memory0).setUint32((ptr0) + 40, ptr6, true);
          dataView(memory0).setBigInt64((ptr0) + 48, toUint64(v5_1), true);
          
          var encodeRes = _utf8AllocateAndEncode(v5_2, realloc0, memory0);
          var ptr7= encodeRes.ptr;
          var len7 = encodeRes.len;
          
          dataView(memory0).setUint32((ptr0) + 60, len7, true);
          dataView(memory0).setUint32((ptr0) + 56, ptr7, true);
          dataView(memory0).setBigInt64((ptr0) + 64, toUint64(v5_3), true);
          var val8 = v5_4;
          var len8 = Array.isArray(val8) ? val8.length : val8.byteLength;
          var ptr8 = realloc0(0, 0, 1, len8 * 1);
          
          let valData8;
          const valLenBytes8 = len8 * 1;
          if (Array.isArray(val8)) {
            // Regular array likely containing numbers, write values to memory
            let offset = 0;
            const dv8 = new DataView(memory0.buffer);
            for (const v of val8) {
              _requireValidNumericPrimitive.bind(null, 'u8')(v);
              dv8.setUint8(ptr8+ offset, v, true);
              offset += 1;
            }
          } else {
            // TypedArray / ArrayBuffer-like, direct copy
            valData8 = new Uint8Array(val8.buffer || val8, val8.byteOffset, valLenBytes8);
            const out8 = new Uint8Array(memory0.buffer, ptr8, valLenBytes8);
            out8.set(valData8);
          }
          
          dataView(memory0).setUint32((ptr0) + 76, len8, true);
          dataView(memory0).setUint32((ptr0) + 72, ptr8, true);
          var val9 = v2_4;
          var len9 = Array.isArray(val9) ? val9.length : val9.byteLength;
          var ptr9 = realloc0(0, 0, 1, len9 * 1);
          
          let valData9;
          const valLenBytes9 = len9 * 1;
          if (Array.isArray(val9)) {
            // Regular array likely containing numbers, write values to memory
            let offset = 0;
            const dv9 = new DataView(memory0.buffer);
            for (const v of val9) {
              _requireValidNumericPrimitive.bind(null, 'u8')(v);
              dv9.setUint8(ptr9+ offset, v, true);
              offset += 1;
            }
          } else {
            // TypedArray / ArrayBuffer-like, direct copy
            valData9 = new Uint8Array(val9.buffer || val9, val9.byteOffset, valLenBytes9);
            const out9 = new Uint8Array(memory0.buffer, ptr9, valLenBytes9);
            out9.set(valData9);
          }
          
          dataView(memory0).setUint32((ptr0) + 84, len9, true);
          dataView(memory0).setUint32((ptr0) + 80, ptr9, true);
          var val10 = v2_5;
          var len10 = Array.isArray(val10) ? val10.length : val10.byteLength;
          var ptr10 = realloc0(0, 0, 1, len10 * 1);
          
          let valData10;
          const valLenBytes10 = len10 * 1;
          if (Array.isArray(val10)) {
            // Regular array likely containing numbers, write values to memory
            let offset = 0;
            const dv10 = new DataView(memory0.buffer);
            for (const v of val10) {
              _requireValidNumericPrimitive.bind(null, 'u8')(v);
              dv10.setUint8(ptr10+ offset, v, true);
              offset += 1;
            }
          } else {
            // TypedArray / ArrayBuffer-like, direct copy
            valData10 = new Uint8Array(val10.buffer || val10, val10.byteOffset, valLenBytes10);
            const out10 = new Uint8Array(memory0.buffer, ptr10, valLenBytes10);
            out10.set(valData10);
          }
          
          dataView(memory0).setUint32((ptr0) + 92, len10, true);
          dataView(memory0).setUint32((ptr0) + 88, ptr10, true);
          var val11 = v2_6;
          var len11 = Array.isArray(val11) ? val11.length : val11.byteLength;
          var ptr11 = realloc0(0, 0, 1, len11 * 1);
          
          let valData11;
          const valLenBytes11 = len11 * 1;
          if (Array.isArray(val11)) {
            // Regular array likely containing numbers, write values to memory
            let offset = 0;
            const dv11 = new DataView(memory0.buffer);
            for (const v of val11) {
              _requireValidNumericPrimitive.bind(null, 'u8')(v);
              dv11.setUint8(ptr11+ offset, v, true);
              offset += 1;
            }
          } else {
            // TypedArray / ArrayBuffer-like, direct copy
            valData11 = new Uint8Array(val11.buffer || val11, val11.byteOffset, valLenBytes11);
            const out11 = new Uint8Array(memory0.buffer, ptr11, valLenBytes11);
            out11.set(valData11);
          }
          
          dataView(memory0).setUint32((ptr0) + 100, len11, true);
          dataView(memory0).setUint32((ptr0) + 96, ptr11, true);
          dataView(memory0).setBigInt64((ptr0) + 104, toUint64(v2_7), true);
          dataView(memory0).setBigInt64((ptr0) + 112, toUint64(v2_8), true);
          dataView(memory0).setInt32((ptr0) + 120, toUint32(v2_9), true);
          dataView(memory0).setInt32((ptr0) + 128, toUint32(v1_1), true);
          var val12 = v1_2;
          var len12 = Array.isArray(val12) ? val12.length : val12.byteLength;
          var ptr12 = realloc0(0, 0, 1, len12 * 1);
          
          let valData12;
          const valLenBytes12 = len12 * 1;
          if (Array.isArray(val12)) {
            // Regular array likely containing numbers, write values to memory
            let offset = 0;
            const dv12 = new DataView(memory0.buffer);
            for (const v of val12) {
              _requireValidNumericPrimitive.bind(null, 'u8')(v);
              dv12.setUint8(ptr12+ offset, v, true);
              offset += 1;
            }
          } else {
            // TypedArray / ArrayBuffer-like, direct copy
            valData12 = new Uint8Array(val12.buffer || val12, val12.byteOffset, valLenBytes12);
            const out12 = new Uint8Array(memory0.buffer, ptr12, valLenBytes12);
            out12.set(valData12);
          }
          
          dataView(memory0).setUint32((ptr0) + 136, len12, true);
          dataView(memory0).setUint32((ptr0) + 132, ptr12, true);
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="stage-cold-pair-page"][Instruction::CallWasm] enter', {
            funcName: 'stage-cold-pair-page',
            paramCount: 1,
            async: false,
            postReturn: true,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100StageColdPairPage(ptr0),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          let variant15;
          switch (dataView(memory0).getUint8(((ret >>> 0)) + 0, true)) {
            case 0: {
              variant15= {
                tag: 'ok',
                val: undefined
              };
              break;
            }
            case 1: {
              let variant14;
              switch (dataView(memory0).getUint8(((ret >>> 0)) + 4, true)) {
                case 0: {
                  var ptr13 = dataView(memory0).getUint32(((ret >>> 0)) + 8, true) >>> 0;
                  var len13 = dataView(memory0).getUint32(((ret >>> 0)) + 12, true);
                  if (ptr13 < 0 || len13 < 0 || len13 > 268435455 || ptr13 > memory0.buffer.byteLength || len13 > Math.floor((memory0.buffer.byteLength - ptr13) / 1)) throw new WebAssemblyRuntimeError('wasm trap: out of bounds memory access');
                  if (ptr13 % 1 !== 0) throw new TypeError(`list pointer [${ptr13}] is not aligned to 1`);
                  var result13 = new Uint8Array(memory0.buffer.slice(ptr13, ptr13 + len13 * 1));
                  variant14= {
                    tag: 'fault',
                    val: result13
                  };
                  break;
                }
                case 1: {
                  variant14= {
                    tag: 'operation-refusal',
                    val: dataView(memory0).getInt32(((ret >>> 0)) + 8, true) >>> 0
                  };
                  break;
                }
                default: {
                  throw new TypeError('invalid variant discriminant for PluginError');
                }
              }
              variant15= {
                tag: 'err',
                val: variant14
              };
              break;
            }
            default: {
              throw new TypeError('invalid variant discriminant for expected');
            }
          }
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="stage-cold-pair-page"][Instruction::Return]', {
            funcName: 'stage-cold-pair-page',
            paramCount: 1,
            async: false,
            postReturn: true
          });
          const retCopy = variant15;
          task.resolve([retCopy.val]);
          
          let cstate = getOrCreateAsyncState(0);
          cstate.mayLeave = false;
          postReturn0(ret);
          cstate.mayLeave = true;
          task.exit();
          
          
          
          if (typeof retCopy === 'object' && retCopy.tag === 'err') {
            throw new ComponentError(retCopy.val);
          }
          return retCopy.val;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
  }
  let reactor100StageActorContextBudget;
  
  async function stageActorContextBudget(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: false,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100StageActorContextBudget',
      getCallbackFn: () => null,
      callbackFnName: null,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(false);
    task.setFuncTypeIsAsync(false);
    task.setReturnResultTypeIdx(1);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    return await _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var ptr0 = realloc0(0, 0, 8, 152);
          var {input: v1_0, retainedPolicy: v1_1, fuel: v1_2, deadlineUs: v1_3, cancelled: v1_4 } = arg0;
          var {operation: v2_0, generation: v2_1, epoch: v2_2, work: v2_3, grant: v2_4 } = v1_0;
          dataView(memory0).setBigInt64((ptr0) + 0, toUint64(v2_0), true);
          dataView(memory0).setBigInt64((ptr0) + 8, toUint64(v2_1), true);
          dataView(memory0).setBigInt64((ptr0) + 16, toUint64(v2_2), true);
          var {clockBinding: v3_0, absoluteDeadlineUs: v3_1, fuel: v3_2 } = v2_3;
          dataView(memory0).setBigInt64((ptr0) + 24, toUint64(v3_0), true);
          dataView(memory0).setBigInt64((ptr0) + 32, toUint64(v3_1), true);
          dataView(memory0).setBigInt64((ptr0) + 40, toUint64(v3_2), true);
          var {maximumItems: v4_0, maximumCopyBytes: v4_1, maximumCapacityBytes: v4_2, maximumReleaseBytes: v4_3, maximumDepth: v4_4 } = v2_4;
          dataView(memory0).setBigInt64((ptr0) + 48, toUint64(v4_0), true);
          dataView(memory0).setBigInt64((ptr0) + 56, toUint64(v4_1), true);
          dataView(memory0).setBigInt64((ptr0) + 64, toUint64(v4_2), true);
          dataView(memory0).setBigInt64((ptr0) + 72, toUint64(v4_3), true);
          dataView(memory0).setBigInt64((ptr0) + 80, toUint64(v4_4), true);
          var {maximumItems: v5_0, maximumCopyBytes: v5_1, maximumCapacityBytes: v5_2, maximumReleaseBytes: v5_3, maximumDepth: v5_4 } = v1_1;
          dataView(memory0).setBigInt64((ptr0) + 88, toUint64(v5_0), true);
          dataView(memory0).setBigInt64((ptr0) + 96, toUint64(v5_1), true);
          dataView(memory0).setBigInt64((ptr0) + 104, toUint64(v5_2), true);
          dataView(memory0).setBigInt64((ptr0) + 112, toUint64(v5_3), true);
          dataView(memory0).setBigInt64((ptr0) + 120, toUint64(v5_4), true);
          dataView(memory0).setBigInt64((ptr0) + 128, toUint64(v1_2), true);
          dataView(memory0).setBigInt64((ptr0) + 136, toUint64(v1_3), true);
          dataView(memory0).setInt8((ptr0) + 144, v1_4 ? 1 : 0, true);
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="stage-actor-context-budget"][Instruction::CallWasm] enter', {
            funcName: 'stage-actor-context-budget',
            paramCount: 1,
            async: false,
            postReturn: false,
          });
          
          let ret;
          
          try {
            await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100StageActorContextBudget(ptr0),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="stage-actor-context-budget"][Instruction::Return]', {
            funcName: 'stage-actor-context-budget',
            paramCount: 0,
            async: false,
            postReturn: false
          });
          task.resolve([ret]);
          task.exit();
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
  }
  let reactor100AdmitActorContext;
  
  async function admitActorContext() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100AdmitActorContext',
      getCallbackFn: () => callback_1,
      callbackFnName: callback_1,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(50);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="admit-actor-context"][Instruction::CallWasm] enter', {
            funcName: 'admit-actor-context',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100AdmitActorContext(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="admit-actor-context"][Instruction::AsyncTaskReturn]', {
            funcName: 'admit-actor-context',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'admit-actor-context',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'admit-actor-context',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let reactor100AdmitActorInput;
  
  async function admitActorInput(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100AdmitActorInput',
      getCallbackFn: () => callback_2,
      callbackFnName: callback_2,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(48);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var variant1 = arg0;
          let variant1_0;
          let variant1_1;
          let variant1_2;
          if (variant1 === null || variant1=== undefined) {
            variant1_0 = 0;
            variant1_1 = 0;
            variant1_2 = 0;
          } else {
            const e = variant1;
            var val0 = e;
            var len0 = Array.isArray(val0) ? val0.length : val0.byteLength;
            var ptr0 = await realloc0Async(0, 0, 1, len0 * 1);
            
            let valData0;
            const valLenBytes0 = len0 * 1;
            if (Array.isArray(val0)) {
              // Regular array likely containing numbers, write values to memory
              let offset = 0;
              const dv0 = new DataView(memory0.buffer);
              for (const v of val0) {
                _requireValidNumericPrimitive.bind(null, 'u8')(v);
                dv0.setUint8(ptr0+ offset, v, true);
                offset += 1;
              }
            } else {
              // TypedArray / ArrayBuffer-like, direct copy
              valData0 = new Uint8Array(val0.buffer || val0, val0.byteOffset, valLenBytes0);
              const out0 = new Uint8Array(memory0.buffer, ptr0, valLenBytes0);
              out0.set(valData0);
            }
            
            variant1_0 = 1;
            variant1_1 = ptr0;
            variant1_2 = len0;
          }
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="admit-actor-input"][Instruction::CallWasm] enter', {
            funcName: 'admit-actor-input',
            paramCount: 3,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100AdmitActorInput(variant1_0, variant1_1, variant1_2),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="admit-actor-input"][Instruction::AsyncTaskReturn]', {
            funcName: 'admit-actor-input',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'admit-actor-input',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'admit-actor-input',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let reactor100CloseActorContext;
  
  async function closeActorContext() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100CloseActorContext',
      getCallbackFn: () => callback_3,
      callbackFnName: callback_3,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(49);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="close-actor-context"][Instruction::CallWasm] enter', {
            funcName: 'close-actor-context',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100CloseActorContext(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="close-actor-context"][Instruction::AsyncTaskReturn]', {
            funcName: 'close-actor-context',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'close-actor-context',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'close-actor-context',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let reactor100CloseActorOutput;
  
  async function closeActorOutput() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100CloseActorOutput',
      getCallbackFn: () => callback_4,
      callbackFnName: callback_4,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(49);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="close-actor-output"][Instruction::CallWasm] enter', {
            funcName: 'close-actor-output',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100CloseActorOutput(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="close-actor-output"][Instruction::AsyncTaskReturn]', {
            funcName: 'close-actor-output',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'close-actor-output',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'close-actor-output',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let reactor100Poll;
  
  async function poll$1() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100Poll',
      getCallbackFn: () => callback_5,
      callbackFnName: callback_5,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(47);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="poll"][Instruction::CallWasm] enter', {
            funcName: 'poll',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100Poll(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="poll"][Instruction::AsyncTaskReturn]', {
            funcName: 'poll',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'poll',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'poll',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let reactor100ChannelVersion;
  
  async function channelVersion() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'reactor100ChannelVersion',
      getCallbackFn: () => callback_6,
      callbackFnName: callback_6,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(5);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (null!== null) {
      task.setReturnMemoryIdx(null);
      task.setReturnMemory((() => null)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="channel-version"][Instruction::CallWasm] enter', {
            funcName: 'channel-version',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => reactor100ChannelVersion(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/reactor@1.0.0", function="channel-version"][Instruction::AsyncTaskReturn]', {
            funcName: 'channel-version',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'channel-version',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'channel-version',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100StageJobBudget;
  
  async function stageJobBudget(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: false,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100StageJobBudget',
      getCallbackFn: () => null,
      callbackFnName: null,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(false);
    task.setFuncTypeIsAsync(false);
    task.setReturnResultTypeIdx(1);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    return await _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var ptr0 = realloc0(0, 0, 8, 152);
          var {input: v1_0, retainedPolicy: v1_1, fuel: v1_2, deadlineUs: v1_3, cancelled: v1_4 } = arg0;
          var {operation: v2_0, generation: v2_1, epoch: v2_2, work: v2_3, grant: v2_4 } = v1_0;
          dataView(memory0).setBigInt64((ptr0) + 0, toUint64(v2_0), true);
          dataView(memory0).setBigInt64((ptr0) + 8, toUint64(v2_1), true);
          dataView(memory0).setBigInt64((ptr0) + 16, toUint64(v2_2), true);
          var {clockBinding: v3_0, absoluteDeadlineUs: v3_1, fuel: v3_2 } = v2_3;
          dataView(memory0).setBigInt64((ptr0) + 24, toUint64(v3_0), true);
          dataView(memory0).setBigInt64((ptr0) + 32, toUint64(v3_1), true);
          dataView(memory0).setBigInt64((ptr0) + 40, toUint64(v3_2), true);
          var {maximumItems: v4_0, maximumCopyBytes: v4_1, maximumCapacityBytes: v4_2, maximumReleaseBytes: v4_3, maximumDepth: v4_4 } = v2_4;
          dataView(memory0).setBigInt64((ptr0) + 48, toUint64(v4_0), true);
          dataView(memory0).setBigInt64((ptr0) + 56, toUint64(v4_1), true);
          dataView(memory0).setBigInt64((ptr0) + 64, toUint64(v4_2), true);
          dataView(memory0).setBigInt64((ptr0) + 72, toUint64(v4_3), true);
          dataView(memory0).setBigInt64((ptr0) + 80, toUint64(v4_4), true);
          var {maximumItems: v5_0, maximumCopyBytes: v5_1, maximumCapacityBytes: v5_2, maximumReleaseBytes: v5_3, maximumDepth: v5_4 } = v1_1;
          dataView(memory0).setBigInt64((ptr0) + 88, toUint64(v5_0), true);
          dataView(memory0).setBigInt64((ptr0) + 96, toUint64(v5_1), true);
          dataView(memory0).setBigInt64((ptr0) + 104, toUint64(v5_2), true);
          dataView(memory0).setBigInt64((ptr0) + 112, toUint64(v5_3), true);
          dataView(memory0).setBigInt64((ptr0) + 120, toUint64(v5_4), true);
          dataView(memory0).setBigInt64((ptr0) + 128, toUint64(v1_2), true);
          dataView(memory0).setBigInt64((ptr0) + 136, toUint64(v1_3), true);
          dataView(memory0).setInt8((ptr0) + 144, v1_4 ? 1 : 0, true);
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="stage-job-budget"][Instruction::CallWasm] enter', {
            funcName: 'stage-job-budget',
            paramCount: 1,
            async: false,
            postReturn: false,
          });
          
          let ret;
          
          try {
            await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100StageJobBudget(ptr0),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="stage-job-budget"][Instruction::Return]', {
            funcName: 'stage-job-budget',
            paramCount: 0,
            async: false,
            postReturn: false
          });
          task.resolve([ret]);
          task.exit();
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
  }
  let jobs100StartJob;
  
  async function startJob(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100StartJob',
      getCallbackFn: () => callback_7,
      callbackFnName: callback_7,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(33);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="start-job"][Instruction::CallWasm] enter', {
            funcName: 'start-job',
            paramCount: 1,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100StartJob(toUint64(arg0)),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="start-job"][Instruction::AsyncTaskReturn]', {
            funcName: 'start-job',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'start-job',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'start-job',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100StepJob;
  
  async function stepJob(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100StepJob',
      getCallbackFn: () => callback_8,
      callbackFnName: callback_8,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(32);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="step-job"][Instruction::CallWasm] enter', {
            funcName: 'step-job',
            paramCount: 1,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100StepJob(toUint64(arg0)),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="step-job"][Instruction::AsyncTaskReturn]', {
            funcName: 'step-job',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'step-job',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'step-job',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100ReadJobOutput;
  
  async function readJobOutput(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100ReadJobOutput',
      getCallbackFn: () => callback_9,
      callbackFnName: callback_9,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(34);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="read-job-output"][Instruction::CallWasm] enter', {
            funcName: 'read-job-output',
            paramCount: 1,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100ReadJobOutput(toUint64(arg0)),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="read-job-output"][Instruction::AsyncTaskReturn]', {
            funcName: 'read-job-output',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'read-job-output',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'read-job-output',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100AcknowledgeJobOutput;
  
  async function acknowledgeJobOutput(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100AcknowledgeJobOutput',
      getCallbackFn: () => callback_10,
      callbackFnName: callback_10,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(37);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="acknowledge-job-output"][Instruction::CallWasm] enter', {
            funcName: 'acknowledge-job-output',
            paramCount: 1,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100AcknowledgeJobOutput(toUint64(arg0)),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="acknowledge-job-output"][Instruction::AsyncTaskReturn]', {
            funcName: 'acknowledge-job-output',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'acknowledge-job-output',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'acknowledge-job-output',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100CancelJob;
  
  async function cancelJob(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100CancelJob',
      getCallbackFn: () => callback_11,
      callbackFnName: callback_11,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(33);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="cancel-job"][Instruction::CallWasm] enter', {
            funcName: 'cancel-job',
            paramCount: 1,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100CancelJob(toUint64(arg0)),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="cancel-job"][Instruction::AsyncTaskReturn]', {
            funcName: 'cancel-job',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'cancel-job',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'cancel-job',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100CloseJobs;
  
  async function closeJobs() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100CloseJobs',
      getCallbackFn: () => callback_12,
      callbackFnName: callback_12,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(33);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="close-jobs"][Instruction::CallWasm] enter', {
            funcName: 'close-jobs',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100CloseJobs(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="close-jobs"][Instruction::AsyncTaskReturn]', {
            funcName: 'close-jobs',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'close-jobs',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'close-jobs',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100PublishActorFailure;
  
  async function publishActorFailure(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100PublishActorFailure',
      getCallbackFn: () => callback_13,
      callbackFnName: callback_13,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(36);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var {failedEpoch: v0_0, callKind: v0_1 } = arg0;
          var val1 = v0_1;
          let enum1;
          switch (val1) {
            case 'allocate': {
              enum1 = 0;
              break;
            }
            case 'deallocate': {
              enum1 = 1;
              break;
            }
            case 'channel-version': {
              enum1 = 2;
              break;
            }
            case 'checkpoint': {
              enum1 = 3;
              break;
            }
            case 'restore': {
              enum1 = 4;
              break;
            }
            case 'describe': {
              enum1 = 5;
              break;
            }
            case 'cancel-job': {
              enum1 = 6;
              break;
            }
            case 'admit-actor-input': {
              enum1 = 7;
              break;
            }
            case 'publish-actor-failure': {
              enum1 = 8;
              break;
            }
            case 'read-actor-failure': {
              enum1 = 9;
              break;
            }
            case 'borrow-actor-failure': {
              enum1 = 10;
              break;
            }
            case 'acknowledge-actor-failure-chunk': {
              enum1 = 11;
              break;
            }
            case 'acknowledge-actor-failure': {
              enum1 = 12;
              break;
            }
            case 'start-job': {
              enum1 = 13;
              break;
            }
            case 'step-job': {
              enum1 = 14;
              break;
            }
            case 'read-job-output': {
              enum1 = 15;
              break;
            }
            case 'acknowledge-job-output': {
              enum1 = 16;
              break;
            }
            case 'close-jobs': {
              enum1 = 17;
              break;
            }
            case 'borrow-job-output': {
              enum1 = 18;
              break;
            }
            case 'acknowledge-job-output-chunk': {
              enum1 = 19;
              break;
            }
            case 'poll': {
              enum1 = 20;
              break;
            }
            case 'admit-actor-context': {
              enum1 = 21;
              break;
            }
            case 'close-actor-context': {
              enum1 = 22;
              break;
            }
            case 'close-actor-output': {
              enum1 = 23;
              break;
            }
            case 'pack-schema-hash': {
              enum1 = 24;
              break;
            }
            case 'genesis': {
              enum1 = 25;
              break;
            }
            case 'print-mirror': {
              enum1 = 26;
              break;
            }
            case 'apply-ops': {
              enum1 = 27;
              break;
            }
            case 'replay-envelopes': {
              enum1 = 28;
              break;
            }
            case 'sqlite-schema': {
              enum1 = 29;
              break;
            }
            case 'sqlite-export': {
              enum1 = 30;
              break;
            }
            case 'sqlite-import': {
              enum1 = 31;
              break;
            }
            case 'sqlite-take-payload': {
              enum1 = 32;
              break;
            }
            case 'sqlite-take-file': {
              enum1 = 33;
              break;
            }
            case 'sqlite-close': {
              enum1 = 34;
              break;
            }
            case 'sqlite-retirement': {
              enum1 = 35;
              break;
            }
            default: {
              if ((v0_1) instanceof Error) {
                console.error(v0_1);
              }
              
              throw new TypeError(`"${val1}" is not one of the cases of actor-failure-call-kind`);
            }
          }
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="publish-actor-failure"][Instruction::CallWasm] enter', {
            funcName: 'publish-actor-failure',
            paramCount: 2,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100PublishActorFailure(toUint64(v0_0), enum1),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="publish-actor-failure"][Instruction::AsyncTaskReturn]', {
            funcName: 'publish-actor-failure',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'publish-actor-failure',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'publish-actor-failure',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100ReadActorFailure;
  
  async function readActorFailure(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100ReadActorFailure',
      getCallbackFn: () => callback_14,
      callbackFnName: callback_14,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(35);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var {failedEpoch: v0_0, callKind: v0_1 } = arg0;
          var val1 = v0_1;
          let enum1;
          switch (val1) {
            case 'allocate': {
              enum1 = 0;
              break;
            }
            case 'deallocate': {
              enum1 = 1;
              break;
            }
            case 'channel-version': {
              enum1 = 2;
              break;
            }
            case 'checkpoint': {
              enum1 = 3;
              break;
            }
            case 'restore': {
              enum1 = 4;
              break;
            }
            case 'describe': {
              enum1 = 5;
              break;
            }
            case 'cancel-job': {
              enum1 = 6;
              break;
            }
            case 'admit-actor-input': {
              enum1 = 7;
              break;
            }
            case 'publish-actor-failure': {
              enum1 = 8;
              break;
            }
            case 'read-actor-failure': {
              enum1 = 9;
              break;
            }
            case 'borrow-actor-failure': {
              enum1 = 10;
              break;
            }
            case 'acknowledge-actor-failure-chunk': {
              enum1 = 11;
              break;
            }
            case 'acknowledge-actor-failure': {
              enum1 = 12;
              break;
            }
            case 'start-job': {
              enum1 = 13;
              break;
            }
            case 'step-job': {
              enum1 = 14;
              break;
            }
            case 'read-job-output': {
              enum1 = 15;
              break;
            }
            case 'acknowledge-job-output': {
              enum1 = 16;
              break;
            }
            case 'close-jobs': {
              enum1 = 17;
              break;
            }
            case 'borrow-job-output': {
              enum1 = 18;
              break;
            }
            case 'acknowledge-job-output-chunk': {
              enum1 = 19;
              break;
            }
            case 'poll': {
              enum1 = 20;
              break;
            }
            case 'admit-actor-context': {
              enum1 = 21;
              break;
            }
            case 'close-actor-context': {
              enum1 = 22;
              break;
            }
            case 'close-actor-output': {
              enum1 = 23;
              break;
            }
            case 'pack-schema-hash': {
              enum1 = 24;
              break;
            }
            case 'genesis': {
              enum1 = 25;
              break;
            }
            case 'print-mirror': {
              enum1 = 26;
              break;
            }
            case 'apply-ops': {
              enum1 = 27;
              break;
            }
            case 'replay-envelopes': {
              enum1 = 28;
              break;
            }
            case 'sqlite-schema': {
              enum1 = 29;
              break;
            }
            case 'sqlite-export': {
              enum1 = 30;
              break;
            }
            case 'sqlite-import': {
              enum1 = 31;
              break;
            }
            case 'sqlite-take-payload': {
              enum1 = 32;
              break;
            }
            case 'sqlite-take-file': {
              enum1 = 33;
              break;
            }
            case 'sqlite-close': {
              enum1 = 34;
              break;
            }
            case 'sqlite-retirement': {
              enum1 = 35;
              break;
            }
            default: {
              if ((v0_1) instanceof Error) {
                console.error(v0_1);
              }
              
              throw new TypeError(`"${val1}" is not one of the cases of actor-failure-call-kind`);
            }
          }
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="read-actor-failure"][Instruction::CallWasm] enter', {
            funcName: 'read-actor-failure',
            paramCount: 2,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100ReadActorFailure(toUint64(v0_0), enum1),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="read-actor-failure"][Instruction::AsyncTaskReturn]', {
            funcName: 'read-actor-failure',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'read-actor-failure',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'read-actor-failure',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100AcknowledgeActorFailure;
  
  async function acknowledgeActorFailure(arg0) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100AcknowledgeActorFailure',
      getCallbackFn: () => callback_15,
      callbackFnName: callback_15,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(38);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          var {failedEpoch: v0_0, callKind: v0_1 } = arg0;
          var val1 = v0_1;
          let enum1;
          switch (val1) {
            case 'allocate': {
              enum1 = 0;
              break;
            }
            case 'deallocate': {
              enum1 = 1;
              break;
            }
            case 'channel-version': {
              enum1 = 2;
              break;
            }
            case 'checkpoint': {
              enum1 = 3;
              break;
            }
            case 'restore': {
              enum1 = 4;
              break;
            }
            case 'describe': {
              enum1 = 5;
              break;
            }
            case 'cancel-job': {
              enum1 = 6;
              break;
            }
            case 'admit-actor-input': {
              enum1 = 7;
              break;
            }
            case 'publish-actor-failure': {
              enum1 = 8;
              break;
            }
            case 'read-actor-failure': {
              enum1 = 9;
              break;
            }
            case 'borrow-actor-failure': {
              enum1 = 10;
              break;
            }
            case 'acknowledge-actor-failure-chunk': {
              enum1 = 11;
              break;
            }
            case 'acknowledge-actor-failure': {
              enum1 = 12;
              break;
            }
            case 'start-job': {
              enum1 = 13;
              break;
            }
            case 'step-job': {
              enum1 = 14;
              break;
            }
            case 'read-job-output': {
              enum1 = 15;
              break;
            }
            case 'acknowledge-job-output': {
              enum1 = 16;
              break;
            }
            case 'close-jobs': {
              enum1 = 17;
              break;
            }
            case 'borrow-job-output': {
              enum1 = 18;
              break;
            }
            case 'acknowledge-job-output-chunk': {
              enum1 = 19;
              break;
            }
            case 'poll': {
              enum1 = 20;
              break;
            }
            case 'admit-actor-context': {
              enum1 = 21;
              break;
            }
            case 'close-actor-context': {
              enum1 = 22;
              break;
            }
            case 'close-actor-output': {
              enum1 = 23;
              break;
            }
            case 'pack-schema-hash': {
              enum1 = 24;
              break;
            }
            case 'genesis': {
              enum1 = 25;
              break;
            }
            case 'print-mirror': {
              enum1 = 26;
              break;
            }
            case 'apply-ops': {
              enum1 = 27;
              break;
            }
            case 'replay-envelopes': {
              enum1 = 28;
              break;
            }
            case 'sqlite-schema': {
              enum1 = 29;
              break;
            }
            case 'sqlite-export': {
              enum1 = 30;
              break;
            }
            case 'sqlite-import': {
              enum1 = 31;
              break;
            }
            case 'sqlite-take-payload': {
              enum1 = 32;
              break;
            }
            case 'sqlite-take-file': {
              enum1 = 33;
              break;
            }
            case 'sqlite-close': {
              enum1 = 34;
              break;
            }
            case 'sqlite-retirement': {
              enum1 = 35;
              break;
            }
            default: {
              if ((v0_1) instanceof Error) {
                console.error(v0_1);
              }
              
              throw new TypeError(`"${val1}" is not one of the cases of actor-failure-call-kind`);
            }
          }
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="acknowledge-actor-failure"][Instruction::CallWasm] enter', {
            funcName: 'acknowledge-actor-failure',
            paramCount: 2,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100AcknowledgeActorFailure(toUint64(v0_0), enum1),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="acknowledge-actor-failure"][Instruction::AsyncTaskReturn]', {
            funcName: 'acknowledge-actor-failure',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'acknowledge-actor-failure',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'acknowledge-actor-failure',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100TakeSegmentedDownloadChunk;
  
  async function takeSegmentedDownloadChunk(arg0, arg1) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100TakeSegmentedDownloadChunk',
      getCallbackFn: () => callback_16,
      callbackFnName: callback_16,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(39);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="take-segmented-download-chunk"][Instruction::CallWasm] enter', {
            funcName: 'take-segmented-download-chunk',
            paramCount: 2,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100TakeSegmentedDownloadChunk(toUint32(arg0), toUint64(arg1)),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="take-segmented-download-chunk"][Instruction::AsyncTaskReturn]', {
            funcName: 'take-segmented-download-chunk',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'take-segmented-download-chunk',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'take-segmented-download-chunk',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let jobs100RetireSegmentedDownload;
  
  async function retireSegmentedDownload(arg0, arg1) {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'jobs100RetireSegmentedDownload',
      getCallbackFn: () => callback_17,
      callbackFnName: callback_17,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(30);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="retire-segmented-download"][Instruction::CallWasm] enter', {
            funcName: 'retire-segmented-download',
            paramCount: 2,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => jobs100RetireSegmentedDownload(toUint32(arg0), toUint64(arg1)),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/jobs@1.0.0", function="retire-segmented-download"][Instruction::AsyncTaskReturn]', {
            funcName: 'retire-segmented-download',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'retire-segmented-download',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'retire-segmented-download',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let checkpoint100Checkpoint;
  
  async function checkpoint() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'checkpoint100Checkpoint',
      getCallbackFn: () => callback_18,
      callbackFnName: callback_18,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(31);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/checkpoint@1.0.0", function="checkpoint"][Instruction::CallWasm] enter', {
            funcName: 'checkpoint',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => checkpoint100Checkpoint(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/checkpoint@1.0.0", function="checkpoint"][Instruction::AsyncTaskReturn]', {
            funcName: 'checkpoint',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'checkpoint',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'checkpoint',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let checkpoint100Restore;
  
  async function restore() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'checkpoint100Restore',
      getCallbackFn: () => callback_19,
      callbackFnName: callback_19,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(30);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/checkpoint@1.0.0", function="restore"][Instruction::CallWasm] enter', {
            funcName: 'restore',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => checkpoint100Restore(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/checkpoint@1.0.0", function="restore"][Instruction::AsyncTaskReturn]', {
            funcName: 'restore',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'restore',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'restore',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let describe100Describe;
  
  async function describe() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'describe100Describe',
      getCallbackFn: () => callback_20,
      callbackFnName: callback_20,
      errHandling: 'none',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(8);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/describe@1.0.0", function="describe"][Instruction::CallWasm] enter', {
            funcName: 'describe',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => describe100Describe(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/describe@1.0.0", function="describe"][Instruction::AsyncTaskReturn]', {
            funcName: 'describe',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'describe',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'describe',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100SqliteSchema;
  
  async function sqliteSchema() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100SqliteSchema',
      getCallbackFn: () => callback_21,
      callbackFnName: callback_21,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(45);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-schema"][Instruction::CallWasm] enter', {
            funcName: 'sqlite-schema',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100SqliteSchema(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-schema"][Instruction::AsyncTaskReturn]', {
            funcName: 'sqlite-schema',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'sqlite-schema',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'sqlite-schema',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100SqliteExport;
  
  async function sqliteExport() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100SqliteExport',
      getCallbackFn: () => callback_22,
      callbackFnName: callback_22,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(43);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-export"][Instruction::CallWasm] enter', {
            funcName: 'sqlite-export',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100SqliteExport(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-export"][Instruction::AsyncTaskReturn]', {
            funcName: 'sqlite-export',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'sqlite-export',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'sqlite-export',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100SqliteImport;
  
  async function sqliteImport() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100SqliteImport',
      getCallbackFn: () => callback_23,
      callbackFnName: callback_23,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(44);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-import"][Instruction::CallWasm] enter', {
            funcName: 'sqlite-import',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100SqliteImport(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-import"][Instruction::AsyncTaskReturn]', {
            funcName: 'sqlite-import',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'sqlite-import',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'sqlite-import',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100SqliteTakeFile;
  
  async function sqliteTakeFile() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100SqliteTakeFile',
      getCallbackFn: () => callback_24,
      callbackFnName: callback_24,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(43);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-take-file"][Instruction::CallWasm] enter', {
            funcName: 'sqlite-take-file',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100SqliteTakeFile(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-take-file"][Instruction::AsyncTaskReturn]', {
            funcName: 'sqlite-take-file',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'sqlite-take-file',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'sqlite-take-file',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100SqliteTakePayload;
  
  async function sqliteTakePayload() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100SqliteTakePayload',
      getCallbackFn: () => callback_25,
      callbackFnName: callback_25,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(44);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-take-payload"][Instruction::CallWasm] enter', {
            funcName: 'sqlite-take-payload',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100SqliteTakePayload(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-take-payload"][Instruction::AsyncTaskReturn]', {
            funcName: 'sqlite-take-payload',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'sqlite-take-payload',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'sqlite-take-payload',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100SqliteRetirement;
  
  async function sqliteRetirement() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100SqliteRetirement',
      getCallbackFn: () => callback_26,
      callbackFnName: callback_26,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(46);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-retirement"][Instruction::CallWasm] enter', {
            funcName: 'sqlite-retirement',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100SqliteRetirement(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-retirement"][Instruction::AsyncTaskReturn]', {
            funcName: 'sqlite-retirement',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'sqlite-retirement',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'sqlite-retirement',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100SqliteClose;
  
  async function sqliteClose() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100SqliteClose',
      getCallbackFn: () => callback_27,
      callbackFnName: callback_27,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(42);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-close"][Instruction::CallWasm] enter', {
            funcName: 'sqlite-close',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100SqliteClose(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="sqlite-close"][Instruction::AsyncTaskReturn]', {
            funcName: 'sqlite-close',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'sqlite-close',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'sqlite-close',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100PackSchemaHash;
  
  async function packSchemaHash() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100PackSchemaHash',
      getCallbackFn: () => callback_28,
      callbackFnName: callback_28,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(31);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="pack-schema-hash"][Instruction::CallWasm] enter', {
            funcName: 'pack-schema-hash',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100PackSchemaHash(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="pack-schema-hash"][Instruction::AsyncTaskReturn]', {
            funcName: 'pack-schema-hash',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'pack-schema-hash',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'pack-schema-hash',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100Genesis;
  
  async function genesis() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100Genesis',
      getCallbackFn: () => callback_29,
      callbackFnName: callback_29,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(40);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="genesis"][Instruction::CallWasm] enter', {
            funcName: 'genesis',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100Genesis(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="genesis"][Instruction::AsyncTaskReturn]', {
            funcName: 'genesis',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'genesis',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'genesis',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100PrintMirror;
  
  async function printMirror() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100PrintMirror',
      getCallbackFn: () => callback_30,
      callbackFnName: callback_30,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(41);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="print-mirror"][Instruction::CallWasm] enter', {
            funcName: 'print-mirror',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100PrintMirror(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="print-mirror"][Instruction::AsyncTaskReturn]', {
            funcName: 'print-mirror',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'print-mirror',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'print-mirror',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100ApplyOps;
  
  async function applyOps() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100ApplyOps',
      getCallbackFn: () => callback_31,
      callbackFnName: callback_31,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(40);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="apply-ops"][Instruction::CallWasm] enter', {
            funcName: 'apply-ops',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100ApplyOps(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="apply-ops"][Instruction::AsyncTaskReturn]', {
            funcName: 'apply-ops',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'apply-ops',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'apply-ops',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  let codec100ReplayEnvelopes;
  
  async function replayEnvelopes() {
    
    const hostProvided = false;
    getOrCreateAsyncState(0).throwIfTrapped();
    
    const [task, _wasm_call_currentTaskID] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: true,
      isManualAsync: true,
      preserveFutureResult: false,
      entryFnName: 'codec100ReplayEnvelopes',
      getCallbackFn: () => callback_32,
      callbackFnName: callback_32,
      errHandling: 'throw-result-err',
      callingWasmExport: true,
    });
    task.setCalleeIsAsync(true);
    task.setFuncTypeIsAsync(true);
    task.setReturnResultTypeIdx(40);
    
    
    const started = await task.enter();
    if (!started) {
      _debugLog('[Instruction::AsyncTaskReturn] failed to enter task', {
        taskID: task.id(),
        subtaskID: task.currentSubtask()?.id(),
      });
      // (the deadlock detector records why entry was given up on)
      throw task.isErrored() ?? new Error("failed to enter task");
    }
    // The store may have trapped while this task waited to enter: nothing
    // runs after a trap (Canonical ABI), so this call fails too.
    try {
      getOrCreateAsyncState(0).throwIfInterrupted();
    } catch (err) {
      task.setErrored(err);
      task.reject(err);
      task.exit({ skipExclusiveLockCheck: true });
      throw err;
    }
    
    CURRENT_TASK_MAY_BLOCK.value = task.mayBlock() ? 1 : 0;
    
    if (0!== null) {
      task.setReturnMemoryIdx(0);
      task.setReturnMemory((() => memory0)());
    }
    
    
    const finishCompletion = async () => {
      let taskRes = await task.completionPromise();
      if (task.getErrHandling() === 'throw-result-err') {
        if (typeof taskRes !== 'object') {
          return taskRes;
        }
        if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
        if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
      }
      return taskRes;
    };
    const body = _withGlobalCurrentTaskMetaAsync({
      taskID: task.id(),
      componentIdx: task.componentIdx(),
      fn: async () => {
        try {
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="replay-envelopes"][Instruction::CallWasm] enter', {
            funcName: 'replay-envelopes',
            paramCount: 0,
            async: true,
            postReturn: false,
          });
          
          let ret;
          
          try {
            ret =  await _withGlobalCurrentTaskMeta({
              taskID: task.id(),
              componentIdx: task.componentIdx(),
              fn: () => codec100ReplayEnvelopes(),
            });
          } catch (err) {
            
            _debugLog('[Instruction::CallWasm] error during async call', {
              taskID: task.id(),
              err,
            });
            getOrCreateAsyncState(0).markTrapped(err);
            task.setErrored(err);
            task.reject(err);
            task.exit();
            return task.completionPromise();
            
          }
          task.endFirstSlice();
          
          _debugLog('[iface="semio:framework/codec@1.0.0", function="replay-envelopes"][Instruction::AsyncTaskReturn]', {
            funcName: 'replay-envelopes',
            paramCount: 1,
            componentIdx: 0,
            postReturn: false,
            hostProvided,
          });
          
          if (hostProvided) {
            _debugLog('[Instruction::AsyncTaskReturn] signaling host-provided async return completion', {
              task: task.id(),
              subtask: subtask?.id(),
              result: ret,
            })
            task.resolve([ret]);
            task.exit();
            return ret;
          }
          
          // An async lift without a callback (stackful) is done when its core
          // function returns, but that function returns no values: the result
          // comes only from `task.return`, and returning without having called
          // it traps (`task.exit()` throws in that case).
          if (!task.hasCallback()) {
            if (!task.isResolvedState() && ret !== undefined) {
              // (legacy: a core function that returns its result directly)
              
              task.resolve([ret]);
              task.exit();
              return ret;
            }
            task.exit();
            let taskRes = await task.completionPromise();
            if (task.getErrHandling() === 'throw-result-err') {
              if (typeof taskRes !== 'object') {
                return taskRes;
              }
              if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
              if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
            }
            return taskRes;
          }
          
          const componentState = getOrCreateAsyncState(0);
          if (!componentState) { throw new Error('failed to lookup current component state'); }
          
          queueMicrotask(async (resolve, reject) => {
            try {
              _debugLog("[Instruction::AsyncTaskReturn] starting driver loop", {
                fnName: 'replay-envelopes',
                componentInstanceIdx: 0,
                taskID: task.id(),
              });
              await _driverLoop({
                componentInstanceIdx: 0,
                componentState,
                task,
                fnName: 'replay-envelopes',
                isAsync: true,
                callbackResult: ret,
              });
            } catch (err) {
              _debugLog("[Instruction::AsyncTaskReturn] driver loop call failure", { err });
            }
          });
          
          let taskRes = await task.completionPromise();
          if (task.getErrHandling() === 'throw-result-err') {
            if (typeof taskRes !== 'object') {
              return taskRes;
            }
            if (taskRes.tag === 'err') { throw new ComponentError(taskRes.val);}
            if (taskRes.tag === 'ok') { taskRes = taskRes.val; }
          }
          
          return taskRes;
          
          
        } catch (err) {
          if (!task.isResolvedState()) {
            task.setErrored(err);
            task.reject(err);
          }
          if (!task.isExited()) { task.exit({ skipExclusiveLockCheck: true }); }
          throw err;
        }
      },
    });
    
    
    // (a failure after the task resolved is recorded on the store; the
    // caller already has, or is about to get, the task's result)
    body.catch(() => {});
    return await Promise.race([body, finishCompletion()]);
    
  }
  const trampoline0 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => null,
    memoryIdx: null,
    callbackFnIdx: null,
    liftFns: [_liftFlatU32],
    lowerFns: [_lowerFlatU32],
    stringEncoding: 'utf8',
    resultTypeIdx: 5,
  },
  );
  let trampoline1 = new WebAssembly.Suspending(_suspendingImport(0, _lowerImport.bind(
  null,
  {
    trampolineIdx: 1,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline1.manuallyAsync,
    paramLiftFns: [_liftFlatU64,_liftFlatU64,_liftFlatU64],
    resultLowerFns: [_lowerFlatU32],
    hasResultPointer: false,
    funcTypeIsAsync: true,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline1,
  },
  ), false, false, false));
  let trampoline2 = _trampoline2.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 2,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline2.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatU32],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline2,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 2,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline2.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatU32],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline2,
  },
  );
  let trampoline3 = new WebAssembly.Suspending(_suspendingImport(0, _lowerImport.bind(
  null,
  {
    trampolineIdx: 3,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline3.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [_lowerFlatU32],
    hasResultPointer: false,
    funcTypeIsAsync: true,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline3,
  },
  ), false, false, false));
  let trampoline4 = new WebAssembly.Suspending(_suspendingImport(0, _lowerImport.bind(
  null,
  {
    trampolineIdx: 4,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline4.manuallyAsync,
    paramLiftFns: [_liftFlatU64,_liftFlatU64,_liftFlatU64,_liftFlatU64],
    resultLowerFns: [_lowerFlatU32],
    hasResultPointer: false,
    funcTypeIsAsync: true,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline4,
  },
  ), false, false, false));
  let trampoline5 = new WebAssembly.Suspending(_suspendingImport(0, _lowerImport.bind(
  null,
  {
    trampolineIdx: 5,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline5.manuallyAsync,
    paramLiftFns: [
    _liftFlatEnum({
      caseMetas: [['bytes', null, 1, 1, 1],['string-bytes', null, 1, 1, 1],['u64-list', null, 1, 1, 1],['ui-patch-list', null, 1, 1, 1],['patch-op-list', null, 1, 1, 1],['effect-list', null, 1, 1, 1],['presence-update-list', null, 1, 1, 1],['string-pair-list', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    ,_liftFlatU64],
    resultLowerFns: [_lowerFlatU32],
    hasResultPointer: false,
    funcTypeIsAsync: true,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline5,
  },
  ), false, false, false));
  let trampoline6 = _trampoline6.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 6,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline6.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatS64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline6,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 6,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline6.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatS64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline6,
  },
  );
  const trampoline7 = waitableJoin.bind(null, 0);
  
  const trampoline8 = waitableSetNew.bind(null, 0);
  
  const trampoline9 = waitableSetDrop.bind(null, 0);
  
  const trampoline10 = taskCancel.bind(null, 0);
  
  let trampoline11 = _trampoline11.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 11,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline11.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatU64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline11,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 11,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline11.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatU64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline11,
  },
  );
  function trampoline12(handle) {
    const handleEntry = rscTableRemove(handleTable1, handle);
    if (handleEntry.own) {
      
      const rsc = captureTable1.get(handleEntry.rep);
      if (rsc) {
        if (rsc[symbolDispose]) rsc[symbolDispose]();
        captureTable1.delete(handleEntry.rep);
      } else if (Error$1[symbolCabiDispose]) {
        Error$1[symbolCabiDispose](handleEntry.rep);
      }
    }
  }
  function trampoline13(handle) {
    const handleEntry = rscTableRemove(handleTable0, handle);
    if (handleEntry.own) {
      
      const rsc = captureTable0.get(handleEntry.rep);
      if (rsc) {
        if (rsc[symbolDispose]) rsc[symbolDispose]();
        captureTable0.delete(handleEntry.rep);
      } else if (Pollable[symbolCabiDispose]) {
        Pollable[symbolCabiDispose](handleEntry.rep);
      }
    }
  }
  function trampoline14(handle) {
    const handleEntry = rscTableRemove(handleTable2, handle);
    if (handleEntry.own) {
      
      const rsc = captureTable2.get(handleEntry.rep);
      if (rsc) {
        if (rsc[symbolDispose]) rsc[symbolDispose]();
        captureTable2.delete(handleEntry.rep);
      } else if (InputStream[symbolCabiDispose]) {
        InputStream[symbolCabiDispose](handleEntry.rep);
      }
    }
  }
  function trampoline15(handle) {
    const handleEntry = rscTableRemove(handleTable3, handle);
    if (handleEntry.own) {
      
      const rsc = captureTable3.get(handleEntry.rep);
      if (rsc) {
        if (rsc[symbolDispose]) rsc[symbolDispose]();
        captureTable3.delete(handleEntry.rep);
      } else if (OutputStream[symbolCabiDispose]) {
        OutputStream[symbolCabiDispose](handleEntry.rep);
      }
    }
  }
  function trampoline16(handle) {
    const handleEntry = rscTableRemove(handleTable4, handle);
    if (handleEntry.own) {
      
      const rsc = captureTable4.get(handleEntry.rep);
      if (rsc) {
        if (rsc[symbolDispose]) rsc[symbolDispose]();
        captureTable4.delete(handleEntry.rep);
      } else if (TerminalInput[symbolCabiDispose]) {
        TerminalInput[symbolCabiDispose](handleEntry.rep);
      }
    }
  }
  function trampoline17(handle) {
    const handleEntry = rscTableRemove(handleTable5, handle);
    if (handleEntry.own) {
      
      const rsc = captureTable5.get(handleEntry.rep);
      if (rsc) {
        if (rsc[symbolDispose]) rsc[symbolDispose]();
        captureTable5.delete(handleEntry.rep);
      } else if (TerminalOutput[symbolCabiDispose]) {
        TerminalOutput[symbolCabiDispose](handleEntry.rep);
      }
    }
  }
  let trampoline18 = _trampoline18.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 18,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline18.manuallyAsync,
    paramLiftFns: [
    _liftFlatResult({
      caseMetas: [['ok', null, 0, 0, 0, []],['err', null, 0, 0, 0, []],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
      variantPayloadFlatTypes: [],
    })
    ],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline18,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 18,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline18.manuallyAsync,
    paramLiftFns: [
    _liftFlatResult({
      caseMetas: [['ok', null, 0, 0, 0, []],['err', null, 0, 0, 0, []],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
      variantPayloadFlatTypes: [],
    })
    ],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline18,
  },
  );
  let trampoline19 = _trampoline19.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 19,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline19.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 0)],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline19,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 19,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline19.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 0)],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline19,
  },
  );
  let trampoline20 = _trampoline20.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 20,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline20.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3)],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 0,
      lowerFn: 
      function lowerImportedOwnedHost_Pollable(obj) {
        if (!(obj instanceof Pollable)) {
          throw new TypeError('Resource error: Not a valid \"Pollable\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt0;
          captureTable0.set(rep, obj);
          handle = rscTableCreateOwn(handleTable0, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline20,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 20,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline20.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3)],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 0,
      lowerFn: 
      function lowerImportedOwnedHost_Pollable(obj) {
        if (!(obj instanceof Pollable)) {
          throw new TypeError('Resource error: Not a valid \"Pollable\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt0;
          captureTable0.set(rep, obj);
          handle = rscTableCreateOwn(handleTable0, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline20,
  },
  );
  let trampoline21 = _trampoline21.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 21,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline21.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 2,
      lowerFn: 
      function lowerImportedOwnedHost_InputStream(obj) {
        if (!(obj instanceof InputStream)) {
          throw new TypeError('Resource error: Not a valid \"InputStream\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt2;
          captureTable2.set(rep, obj);
          handle = rscTableCreateOwn(handleTable2, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline21,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 21,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline21.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 2,
      lowerFn: 
      function lowerImportedOwnedHost_InputStream(obj) {
        if (!(obj instanceof InputStream)) {
          throw new TypeError('Resource error: Not a valid \"InputStream\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt2;
          captureTable2.set(rep, obj);
          handle = rscTableCreateOwn(handleTable2, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline21,
  },
  );
  let trampoline22 = _trampoline22.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 22,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline22.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 3,
      lowerFn: 
      function lowerImportedOwnedHost_OutputStream(obj) {
        if (!(obj instanceof OutputStream)) {
          throw new TypeError('Resource error: Not a valid \"OutputStream\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt3;
          captureTable3.set(rep, obj);
          handle = rscTableCreateOwn(handleTable3, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline22,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 22,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline22.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 3,
      lowerFn: 
      function lowerImportedOwnedHost_OutputStream(obj) {
        if (!(obj instanceof OutputStream)) {
          throw new TypeError('Resource error: Not a valid \"OutputStream\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt3;
          captureTable3.set(rep, obj);
          handle = rscTableCreateOwn(handleTable3, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline22,
  },
  );
  let trampoline23 = _trampoline23.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 23,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline23.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 3,
      lowerFn: 
      function lowerImportedOwnedHost_OutputStream(obj) {
        if (!(obj instanceof OutputStream)) {
          throw new TypeError('Resource error: Not a valid \"OutputStream\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt3;
          captureTable3.set(rep, obj);
          handle = rscTableCreateOwn(handleTable3, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline23,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 23,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline23.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 3,
      lowerFn: 
      function lowerImportedOwnedHost_OutputStream(obj) {
        if (!(obj instanceof OutputStream)) {
          throw new TypeError('Resource error: Not a valid \"OutputStream\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt3;
          captureTable3.set(rep, obj);
          handle = rscTableCreateOwn(handleTable3, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline23,
  },
  );
  let trampoline24 = _trampoline24.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 24,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline24.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatU64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline24,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 24,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline24.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatU64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline24,
  },
  );
  let trampoline25 = _trampoline25.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 25,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline25.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 0,
      lowerFn: 
      function lowerImportedOwnedHost_Pollable(obj) {
        if (!(obj instanceof Pollable)) {
          throw new TypeError('Resource error: Not a valid \"Pollable\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt0;
          captureTable0.set(rep, obj);
          handle = rscTableCreateOwn(handleTable0, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline25,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 25,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline25.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [_lowerFlatOwn({
      componentIdx: 0,
      tableIdx: 0,
      lowerFn: 
      function lowerImportedOwnedHost_Pollable(obj) {
        if (!(obj instanceof Pollable)) {
          throw new TypeError('Resource error: Not a valid \"Pollable\" resource.');
        }
        let handle = obj[symbolRscHandle];
        if (!handle) {
          const rep = obj[symbolRscRep] || ++captureCnt0;
          captureTable0.set(rep, obj);
          handle = rscTableCreateOwn(handleTable0, rep);
        }
        return handle;
      }
      ,
    })],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: null,
    stringEncoding: 'utf8',
    getMemoryFn: () => null,
    getReallocFn: undefined,
    importFn: _trampoline25,
  },
  );
  const trampoline26 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', null, 0, 0, 0, []],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
      variantPayloadFlatTypes: ['i32','i32','i32'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', null, 16, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 16, 4, 4 ],
      ],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 30,
  },
  );
  const trampoline27 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatList({
        elemLiftFn: _liftFlatU8,
        elemAlign32: 1,
        elemSize32: 1,
        typedArray: Uint8Array,
      }), 8, 4, 2, ['i32','i32']],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
      variantPayloadFlatTypes: ['i32','i32','i32'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatList({
        elemLowerFn: _lowerFlatU8,
        elemSize32: 1,
        elemAlign32: 1,
      }), 16, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 16, 4, 4 ],
      ],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 31,
  },
  );
  const trampoline28 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['outcome', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatRecord({ fieldMetas: [['job', _liftFlatU64, 8, 8],['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['state', 
      _liftFlatEnum({
        caseMetas: [['running', null, 1, 1, 1],['done', null, 1, 1, 1],['failed', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1],['byteLength', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8, 5, ['i64','i64','i64','i32','i64'] ],
      ],
      variantSize32: 48,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 6,
      variantPayloadFlatTypes: ['i64','i64','i64','i32','i64'],
      payloadMaybeNull: false,
    })
    , 48, 8],['sourceClosed', _liftFlatBool, 1, 1],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1, 2, ['i32','i32'] ],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 3, 1],], size32: 184, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['outcome', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatRecord({ fieldMetas: [['job', _lowerFlatU64, 8, 8 ],['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['state', 
      _lowerFlatEnum({
        caseMetas: [['running', null, 1, 1, 1],['done', null, 1, 1, 1],['failed', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1 ],['byteLength', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8, 5],
      ],
      variantSize32: 48,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 6,
      payloadMaybeNull: false,
    })
    , 48, 8 ],['sourceClosed', _lowerFlatBool, 1, 1 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1, 2],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 3, 1 ],], size32: 184, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 32,
  },
  );
  const trampoline29 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['admitted', _liftFlatBool, 1, 1],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1, 2, ['i32','i32'] ],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 3, 1],], size32: 136, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['admitted', _lowerFlatBool, 1, 1 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1, 2],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 3, 1 ],], size32: 136, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 33,
  },
  );
  const trampoline30 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['chunk', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatRecord({ fieldMetas: [['offset', _liftFlatU64, 8, 8],['bytes', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32'] ],
        ],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
        payloadMaybeNull: false,
      })
      , 12, 4],['outputClosed', _liftFlatBool, 1, 1],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32'] ],
      ],
      variantSize32: 32,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 6,
      variantPayloadFlatTypes: ['i64','i32','i32','i32','i32'],
      payloadMaybeNull: false,
    })
    , 32, 8],['sourceClosed', _liftFlatBool, 1, 1],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1, 2, ['i32','i32'] ],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 3, 1],], size32: 168, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['chunk', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatRecord({ fieldMetas: [['offset', _lowerFlatU64, 8, 8 ],['bytes', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2],
        ],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        payloadMaybeNull: false,
      })
      , 12, 4 ],['outputClosed', _lowerFlatBool, 1, 1 ],], size32: 24, align32: 8 }), 24, 8, 5],
      ],
      variantSize32: 32,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 6,
      payloadMaybeNull: false,
    })
    , 32, 8 ],['sourceClosed', _lowerFlatBool, 1, 1 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1, 2],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 3, 1 ],], size32: 168, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 34,
  },
  );
  const trampoline31 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['reference', _liftFlatRecord({ fieldMetas: [['failedEpoch', _liftFlatU64, 8, 8],['callKind', 
    _liftFlatEnum({
      caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1],], size32: 16, align32: 8 }), 16, 8],['chunk', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatRecord({ fieldMetas: [['offset', _liftFlatU64, 8, 8],['bytes', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32'] ],
        ],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
        payloadMaybeNull: false,
      })
      , 12, 4],['outputClosed', _liftFlatBool, 1, 1],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32'] ],
      ],
      variantSize32: 32,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 6,
      variantPayloadFlatTypes: ['i64','i32','i32','i32','i32'],
      payloadMaybeNull: false,
    })
    , 32, 8],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1, 2, ['i32','i32'] ],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 3, 1],], size32: 184, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['reference', _lowerFlatRecord({ fieldMetas: [['failedEpoch', _lowerFlatU64, 8, 8 ],['callKind', 
    _lowerFlatEnum({
      caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1 ],], size32: 16, align32: 8 }), 16, 8 ],['chunk', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatRecord({ fieldMetas: [['offset', _lowerFlatU64, 8, 8 ],['bytes', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2],
        ],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        payloadMaybeNull: false,
      })
      , 12, 4 ],['outputClosed', _lowerFlatBool, 1, 1 ],], size32: 24, align32: 8 }), 24, 8, 5],
      ],
      variantSize32: 32,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 6,
      payloadMaybeNull: false,
    })
    , 32, 8 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1, 2],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 3, 1 ],], size32: 184, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 35,
  },
  );
  const trampoline32 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['reference', _liftFlatRecord({ fieldMetas: [['failedEpoch', _liftFlatU64, 8, 8],['callKind', 
    _liftFlatEnum({
      caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1],], size32: 16, align32: 8 }), 16, 8],['outcome', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatRecord({ fieldMetas: [['reference', _liftFlatRecord({ fieldMetas: [['failedEpoch', _liftFlatU64, 8, 8],['callKind', 
      _liftFlatEnum({
        caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1],], size32: 16, align32: 8 }), 16, 8],['byteLength', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8, 3, ['i64','i32','i64'] ],
      ],
      variantSize32: 32,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 4,
      variantPayloadFlatTypes: ['i64','i32','i64'],
      payloadMaybeNull: false,
    })
    , 32, 8],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1, 2, ['i32','i32'] ],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 3, 1],], size32: 184, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['reference', _lowerFlatRecord({ fieldMetas: [['failedEpoch', _lowerFlatU64, 8, 8 ],['callKind', 
    _lowerFlatEnum({
      caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1 ],], size32: 16, align32: 8 }), 16, 8 ],['outcome', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatRecord({ fieldMetas: [['reference', _lowerFlatRecord({ fieldMetas: [['failedEpoch', _lowerFlatU64, 8, 8 ],['callKind', 
      _lowerFlatEnum({
        caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1 ],], size32: 16, align32: 8 }), 16, 8 ],['byteLength', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8, 3],
      ],
      variantSize32: 32,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 4,
      payloadMaybeNull: false,
    })
    , 32, 8 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1, 2],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 3, 1 ],], size32: 184, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 36,
  },
  );
  const trampoline33 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['acknowledged', _liftFlatBool, 1, 1],['sourceClosed', _liftFlatBool, 1, 1],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1, 2, ['i32','i32'] ],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 3, 1],], size32: 136, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['acknowledged', _lowerFlatBool, 1, 1 ],['sourceClosed', _lowerFlatBool, 1, 1 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1, 2],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 3, 1 ],], size32: 136, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 37,
  },
  );
  const trampoline34 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['reference', _liftFlatRecord({ fieldMetas: [['failedEpoch', _liftFlatU64, 8, 8],['callKind', 
    _liftFlatEnum({
      caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1],], size32: 16, align32: 8 }), 16, 8],['acknowledged', _liftFlatBool, 1, 1],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1, 2, ['i32','i32'] ],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 3, 1],], size32: 152, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['reference', _lowerFlatRecord({ fieldMetas: [['failedEpoch', _lowerFlatU64, 8, 8 ],['callKind', 
    _lowerFlatEnum({
      caseMetas: [['allocate', null, 1, 1, 1],['deallocate', null, 1, 1, 1],['channel-version', null, 1, 1, 1],['checkpoint', null, 1, 1, 1],['restore', null, 1, 1, 1],['describe', null, 1, 1, 1],['cancel-job', null, 1, 1, 1],['admit-actor-input', null, 1, 1, 1],['publish-actor-failure', null, 1, 1, 1],['read-actor-failure', null, 1, 1, 1],['borrow-actor-failure', null, 1, 1, 1],['acknowledge-actor-failure-chunk', null, 1, 1, 1],['acknowledge-actor-failure', null, 1, 1, 1],['start-job', null, 1, 1, 1],['step-job', null, 1, 1, 1],['read-job-output', null, 1, 1, 1],['acknowledge-job-output', null, 1, 1, 1],['close-jobs', null, 1, 1, 1],['borrow-job-output', null, 1, 1, 1],['acknowledge-job-output-chunk', null, 1, 1, 1],['poll', null, 1, 1, 1],['admit-actor-context', null, 1, 1, 1],['close-actor-context', null, 1, 1, 1],['close-actor-output', null, 1, 1, 1],['pack-schema-hash', null, 1, 1, 1],['genesis', null, 1, 1, 1],['print-mirror', null, 1, 1, 1],['apply-ops', null, 1, 1, 1],['replay-envelopes', null, 1, 1, 1],['sqlite-schema', null, 1, 1, 1],['sqlite-export', null, 1, 1, 1],['sqlite-import', null, 1, 1, 1],['sqlite-take-payload', null, 1, 1, 1],['sqlite-take-file', null, 1, 1, 1],['sqlite-close', null, 1, 1, 1],['sqlite-retirement', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1 ],], size32: 16, align32: 8 }), 16, 8 ],['acknowledged', _lowerFlatBool, 1, 1 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1, 2],
      ],
      variantSize32: 3,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 3, 1 ],], size32: 152, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 38,
  },
  );
  const trampoline35 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32'] ],
        ],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
        payloadMaybeNull: false,
      })
      , 12, 4, 3, ['i32','i32','i32']],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
      variantPayloadFlatTypes: ['i32','i32','i32'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2],
        ],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        payloadMaybeNull: false,
      })
      , 16, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 16, 4, 4 ],
      ],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 39,
  },
  );
  const trampoline36 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatRecord({ fieldMetas: [['pack', _liftFlatList({
        elemLiftFn: _liftFlatU8,
        elemAlign32: 1,
        elemSize32: 1,
        typedArray: Uint8Array,
      }), 8, 4],['spr', _liftFlatList({
        elemLiftFn: _liftFlatU8,
        elemAlign32: 1,
        elemSize32: 1,
        typedArray: Uint8Array,
      }), 8, 4],], size32: 16, align32: 4 }), 16, 4, 4, ['i32','i32','i32','i32']],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 20,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 5,
      variantPayloadFlatTypes: ['i32','i32','i32','i32'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatRecord({ fieldMetas: [['pack', _lowerFlatList({
        elemLowerFn: _lowerFlatU8,
        elemSize32: 1,
        elemAlign32: 1,
      }), 8, 4 ],['spr', _lowerFlatList({
        elemLowerFn: _lowerFlatU8,
        elemSize32: 1,
        elemAlign32: 1,
      }), 8, 4 ],], size32: 16, align32: 4 }), 20, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 20, 4, 4 ],
      ],
      variantSize32: 20,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 5,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 40,
  },
  );
  const trampoline37 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatTuple({ elemLiftFns: [[_liftFlatStringAny, 8, 4],[_liftFlatStringAny, 8, 4],], size32: 16, align32: 4 }), 16, 4, 4, ['i32','i32','i32','i32']],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 20,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 5,
      variantPayloadFlatTypes: ['i32','i32','i32','i32'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatTuple({ elemLowerMetas: [[_lowerFlatStringAny, 8, 4],[_lowerFlatStringAny, 8, 4],], size32: 16, align32: 4 }), 20, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 20, 4, 4 ],
      ],
      variantSize32: 20,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 5,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 41,
  },
  );
  const trampoline38 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatRecord({ fieldMetas: [['retirement', _liftFlatRecord({ fieldMetas: [['ticket', _liftFlatU64, 8, 8],['ownedBytes', _liftFlatU64, 8, 8],['refusal', _liftFlatU32, 4, 4],['nativePending', _liftFlatBool, 1, 1],['outputPending', _liftFlatBool, 1, 1],['terminal', _liftFlatBool, 1, 1],['demands', _liftFlatRecord({ fieldMetas: [['items', _liftFlatU64, 8, 8],['copyBytes', _liftFlatU64, 8, 8],['capacityBytes', _liftFlatU64, 8, 8],['releaseBytes', _liftFlatU64, 8, 8],['depth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 64, align32: 8 }), 64, 8],['progress', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['refusal', _liftFlatU32, 4, 4],], size32: 104, align32: 8 }), 104, 8, 16, ['i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64','i64','i64','i64','i64','i32']],['err', _liftFlatU32, 4, 4, 1, ['i32']],],
      variantSize32: 112,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: null,
      variantPayloadFlatTypes: null,
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatRecord({ fieldMetas: [['retirement', _lowerFlatRecord({ fieldMetas: [['ticket', _lowerFlatU64, 8, 8 ],['ownedBytes', _lowerFlatU64, 8, 8 ],['refusal', _lowerFlatU32, 4, 4 ],['nativePending', _lowerFlatBool, 1, 1 ],['outputPending', _lowerFlatBool, 1, 1 ],['terminal', _lowerFlatBool, 1, 1 ],['demands', _lowerFlatRecord({ fieldMetas: [['items', _lowerFlatU64, 8, 8 ],['copyBytes', _lowerFlatU64, 8, 8 ],['capacityBytes', _lowerFlatU64, 8, 8 ],['releaseBytes', _lowerFlatU64, 8, 8 ],['depth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 64, align32: 8 }), 64, 8 ],['progress', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['refusal', _lowerFlatU32, 4, 4 ],], size32: 104, align32: 8 }), 112, 8, 8 ],
      [ 'err', _lowerFlatU32, 112, 8, 8 ],
      ],
      variantSize32: 112,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: null,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 42,
  },
  );
  const trampoline39 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatVariant({
        caseMetas: [['done', _liftFlatRecord({ fieldMetas: [['bytes', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],['diagnostics', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 16, align32: 4 }), 16, 4, 4, ['i32','i32','i32','i32']],['rejected', _liftFlatRecord({ fieldMetas: [['kind', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1],['message', _liftFlatStringAny, 8, 4],['diagnostics', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 20, align32: 4 }), 20, 4, 5, ['i32','i32','i32','i32','i32']],['pending', _liftFlatRecord({ fieldMetas: [['ticket', _liftFlatU64, 8, 8],['ownedBytes', _liftFlatU64, 8, 8],['refusal', _liftFlatU32, 4, 4],['nativePending', _liftFlatBool, 1, 1],['outputPending', _liftFlatBool, 1, 1],['terminal', _liftFlatBool, 1, 1],['demands', _liftFlatRecord({ fieldMetas: [['items', _liftFlatU64, 8, 8],['copyBytes', _liftFlatU64, 8, 8],['capacityBytes', _liftFlatU64, 8, 8],['releaseBytes', _liftFlatU64, 8, 8],['depth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 64, align32: 8 }), 64, 8, 11, ['i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64']],],
        variantSize32: 72,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 12,
        variantPayloadFlatTypes: ['i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64'],
      } ), 72, 8, 12, ['i32','i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64']],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 80,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 13,
      variantPayloadFlatTypes: ['i32','i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatVariant({
        caseMetas: [[ 'done', _lowerFlatRecord({ fieldMetas: [['bytes', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],['diagnostics', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4, 4 ],[ 'rejected', _lowerFlatRecord({ fieldMetas: [['kind', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1 ],['message', _lowerFlatStringAny, 8, 4 ],['diagnostics', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 20, align32: 4 }), 20, 4, 5 ],[ 'pending', _lowerFlatRecord({ fieldMetas: [['ticket', _lowerFlatU64, 8, 8 ],['ownedBytes', _lowerFlatU64, 8, 8 ],['refusal', _lowerFlatU32, 4, 4 ],['nativePending', _lowerFlatBool, 1, 1 ],['outputPending', _lowerFlatBool, 1, 1 ],['terminal', _lowerFlatBool, 1, 1 ],['demands', _lowerFlatRecord({ fieldMetas: [['items', _lowerFlatU64, 8, 8 ],['copyBytes', _lowerFlatU64, 8, 8 ],['capacityBytes', _lowerFlatU64, 8, 8 ],['releaseBytes', _lowerFlatU64, 8, 8 ],['depth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 64, align32: 8 }), 64, 8, 11 ],],
        variantSize32: 72,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 12,
      } ), 80, 8, 8 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 80, 8, 8 ],
      ],
      variantSize32: 80,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 13,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 43,
  },
  );
  const trampoline40 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatVariant({
        caseMetas: [['done', _liftFlatRecord({ fieldMetas: [['encoding', 
        _liftFlatEnum({
          caseMetas: [['binary', null, 1, 1, 1],['text', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1],['bytes', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],['diagnostics', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 20, align32: 4 }), 20, 4, 5, ['i32','i32','i32','i32','i32']],['rejected', _liftFlatRecord({ fieldMetas: [['kind', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1],['message', _liftFlatStringAny, 8, 4],['diagnostics', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 20, align32: 4 }), 20, 4, 5, ['i32','i32','i32','i32','i32']],['pending', _liftFlatRecord({ fieldMetas: [['ticket', _liftFlatU64, 8, 8],['ownedBytes', _liftFlatU64, 8, 8],['refusal', _liftFlatU32, 4, 4],['nativePending', _liftFlatBool, 1, 1],['outputPending', _liftFlatBool, 1, 1],['terminal', _liftFlatBool, 1, 1],['demands', _liftFlatRecord({ fieldMetas: [['items', _liftFlatU64, 8, 8],['copyBytes', _liftFlatU64, 8, 8],['capacityBytes', _liftFlatU64, 8, 8],['releaseBytes', _liftFlatU64, 8, 8],['depth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 64, align32: 8 }), 64, 8, 11, ['i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64']],],
        variantSize32: 72,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 12,
        variantPayloadFlatTypes: ['i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64'],
      } ), 72, 8, 12, ['i32','i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64']],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 80,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 13,
      variantPayloadFlatTypes: ['i32','i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatVariant({
        caseMetas: [[ 'done', _lowerFlatRecord({ fieldMetas: [['encoding', 
        _lowerFlatEnum({
          caseMetas: [['binary', null, 1, 1, 1],['text', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1 ],['bytes', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],['diagnostics', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 20, align32: 4 }), 20, 4, 5 ],[ 'rejected', _lowerFlatRecord({ fieldMetas: [['kind', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1 ],['message', _lowerFlatStringAny, 8, 4 ],['diagnostics', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 20, align32: 4 }), 20, 4, 5 ],[ 'pending', _lowerFlatRecord({ fieldMetas: [['ticket', _lowerFlatU64, 8, 8 ],['ownedBytes', _lowerFlatU64, 8, 8 ],['refusal', _lowerFlatU32, 4, 4 ],['nativePending', _lowerFlatBool, 1, 1 ],['outputPending', _lowerFlatBool, 1, 1 ],['terminal', _lowerFlatBool, 1, 1 ],['demands', _lowerFlatRecord({ fieldMetas: [['items', _lowerFlatU64, 8, 8 ],['copyBytes', _lowerFlatU64, 8, 8 ],['capacityBytes', _lowerFlatU64, 8, 8 ],['releaseBytes', _lowerFlatU64, 8, 8 ],['depth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 64, align32: 8 }), 64, 8, 11 ],],
        variantSize32: 72,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 12,
      } ), 80, 8, 8 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 80, 8, 8 ],
      ],
      variantSize32: 80,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 13,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 44,
  },
  );
  const trampoline41 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatStringAny, 8, 4, 2, ['i32','i32']],['err', _liftFlatVariant({
        caseMetas: [['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],['operation-refusal', _liftFlatU32, 4, 4, 1, ['i32']],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
        variantPayloadFlatTypes: ['i32','i32'],
      } ), 12, 4, 3, ['i32','i32','i32']],],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
      variantPayloadFlatTypes: ['i32','i32','i32'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatStringAny, 16, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],[ 'operation-refusal', _lowerFlatU32, 4, 4, 1 ],],
        variantSize32: 12,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 3,
      } ), 16, 4, 4 ],
      ],
      variantSize32: 16,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 4,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 45,
  },
  );
  const trampoline42 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatRecord({ fieldMetas: [['ticket', _liftFlatU64, 8, 8],['ownedBytes', _liftFlatU64, 8, 8],['refusal', _liftFlatU32, 4, 4],['nativePending', _liftFlatBool, 1, 1],['outputPending', _liftFlatBool, 1, 1],['terminal', _liftFlatBool, 1, 1],['demands', _liftFlatRecord({ fieldMetas: [['items', _liftFlatU64, 8, 8],['copyBytes', _liftFlatU64, 8, 8],['capacityBytes', _liftFlatU64, 8, 8],['releaseBytes', _liftFlatU64, 8, 8],['depth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 64, align32: 8 }), 64, 8, 11, ['i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64']],['err', _liftFlatU32, 4, 4, 1, ['i32']],],
      variantSize32: 72,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 12,
      variantPayloadFlatTypes: ['i64','i64','i32','i32','i32','i32','i64','i64','i64','i64','i64'],
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatRecord({ fieldMetas: [['ticket', _lowerFlatU64, 8, 8 ],['ownedBytes', _lowerFlatU64, 8, 8 ],['refusal', _lowerFlatU32, 4, 4 ],['nativePending', _lowerFlatBool, 1, 1 ],['outputPending', _lowerFlatBool, 1, 1 ],['terminal', _lowerFlatBool, 1, 1 ],['demands', _lowerFlatRecord({ fieldMetas: [['items', _lowerFlatU64, 8, 8 ],['copyBytes', _lowerFlatU64, 8, 8 ],['capacityBytes', _lowerFlatU64, 8, 8 ],['releaseBytes', _lowerFlatU64, 8, 8 ],['depth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 64, align32: 8 }), 72, 8, 8 ],
      [ 'err', _lowerFlatU32, 72, 8, 8 ],
      ],
      variantSize32: 72,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 12,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 46,
  },
  );
  const trampoline43 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [
    _liftFlatResult({
      caseMetas: [['ok', _liftFlatRecord({ fieldMetas: [['retainedReceipt', _liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['remaining', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],['remainingFuel', _liftFlatU64, 8, 8],], size32: 176, align32: 8 }), 176, 8],['uiPatches', _liftFlatList({
        elemLiftFn: _liftFlatRecord({ fieldMetas: [['surface', _liftFlatRecord({ fieldMetas: [['instance', _liftFlatU32, 4, 4],['surface', _liftFlatStringAny, 8, 4],], size32: 12, align32: 4 }), 12, 4],['revision', _liftFlatU64, 8, 8],['baseRevision', _liftFlatU64, 8, 8],['ops', _liftFlatList({
          elemLiftFn: _liftFlatVariant({
            caseMetas: [['upsert', _liftFlatRecord({ fieldMetas: [['node', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['set-component', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['component', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['set-layout', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['layout', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['set-activity', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['activity', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['set-children', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['children', _liftFlatList({
              elemLiftFn: _liftFlatU64,
              elemAlign32: 8,
              elemSize32: 8,
              typedArray: BigUint64Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['set-style', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['style', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['set-accessibility', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['accessibility', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['set-bindings', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['bindings', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['set-menu', _liftFlatRecord({ fieldMetas: [['node', _liftFlatU64, 8, 8],['menu', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['remove', _liftFlatU64, 8, 8, 1, ['i64']],['set-root', _liftFlatU64, 8, 8, 1, ['i64']],],
            variantSize32: 24,
            variantAlign32: 8,
            variantPayloadOffset32: 8,
            variantFlatCount: 4,
            variantPayloadFlatTypes: ['i64','i32','i32'],
          } ),
          elemAlign32: 8,
          elemSize32: 24,
          typedArray: undefined,
        }), 8, 4],], size32: 40, align32: 8 }),
        elemAlign32: 8,
        elemSize32: 40,
        typedArray: undefined,
      }), 8, 4],['effects', _liftFlatList({
        elemLiftFn: _liftFlatVariant({
          caseMetas: [['send-message', _liftFlatRecord({ fieldMetas: [['target', _liftFlatVariant({
            caseMetas: [['shell', _liftFlatU32, 4, 4, 1, ['i32']],['backbone', _liftFlatStringAny, 8, 4, 2, ['i32','i32']],['plugin-instance', _liftFlatU32, 4, 4, 1, ['i32']],['extension', _liftFlatStringAny, 8, 4, 2, ['i32','i32']],['topic', _liftFlatStringAny, 8, 4, 2, ['i32','i32']],],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
          } ), 12, 4],['payload', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 20, align32: 4 }), 20, 4, 5, ['i32','i32','i32','i32','i32']],['publish-event', _liftFlatRecord({ fieldMetas: [['topic', _liftFlatStringAny, 8, 4],['payload', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4, 4, ['i32','i32','i32','i32']],['blob-load', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['hash', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['blob-write', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['mediaType', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],['bytes', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['http-request', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['method', _liftFlatStringAny, 8, 4],['url', _liftFlatStringAny, 8, 4],['headers', _liftFlatList({
            elemLiftFn: _liftFlatTuple({ elemLiftFns: [[_liftFlatStringAny, 8, 4],[_liftFlatStringAny, 8, 4],], size32: 16, align32: 4 }),
            elemAlign32: 4,
            elemSize32: 16,
            typedArray: undefined,
          }), 8, 4],['body', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['streaming', _liftFlatBool, 1, 1],], size32: 40, align32: 4 }), 40, 4],], size32: 48, align32: 8 }), 48, 8, 11, ['i64','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32']],['artifact-read', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['doc', _liftFlatStringAny, 8, 4],['lane', _liftFlatStringAny, 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['artifact-write', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['doc', _liftFlatStringAny, 8, 4],['lane', _liftFlatStringAny, 8, 4],['ops', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 24, align32: 4 }), 24, 4],], size32: 32, align32: 8 }), 32, 8, 7, ['i64','i32','i32','i32','i32','i32','i32']],['link-resolve', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['link', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['registry-query', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['kind', _liftFlatStringAny, 8, 4],['filter', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['io-compose', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['key', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],['sources', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['io-run', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['source', _liftFlatStringAny, 8, 4],['target', _liftFlatStringAny, 8, 4],['payload', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 24, align32: 4 }), 24, 4],], size32: 32, align32: 8 }), 32, 8, 7, ['i64','i32','i32','i32','i32','i32','i32']],['cache-derive', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['engineId', _liftFlatStringAny, 8, 4],['input', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['cache-read', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['engineId', _liftFlatStringAny, 8, 4],['key', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['open-window', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['kind', _liftFlatStringAny, 8, 4],['params', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['close-window', _liftFlatRecord({ fieldMetas: [['window', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['dispatch-action', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['action', _liftFlatStringAny, 8, 4],['args', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['delayMs', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],], size32: 40, align32: 8 }), 40, 8, 7, ['i64','i32','i32','i32','i32','i32','i64']],['invoke-extension', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['extensionId', _liftFlatStringAny, 8, 4],['capability', _liftFlatStringAny, 8, 4],['payload', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 24, align32: 4 }), 24, 4],], size32: 32, align32: 8 }), 32, 8, 7, ['i64','i32','i32','i32','i32','i32','i32']],['notify', _liftFlatRecord({ fieldMetas: [['message', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['clipboard-write', _liftFlatRecord({ fieldMetas: [['fragment', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['navigate', _liftFlatRecord({ fieldMetas: [['uri', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['open-external-url', _liftFlatRecord({ fieldMetas: [['url', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['set-panel', _liftFlatRecord({ fieldMetas: [['panelJson', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['set-active-utility', _liftFlatRecord({ fieldMetas: [['windowId', _liftFlatStringAny, 8, 4],['utilityId', _liftFlatStringAny, 8, 4],], size32: 16, align32: 4 }), 16, 4, 4, ['i32','i32','i32','i32']],['set-active-tool', _liftFlatRecord({ fieldMetas: [['toolId', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['replay-shell-command', _liftFlatRecord({ fieldMetas: [['actionId', _liftFlatStringAny, 8, 4],['args', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],], size32: 20, align32: 4 }), 20, 4, 5, ['i32','i32','i32','i32','i32']],['spawn-plugin-instance', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['pluginId', _liftFlatStringAny, 8, 4],['appId', _liftFlatStringAny, 8, 4],['osInstanceId', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['label', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['artifactJson', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],], size32: 52, align32: 4 }), 52, 4],], size32: 64, align32: 8 }), 64, 8, 14, ['i64','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32']],['open-plugin-instance', _liftFlatRecord({ fieldMetas: [['pluginId', _liftFlatStringAny, 8, 4],['appId', _liftFlatStringAny, 8, 4],['osInstanceId', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['document', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatRecord({ fieldMetas: [['documentId', _liftFlatStringAny, 8, 4],['schema', _liftFlatStringAny, 8, 4],['spaceId', 
            _liftFlatOption({
              caseMetas: [
              ['none', null, 0, 0, 0, [] ],
              ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
              ],
              variantSize32: 12,
              variantAlign32: 4,
              variantPayloadOffset32: 4,
              variantFlatCount: 3,
              variantPayloadFlatTypes: ['i32','i32'],
              payloadMaybeNull: false,
            })
            , 12, 4],], size32: 28, align32: 4 }), 28, 4, 7, ['i32','i32','i32','i32','i32','i32','i32'] ],
            ],
            variantSize32: 32,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 8,
            variantPayloadFlatTypes: ['i32','i32','i32','i32','i32','i32','i32'],
            payloadMaybeNull: false,
          })
          , 32, 4],], size32: 60, align32: 4 }), 60, 4, 15, ['i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32']],['open-dialog', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['dialogId', _liftFlatStringAny, 8, 4],['args', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],], size32: 20, align32: 4 }), 20, 4],], size32: 32, align32: 8 }), 32, 8, 6, ['i64','i32','i32','i32','i32','i32']],['icon-render-export', _liftFlatRecord({ fieldMetas: [['items', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['download-media-export', _liftFlatRecord({ fieldMetas: [['filename', _liftFlatStringAny, 8, 4],['mimeType', _liftFlatStringAny, 8, 4],['data', _liftFlatStringAny, 8, 4],['encoding', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],], size32: 36, align32: 4 }), 36, 4, 9, ['i32','i32','i32','i32','i32','i32','i32','i32','i32']],['request-file-open', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['accept', _liftFlatStringAny, 8, 4],['readAs', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['importAction', _liftFlatStringAny, 8, 4],['args', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['multiple', _liftFlatBool, 1, 1],['maxFileBytes', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatU32, 4, 4, 1, ['i32'] ],
            ],
            variantSize32: 8,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 2,
            variantPayloadFlatTypes: ['i32'],
            payloadMaybeNull: false,
          })
          , 8, 4],], size32: 52, align32: 4 }), 52, 4],], size32: 64, align32: 8 }), 64, 8, 14, ['i64','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32']],['request-media-frames', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['accept', _liftFlatStringAny, 8, 4],['frameAction', _liftFlatStringAny, 8, 4],['doneAction', _liftFlatStringAny, 8, 4],['fallbackAction', _liftFlatStringAny, 8, 4],['sampleStride', _liftFlatU32, 4, 4],['maxFrames', _liftFlatU32, 4, 4],['maxLongEdgePx', _liftFlatU32, 4, 4],['fpsHint', _liftFlatFloat64, 8, 8],['payload', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatStringAny, 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['args', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],], size32: 80, align32: 8 }), 80, 8],], size32: 88, align32: 8 }), 88, 8, null, null],['load-document', _liftFlatRecord({ fieldMetas: [['docPack', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],['spr', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4, 4, ['i32','i32','i32','i32']],['request-sync', null, 0, 0, 0, []],['set-timer', _liftFlatRecord({ fieldMetas: [['id', _liftFlatU64, 8, 8],['afterMs', _liftFlatU32, 4, 4],['repeat', _liftFlatBool, 1, 1],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['spawn-job', _liftFlatRecord({ fieldMetas: [['job', _liftFlatU64, 8, 8],['kind', _liftFlatStringAny, 8, 4],['input', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],['placement', 
          _liftFlatEnum({
            caseMetas: [['inline', null, 1, 1, 1],['isolated', null, 1, 1, 1],['exclusive', null, 1, 1, 1],],
            variantSize32: 1,
            variantAlign32: 1,
            variantPayloadOffset32: 1,
            variantFlatCount: 1,
          })
          , 1, 1],], size32: 32, align32: 8 }), 32, 8, 6, ['i64','i32','i32','i32','i32','i32']],['cancel-job', _liftFlatRecord({ fieldMetas: [['job', _liftFlatU64, 8, 8],], size32: 8, align32: 8 }), 8, 8, 1, ['i64']],['respond', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['outcome', _liftFlatVariant({
            caseMetas: [['ok', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32']],['fault', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32']],],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
          } ), 12, 4],], size32: 24, align32: 8 }), 24, 8, 4, ['i64','i32','i32','i32']],['storage-read', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['key', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['storage-write', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['key', _liftFlatStringAny, 8, 4],['value', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4],], size32: 24, align32: 8 }), 24, 8, 5, ['i64','i32','i32','i32','i32']],['storage-delete', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['key', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4],], size32: 16, align32: 8 }), 16, 8, 3, ['i64','i32','i32']],['request-capability', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['params', _liftFlatRecord({ fieldMetas: [['id', _liftFlatStringAny, 8, 4],['scope', _liftFlatStringAny, 8, 4],['reason', _liftFlatStringAny, 8, 4],['optional', _liftFlatBool, 1, 1],], size32: 28, align32: 4 }), 28, 4],], size32: 40, align32: 8 }), 40, 8, 8, ['i64','i32','i32','i32','i32','i32','i32','i32']],['release-capability', _liftFlatRecord({ fieldMetas: [['id', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['subscribe', _liftFlatRecord({ fieldMetas: [['topic', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['unsubscribe', _liftFlatRecord({ fieldMetas: [['topic', _liftFlatStringAny, 8, 4],], size32: 8, align32: 4 }), 8, 4, 2, ['i32','i32']],['request-service-operation', _liftFlatRecord({ fieldMetas: [['owner', _liftFlatStringAny, 8, 4],['serviceId', _liftFlatStringAny, 8, 4],['action', _liftFlatStringAny, 8, 4],['payload', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 32, align32: 4 }), 32, 4, 8, ['i32','i32','i32','i32','i32','i32','i32','i32']],['video-render-export', _liftFlatRecord({ fieldMetas: [['filename', _liftFlatStringAny, 8, 4],['program', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 16, align32: 4 }), 16, 4, 4, ['i32','i32','i32','i32']],['load-operation-document', _liftFlatRecord({ fieldMetas: [['docPack', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],['spr', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],['origin', _liftFlatRecord({ fieldMetas: [['receiver', _liftFlatU32, 4, 4],['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['sequence', _liftFlatU32, 4, 4],['attempt', _liftFlatU8, 1, 1],], size32: 32, align32: 8 }), 32, 8],], size32: 48, align32: 8 }), 48, 8, 9, ['i32','i32','i32','i32','i32','i64','i64','i32','i32']],['host-request-completion-ack', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['accepted', _liftFlatBool, 1, 1],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i32']],['document-original-open', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['documentId', _liftFlatStringAny, 8, 4],['link', _liftFlatStringAny, 8, 4],['expectedHash', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 32, align32: 8 }), 32, 8, 7, ['i64','i32','i32','i32','i32','i32','i32']],['document-original-poll', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['owner', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64']],['document-original-read', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['owner', _liftFlatU64, 8, 8],['offset', _liftFlatU64, 8, 8],['length', _liftFlatU32, 4, 4],], size32: 32, align32: 8 }), 32, 8, 4, ['i64','i64','i64','i32']],['document-original-close', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['owner', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64']],['document-original-abandon', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['openReq', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64']],['document-original-upload-open', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['documentId', _liftFlatStringAny, 8, 4],['length', _liftFlatU64, 8, 8],['mediaType', _liftFlatStringAny, 8, 4],], size32: 32, align32: 8 }), 32, 8, 6, ['i64','i32','i32','i64','i32','i32']],['document-original-upload-poll', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['owner', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64']],['document-original-upload-page', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['owner', _liftFlatU64, 8, 8],['offset', _liftFlatU64, 8, 8],['bytes', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4],], size32: 32, align32: 8 }), 32, 8, 5, ['i64','i64','i64','i32','i32']],['document-original-upload-commit', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['owner', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64']],['document-original-upload-cancel', _liftFlatRecord({ fieldMetas: [['req', _liftFlatU64, 8, 8],['owner', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64']],],
          variantSize32: 96,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: null,
          variantPayloadFlatTypes: null,
        } ),
        elemAlign32: 8,
        elemSize32: 96,
        typedArray: undefined,
      }), 8, 4],['presence', _liftFlatList({
        elemLiftFn: _liftFlatRecord({ fieldMetas: [['update', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 8, align32: 4 }),
        elemAlign32: 4,
        elemSize32: 8,
        typedArray: undefined,
      }), 8, 4],['nextWake', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatU64, 8, 8, 1, ['i64'] ],
        ],
        variantSize32: 16,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i64'],
        payloadMaybeNull: false,
      })
      , 16, 8],['status', _liftFlatVariant({
        caseMetas: [['idle', null, 0, 0, 0, []],['more-work', null, 0, 0, 0, []],['checkpoint-ready', _liftFlatRecord({ fieldMetas: [['state', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],['appliedProgress', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 3, ['i32','i32','i64']],['faulted', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4, 2, ['i32','i32']],],
        variantSize32: 24,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 4,
        variantPayloadFlatTypes: ['i32','i32','i64'],
      } ), 24, 8],['fuelUsed', _liftFlatU64, 8, 8],['commandIngress', _liftFlatRecord({ fieldMetas: [['windowSelectionAck', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatRecord({ fieldMetas: [['instance', _liftFlatU32, 4, 4],['activationGeneration', _liftFlatU64, 8, 8],['actionSequence', _liftFlatU64, 8, 8],['operation', _liftFlatU64, 8, 8],['operationGeneration', _liftFlatU64, 8, 8],['pageGeneration', _liftFlatU64, 8, 8],['sequence', _liftFlatU32, 4, 4],['attempt', _liftFlatU8, 1, 1],['requestId', _liftFlatU64, 8, 8],['phase', _liftFlatStringAny, 8, 4],['result', _liftFlatU8, 1, 1],], size32: 80, align32: 8 }), 80, 8, 12, ['i32','i64','i64','i64','i64','i64','i32','i32','i64','i32','i32','i32'] ],
        ],
        variantSize32: 88,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 13,
        variantPayloadFlatTypes: ['i32','i64','i64','i64','i64','i64','i32','i32','i64','i32','i32','i32'],
        payloadMaybeNull: false,
      })
      , 88, 8],['mountedDownloadAck', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatRecord({ fieldMetas: [['instance', _liftFlatU32, 4, 4],['activationGeneration', _liftFlatU64, 8, 8],['operationId', _liftFlatStringAny, 8, 4],['generation', _liftFlatStringAny, 8, 4],['offset', _liftFlatStringAny, 8, 4],['action', _liftFlatStringAny, 8, 4],['length', _liftFlatU32, 4, 4],['chunk', 
        _liftFlatOption({
          caseMetas: [
          ['none', null, 0, 0, 0, [] ],
          ['some', _liftFlatRecord({ fieldMetas: [['offset', _liftFlatStringAny, 8, 4],['bytes', 
          _liftFlatOption({
            caseMetas: [
            ['none', null, 0, 0, 0, [] ],
            ['some', _liftFlatList({
              elemLiftFn: _liftFlatU8,
              elemAlign32: 1,
              elemSize32: 1,
              typedArray: Uint8Array,
            }), 8, 4, 2, ['i32','i32'] ],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            variantPayloadFlatTypes: ['i32','i32'],
            payloadMaybeNull: false,
          })
          , 12, 4],['outputClosed', _liftFlatBool, 1, 1],], size32: 24, align32: 4 }), 24, 4, 6, ['i32','i32','i32','i32','i32','i32'] ],
          ],
          variantSize32: 28,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 7,
          variantPayloadFlatTypes: ['i32','i32','i32','i32','i32','i32'],
          payloadMaybeNull: false,
        })
        , 28, 4],['acknowledged', _liftFlatBool, 1, 1],['sourceClosed', _liftFlatBool, 1, 1],], size32: 88, align32: 8 }), 88, 8, null, null ],
        ],
        variantSize32: 96,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: null,
        variantPayloadFlatTypes: null,
        payloadMaybeNull: false,
      })
      , 96, 8],['naturalSourceAck', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatRecord({ fieldMetas: [['loan', 
        _liftFlatOption({
          caseMetas: [
          ['none', null, 0, 0, 0, [] ],
          ['some', _liftFlatRecord({ fieldMetas: [['operationId', _liftFlatStringAny, 8, 4],['generation', _liftFlatStringAny, 8, 4],['instanceId', _liftFlatU32, 4, 4],['declaration', _liftFlatRecord({ fieldMetas: [['formatKind', _liftFlatStringAny, 8, 4],['extension', _liftFlatStringAny, 8, 4],['mediaType', _liftFlatStringAny, 8, 4],['binary', _liftFlatBool, 1, 1],], size32: 28, align32: 4 }), 28, 4],['extent', _liftFlatU32, 4, 4],], size32: 52, align32: 4 }), 52, 4, 13, ['i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32'] ],
          ],
          variantSize32: 56,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 14,
          variantPayloadFlatTypes: ['i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32','i32'],
          payloadMaybeNull: false,
        })
        , 56, 4],['owner', _liftFlatU64, 8, 8],['seq', _liftFlatU64, 8, 8],['kind', _liftFlatU8, 1, 1],['extent', _liftFlatU32, 4, 4],['phase', 
        _liftFlatEnum({
          caseMetas: [['prepare', null, 1, 1, 1],['begin', null, 1, 1, 1],['page', null, 1, 1, 1],['complete', null, 1, 1, 1],['cancel', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1],['pageIndex', 
        _liftFlatOption({
          caseMetas: [
          ['none', null, 0, 0, 0, [] ],
          ['some', _liftFlatU32, 4, 4, 1, ['i32'] ],
          ],
          variantSize32: 8,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 2,
          variantPayloadFlatTypes: ['i32'],
          payloadMaybeNull: false,
        })
        , 8, 4],['result', 
        _liftFlatEnum({
          caseMetas: [['retry', null, 1, 1, 1],['pending', null, 1, 1, 1],['accepted', null, 1, 1, 1],['stale', null, 1, 1, 1],['refused', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1],['notice', 
        _liftFlatOption({
          caseMetas: [
          ['none', null, 0, 0, 0, [] ],
          ['some', _liftFlatList({
            elemLiftFn: _liftFlatU8,
            elemAlign32: 1,
            elemSize32: 1,
            typedArray: Uint8Array,
          }), 8, 4, 2, ['i32','i32'] ],
          ],
          variantSize32: 12,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 3,
          variantPayloadFlatTypes: ['i32','i32'],
          payloadMaybeNull: false,
        })
        , 12, 4],], size32: 112, align32: 8 }), 112, 8, null, null ],
        ],
        variantSize32: 120,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: null,
        variantPayloadFlatTypes: null,
        payloadMaybeNull: false,
      })
      , 120, 8],['originalMediaAck', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatRecord({ fieldMetas: [['loan', _liftFlatRecord({ fieldMetas: [['operationId', _liftFlatStringAny, 8, 4],['generation', _liftFlatStringAny, 8, 4],['instanceId', _liftFlatU32, 4, 4],['documentId', _liftFlatStringAny, 8, 4],['baseRevision', _liftFlatStringAny, 8, 4],], size32: 36, align32: 4 }), 36, 4],['owner', _liftFlatU64, 8, 8],['seq', _liftFlatU64, 8, 8],['kind', _liftFlatU8, 1, 1],['extent', _liftFlatU32, 4, 4],['phase', 
        _liftFlatEnum({
          caseMetas: [['begin', null, 1, 1, 1],['page', null, 1, 1, 1],['complete', null, 1, 1, 1],['cancel', null, 1, 1, 1],['custody-page', null, 1, 1, 1],['custody-ack', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1],['pageIndex', 
        _liftFlatOption({
          caseMetas: [
          ['none', null, 0, 0, 0, [] ],
          ['some', _liftFlatU32, 4, 4, 1, ['i32'] ],
          ],
          variantSize32: 8,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 2,
          variantPayloadFlatTypes: ['i32'],
          payloadMaybeNull: false,
        })
        , 8, 4],['commit', 
        _liftFlatOption({
          caseMetas: [
          ['none', null, 0, 0, 0, [] ],
          ['some', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['revision', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64'] ],
          ],
          variantSize32: 24,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: 3,
          variantPayloadFlatTypes: ['i64','i64'],
          payloadMaybeNull: false,
        })
        , 24, 8],['custody', 
        _liftFlatOption({
          caseMetas: [
          ['none', null, 0, 0, 0, [] ],
          ['some', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['actionSequence', _liftFlatU64, 8, 8],], size32: 16, align32: 8 }), 16, 8, 2, ['i64','i64'] ],
          ],
          variantSize32: 24,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: 3,
          variantPayloadFlatTypes: ['i64','i64'],
          payloadMaybeNull: false,
        })
        , 24, 8],['result', 
        _liftFlatEnum({
          caseMetas: [['retry', null, 1, 1, 1],['pending', null, 1, 1, 1],['accepted', null, 1, 1, 1],['stale', null, 1, 1, 1],['refused', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1],], size32: 136, align32: 8 }), 136, 8, null, null ],
        ],
        variantSize32: 144,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: null,
        variantPayloadFlatTypes: null,
        payloadMaybeNull: false,
      })
      , 144, 8],['kind', _liftFlatU8, 1, 1],['cursor', _liftFlatRecord({ fieldMetas: [['owner', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['commandIndex', _liftFlatU32, 4, 4],['commandCount', _liftFlatU32, 4, 4],['instance', _liftFlatU32, 4, 4],['seq', _liftFlatU64, 8, 8],['kind', _liftFlatU8, 1, 1],['pageIndex', _liftFlatU32, 4, 4],['pageCount', _liftFlatU32, 4, 4],['itemCount', _liftFlatU32, 4, 4],['metadata', _liftFlatU32, 4, 4],], size32: 64, align32: 8 }), 64, 8],['fault', _liftFlatList({
        elemLiftFn: _liftFlatU8,
        elemAlign32: 1,
        elemSize32: 1,
        typedArray: Uint8Array,
      }), 8, 4],], size32: 528, align32: 8 }), 528, 8],['coldPairIngress', _liftFlatVariant({
        caseMetas: [['idle', null, 0, 0, 0, []],['page-accepted', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['transferGeneration', _liftFlatU64, 8, 8],['pageIndex', _liftFlatU32, 4, 4],['pageCount', _liftFlatU32, 4, 4],], size32: 40, align32: 8 }), 40, 8, 6, ['i64','i32','i64','i64','i32','i32']],['backpressure', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['transferGeneration', _liftFlatU64, 8, 8],['pageIndex', _liftFlatU32, 4, 4],['pageCount', _liftFlatU32, 4, 4],], size32: 40, align32: 8 }), 40, 8, 6, ['i64','i32','i64','i64','i32','i32']],['loading', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['transferGeneration', _liftFlatU64, 8, 8],['pageIndex', _liftFlatU32, 4, 4],['pageCount', _liftFlatU32, 4, 4],], size32: 40, align32: 8 }), 40, 8, 6, ['i64','i32','i64','i64','i32','i32']],['applied', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['transferGeneration', _liftFlatU64, 8, 8],['baselineFrontier', _liftFlatRecord({ fieldMetas: [['documentId', _liftFlatStringAny, 8, 4],['headEditOrdinal', _liftFlatU64, 8, 8],['headEditId', _liftFlatStringAny, 8, 4],['lastCommitSeq', _liftFlatU64, 8, 8],['chainSha256', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 40, align32: 8 }), 40, 8],['aggregateSha256', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 80, align32: 8 }), 80, 8, 14, ['i64','i32','i64','i64','i32','i32','i64','i32','i32','i64','i32','i32','i32','i32']],['fault', _liftFlatRecord({ fieldMetas: [['cursor', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['transferGeneration', _liftFlatU64, 8, 8],['pageIndex', _liftFlatU32, 4, 4],['pageCount', _liftFlatU32, 4, 4],], size32: 40, align32: 8 }), 40, 8],['fault', _liftFlatList({
          elemLiftFn: _liftFlatU8,
          elemAlign32: 1,
          elemSize32: 1,
          typedArray: Uint8Array,
        }), 8, 4],], size32: 48, align32: 8 }), 48, 8, 8, ['i64','i32','i64','i64','i32','i32','i32','i32']],],
        variantSize32: 88,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 15,
        variantPayloadFlatTypes: ['i64','i32','i64','i64','i32','i32','i64','i32','i32','i64','i32','i32','i32','i32'],
      } ), 88, 8],['lifecycleReceipt', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatVariant({
          caseMetas: [['captured', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['requestSequence', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8, 4, ['i64','i32','i64','i64']],['accepted', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['requestSequence', _liftFlatU64, 8, 8],['closeGeneration', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8, 5, ['i64','i32','i64','i64','i64']],['retired', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['requestSequence', _liftFlatU64, 8, 8],['closeGeneration', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8, 5, ['i64','i32','i64','i64','i64']],],
          variantSize32: 48,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: 6,
          variantPayloadFlatTypes: ['i64','i32','i64','i64','i64'],
        } ), 48, 8, 6, ['i32','i64','i32','i64','i64','i64'] ],
        ],
        variantSize32: 56,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 7,
        variantPayloadFlatTypes: ['i32','i64','i32','i64','i64','i64'],
        payloadMaybeNull: false,
      })
      , 56, 8],['uiPatchReceipt', 
      _liftFlatOption({
        caseMetas: [
        ['none', null, 0, 0, 0, [] ],
        ['some', _liftFlatRecord({ fieldMetas: [['lifetime', _liftFlatRecord({ fieldMetas: [['activationGeneration', _liftFlatU64, 8, 8],['instanceId', _liftFlatU32, 4, 4],['guestLifetime', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['patchSequence', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8, 4, ['i64','i32','i64','i64'] ],
        ],
        variantSize32: 40,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 5,
        variantPayloadFlatTypes: ['i64','i32','i64','i64'],
        payloadMaybeNull: false,
      })
      , 40, 8],], size32: 960, align32: 8 }), 960, 8, null, null],['err', _liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['failure', _liftFlatVariant({
        caseMetas: [['authority', 
        _liftFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1, ['i32']],['semantic', null, 0, 0, 0, []],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
        variantPayloadFlatTypes: ['i32'],
      } ), 2, 1],], size32: 136, align32: 8 }), 136, 8, null, null],],
      variantSize32: 968,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: null,
      variantPayloadFlatTypes: null,
    })
    ],
    lowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatRecord({ fieldMetas: [['retainedReceipt', _lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['remaining', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],['remainingFuel', _lowerFlatU64, 8, 8 ],], size32: 176, align32: 8 }), 176, 8 ],['uiPatches', _lowerFlatList({
        elemLowerFn: _lowerFlatRecord({ fieldMetas: [['surface', _lowerFlatRecord({ fieldMetas: [['instance', _lowerFlatU32, 4, 4 ],['surface', _lowerFlatStringAny, 8, 4 ],], size32: 12, align32: 4 }), 12, 4 ],['revision', _lowerFlatU64, 8, 8 ],['baseRevision', _lowerFlatU64, 8, 8 ],['ops', _lowerFlatList({
          elemLowerFn: _lowerFlatVariant({
            caseMetas: [[ 'upsert', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'set-component', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['component', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'set-layout', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['layout', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'set-activity', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['activity', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'set-children', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['children', _lowerFlatList({
              elemLowerFn: _lowerFlatU64,
              elemSize32: 8,
              elemAlign32: 8,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'set-style', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['style', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'set-accessibility', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['accessibility', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'set-bindings', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['bindings', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'set-menu', _lowerFlatRecord({ fieldMetas: [['node', _lowerFlatU64, 8, 8 ],['menu', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'remove', _lowerFlatU64, 8, 8, 1 ],[ 'set-root', _lowerFlatU64, 8, 8, 1 ],],
            variantSize32: 24,
            variantAlign32: 8,
            variantPayloadOffset32: 8,
            variantFlatCount: 4,
          } ),
          elemSize32: 24,
          elemAlign32: 8,
        }), 8, 4 ],], size32: 40, align32: 8 }),
        elemSize32: 40,
        elemAlign32: 8,
      }), 8, 4 ],['effects', _lowerFlatList({
        elemLowerFn: _lowerFlatVariant({
          caseMetas: [[ 'send-message', _lowerFlatRecord({ fieldMetas: [['target', _lowerFlatVariant({
            caseMetas: [[ 'shell', _lowerFlatU32, 4, 4, 1 ],[ 'backbone', _lowerFlatStringAny, 8, 4, 2 ],[ 'plugin-instance', _lowerFlatU32, 4, 4, 1 ],[ 'extension', _lowerFlatStringAny, 8, 4, 2 ],[ 'topic', _lowerFlatStringAny, 8, 4, 2 ],],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
          } ), 12, 4 ],['payload', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 20, align32: 4 }), 20, 4, 5 ],[ 'publish-event', _lowerFlatRecord({ fieldMetas: [['topic', _lowerFlatStringAny, 8, 4 ],['payload', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4, 4 ],[ 'blob-load', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['hash', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'blob-write', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['mediaType', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],['bytes', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'http-request', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['method', _lowerFlatStringAny, 8, 4 ],['url', _lowerFlatStringAny, 8, 4 ],['headers', _lowerFlatList({
            elemLowerFn: _lowerFlatTuple({ elemLowerMetas: [[_lowerFlatStringAny, 8, 4],[_lowerFlatStringAny, 8, 4],], size32: 16, align32: 4 }),
            elemSize32: 16,
            elemAlign32: 4,
          }), 8, 4 ],['body', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['streaming', _lowerFlatBool, 1, 1 ],], size32: 40, align32: 4 }), 40, 4 ],], size32: 48, align32: 8 }), 48, 8, 11 ],[ 'artifact-read', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['doc', _lowerFlatStringAny, 8, 4 ],['lane', _lowerFlatStringAny, 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'artifact-write', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['doc', _lowerFlatStringAny, 8, 4 ],['lane', _lowerFlatStringAny, 8, 4 ],['ops', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 24, align32: 4 }), 24, 4 ],], size32: 32, align32: 8 }), 32, 8, 7 ],[ 'link-resolve', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['link', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'registry-query', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['kind', _lowerFlatStringAny, 8, 4 ],['filter', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'io-compose', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['key', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],['sources', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'io-run', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['source', _lowerFlatStringAny, 8, 4 ],['target', _lowerFlatStringAny, 8, 4 ],['payload', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 24, align32: 4 }), 24, 4 ],], size32: 32, align32: 8 }), 32, 8, 7 ],[ 'cache-derive', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['engineId', _lowerFlatStringAny, 8, 4 ],['input', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'cache-read', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['engineId', _lowerFlatStringAny, 8, 4 ],['key', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'open-window', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['kind', _lowerFlatStringAny, 8, 4 ],['params', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'close-window', _lowerFlatRecord({ fieldMetas: [['window', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'dispatch-action', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['action', _lowerFlatStringAny, 8, 4 ],['args', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['delayMs', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],], size32: 40, align32: 8 }), 40, 8, 7 ],[ 'invoke-extension', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['extensionId', _lowerFlatStringAny, 8, 4 ],['capability', _lowerFlatStringAny, 8, 4 ],['payload', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 24, align32: 4 }), 24, 4 ],], size32: 32, align32: 8 }), 32, 8, 7 ],[ 'notify', _lowerFlatRecord({ fieldMetas: [['message', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'clipboard-write', _lowerFlatRecord({ fieldMetas: [['fragment', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'navigate', _lowerFlatRecord({ fieldMetas: [['uri', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'open-external-url', _lowerFlatRecord({ fieldMetas: [['url', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'set-panel', _lowerFlatRecord({ fieldMetas: [['panelJson', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'set-active-utility', _lowerFlatRecord({ fieldMetas: [['windowId', _lowerFlatStringAny, 8, 4 ],['utilityId', _lowerFlatStringAny, 8, 4 ],], size32: 16, align32: 4 }), 16, 4, 4 ],[ 'set-active-tool', _lowerFlatRecord({ fieldMetas: [['toolId', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'replay-shell-command', _lowerFlatRecord({ fieldMetas: [['actionId', _lowerFlatStringAny, 8, 4 ],['args', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],], size32: 20, align32: 4 }), 20, 4, 5 ],[ 'spawn-plugin-instance', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['pluginId', _lowerFlatStringAny, 8, 4 ],['appId', _lowerFlatStringAny, 8, 4 ],['osInstanceId', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatStringAny, 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['label', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatStringAny, 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['artifactJson', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatStringAny, 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],], size32: 52, align32: 4 }), 52, 4 ],], size32: 64, align32: 8 }), 64, 8, 14 ],[ 'open-plugin-instance', _lowerFlatRecord({ fieldMetas: [['pluginId', _lowerFlatStringAny, 8, 4 ],['appId', _lowerFlatStringAny, 8, 4 ],['osInstanceId', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatStringAny, 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['document', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatRecord({ fieldMetas: [['documentId', _lowerFlatStringAny, 8, 4 ],['schema', _lowerFlatStringAny, 8, 4 ],['spaceId', 
            _lowerFlatOption({
              caseMetas: [
              [ 'none', null, 0, 0, 0 ],
              [ 'some', _lowerFlatStringAny, 8, 4, 2],
              ],
              variantSize32: 12,
              variantAlign32: 4,
              variantPayloadOffset32: 4,
              variantFlatCount: 3,
              payloadMaybeNull: false,
            })
            , 12, 4 ],], size32: 28, align32: 4 }), 28, 4, 7],
            ],
            variantSize32: 32,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 8,
            payloadMaybeNull: false,
          })
          , 32, 4 ],], size32: 60, align32: 4 }), 60, 4, 15 ],[ 'open-dialog', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['dialogId', _lowerFlatStringAny, 8, 4 ],['args', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],], size32: 20, align32: 4 }), 20, 4 ],], size32: 32, align32: 8 }), 32, 8, 6 ],[ 'icon-render-export', _lowerFlatRecord({ fieldMetas: [['items', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'download-media-export', _lowerFlatRecord({ fieldMetas: [['filename', _lowerFlatStringAny, 8, 4 ],['mimeType', _lowerFlatStringAny, 8, 4 ],['data', _lowerFlatStringAny, 8, 4 ],['encoding', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatStringAny, 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],], size32: 36, align32: 4 }), 36, 4, 9 ],[ 'request-file-open', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['accept', _lowerFlatStringAny, 8, 4 ],['readAs', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatStringAny, 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['importAction', _lowerFlatStringAny, 8, 4 ],['args', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['multiple', _lowerFlatBool, 1, 1 ],['maxFileBytes', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatU32, 4, 4, 1],
            ],
            variantSize32: 8,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 2,
            payloadMaybeNull: false,
          })
          , 8, 4 ],], size32: 52, align32: 4 }), 52, 4 ],], size32: 64, align32: 8 }), 64, 8, 14 ],[ 'request-media-frames', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['accept', _lowerFlatStringAny, 8, 4 ],['frameAction', _lowerFlatStringAny, 8, 4 ],['doneAction', _lowerFlatStringAny, 8, 4 ],['fallbackAction', _lowerFlatStringAny, 8, 4 ],['sampleStride', _lowerFlatU32, 4, 4 ],['maxFrames', _lowerFlatU32, 4, 4 ],['maxLongEdgePx', _lowerFlatU32, 4, 4 ],['fpsHint', _lowerFlatFloat64, 8, 8 ],['payload', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatStringAny, 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['args', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],], size32: 80, align32: 8 }), 80, 8 ],], size32: 88, align32: 8 }), 88, 8, null ],[ 'load-document', _lowerFlatRecord({ fieldMetas: [['docPack', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],['spr', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4, 4 ],[ 'request-sync', null, 0, 0, 0 ],[ 'set-timer', _lowerFlatRecord({ fieldMetas: [['id', _lowerFlatU64, 8, 8 ],['afterMs', _lowerFlatU32, 4, 4 ],['repeat', _lowerFlatBool, 1, 1 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'spawn-job', _lowerFlatRecord({ fieldMetas: [['job', _lowerFlatU64, 8, 8 ],['kind', _lowerFlatStringAny, 8, 4 ],['input', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],['placement', 
          _lowerFlatEnum({
            caseMetas: [['inline', null, 1, 1, 1],['isolated', null, 1, 1, 1],['exclusive', null, 1, 1, 1],],
            variantSize32: 1,
            variantAlign32: 1,
            variantPayloadOffset32: 1,
            variantFlatCount: 1,
          })
          , 1, 1 ],], size32: 32, align32: 8 }), 32, 8, 6 ],[ 'cancel-job', _lowerFlatRecord({ fieldMetas: [['job', _lowerFlatU64, 8, 8 ],], size32: 8, align32: 8 }), 8, 8, 1 ],[ 'respond', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['outcome', _lowerFlatVariant({
            caseMetas: [[ 'ok', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2 ],[ 'fault', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2 ],],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
          } ), 12, 4 ],], size32: 24, align32: 8 }), 24, 8, 4 ],[ 'storage-read', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['key', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'storage-write', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['key', _lowerFlatStringAny, 8, 4 ],['value', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4 ],], size32: 24, align32: 8 }), 24, 8, 5 ],[ 'storage-delete', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['key', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'request-capability', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['params', _lowerFlatRecord({ fieldMetas: [['id', _lowerFlatStringAny, 8, 4 ],['scope', _lowerFlatStringAny, 8, 4 ],['reason', _lowerFlatStringAny, 8, 4 ],['optional', _lowerFlatBool, 1, 1 ],], size32: 28, align32: 4 }), 28, 4 ],], size32: 40, align32: 8 }), 40, 8, 8 ],[ 'release-capability', _lowerFlatRecord({ fieldMetas: [['id', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'subscribe', _lowerFlatRecord({ fieldMetas: [['topic', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'unsubscribe', _lowerFlatRecord({ fieldMetas: [['topic', _lowerFlatStringAny, 8, 4 ],], size32: 8, align32: 4 }), 8, 4, 2 ],[ 'request-service-operation', _lowerFlatRecord({ fieldMetas: [['owner', _lowerFlatStringAny, 8, 4 ],['serviceId', _lowerFlatStringAny, 8, 4 ],['action', _lowerFlatStringAny, 8, 4 ],['payload', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 32, align32: 4 }), 32, 4, 8 ],[ 'video-render-export', _lowerFlatRecord({ fieldMetas: [['filename', _lowerFlatStringAny, 8, 4 ],['program', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 16, align32: 4 }), 16, 4, 4 ],[ 'load-operation-document', _lowerFlatRecord({ fieldMetas: [['docPack', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],['spr', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],['origin', _lowerFlatRecord({ fieldMetas: [['receiver', _lowerFlatU32, 4, 4 ],['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['sequence', _lowerFlatU32, 4, 4 ],['attempt', _lowerFlatU8, 1, 1 ],], size32: 32, align32: 8 }), 32, 8 ],], size32: 48, align32: 8 }), 48, 8, 9 ],[ 'host-request-completion-ack', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['accepted', _lowerFlatBool, 1, 1 ],], size32: 16, align32: 8 }), 16, 8, 2 ],[ 'document-original-open', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['documentId', _lowerFlatStringAny, 8, 4 ],['link', _lowerFlatStringAny, 8, 4 ],['expectedHash', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 32, align32: 8 }), 32, 8, 7 ],[ 'document-original-poll', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['owner', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2 ],[ 'document-original-read', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['owner', _lowerFlatU64, 8, 8 ],['offset', _lowerFlatU64, 8, 8 ],['length', _lowerFlatU32, 4, 4 ],], size32: 32, align32: 8 }), 32, 8, 4 ],[ 'document-original-close', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['owner', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2 ],[ 'document-original-abandon', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['openReq', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2 ],[ 'document-original-upload-open', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['documentId', _lowerFlatStringAny, 8, 4 ],['length', _lowerFlatU64, 8, 8 ],['mediaType', _lowerFlatStringAny, 8, 4 ],], size32: 32, align32: 8 }), 32, 8, 6 ],[ 'document-original-upload-poll', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['owner', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2 ],[ 'document-original-upload-page', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['owner', _lowerFlatU64, 8, 8 ],['offset', _lowerFlatU64, 8, 8 ],['bytes', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4 ],], size32: 32, align32: 8 }), 32, 8, 5 ],[ 'document-original-upload-commit', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['owner', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2 ],[ 'document-original-upload-cancel', _lowerFlatRecord({ fieldMetas: [['req', _lowerFlatU64, 8, 8 ],['owner', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2 ],],
          variantSize32: 96,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: null,
        } ),
        elemSize32: 96,
        elemAlign32: 8,
      }), 8, 4 ],['presence', _lowerFlatList({
        elemLowerFn: _lowerFlatRecord({ fieldMetas: [['update', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 8, align32: 4 }),
        elemSize32: 8,
        elemAlign32: 4,
      }), 8, 4 ],['nextWake', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatU64, 8, 8, 1],
        ],
        variantSize32: 16,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 2,
        payloadMaybeNull: false,
      })
      , 16, 8 ],['status', _lowerFlatVariant({
        caseMetas: [[ 'idle', null, 0, 0, 0 ],[ 'more-work', null, 0, 0, 0 ],[ 'checkpoint-ready', _lowerFlatRecord({ fieldMetas: [['state', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],['appliedProgress', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 3 ],[ 'faulted', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4, 2 ],],
        variantSize32: 24,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 4,
      } ), 24, 8 ],['fuelUsed', _lowerFlatU64, 8, 8 ],['commandIngress', _lowerFlatRecord({ fieldMetas: [['windowSelectionAck', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatRecord({ fieldMetas: [['instance', _lowerFlatU32, 4, 4 ],['activationGeneration', _lowerFlatU64, 8, 8 ],['actionSequence', _lowerFlatU64, 8, 8 ],['operation', _lowerFlatU64, 8, 8 ],['operationGeneration', _lowerFlatU64, 8, 8 ],['pageGeneration', _lowerFlatU64, 8, 8 ],['sequence', _lowerFlatU32, 4, 4 ],['attempt', _lowerFlatU8, 1, 1 ],['requestId', _lowerFlatU64, 8, 8 ],['phase', _lowerFlatStringAny, 8, 4 ],['result', _lowerFlatU8, 1, 1 ],], size32: 80, align32: 8 }), 80, 8, 12],
        ],
        variantSize32: 88,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 13,
        payloadMaybeNull: false,
      })
      , 88, 8 ],['mountedDownloadAck', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatRecord({ fieldMetas: [['instance', _lowerFlatU32, 4, 4 ],['activationGeneration', _lowerFlatU64, 8, 8 ],['operationId', _lowerFlatStringAny, 8, 4 ],['generation', _lowerFlatStringAny, 8, 4 ],['offset', _lowerFlatStringAny, 8, 4 ],['action', _lowerFlatStringAny, 8, 4 ],['length', _lowerFlatU32, 4, 4 ],['chunk', 
        _lowerFlatOption({
          caseMetas: [
          [ 'none', null, 0, 0, 0 ],
          [ 'some', _lowerFlatRecord({ fieldMetas: [['offset', _lowerFlatStringAny, 8, 4 ],['bytes', 
          _lowerFlatOption({
            caseMetas: [
            [ 'none', null, 0, 0, 0 ],
            [ 'some', _lowerFlatList({
              elemLowerFn: _lowerFlatU8,
              elemSize32: 1,
              elemAlign32: 1,
            }), 8, 4, 2],
            ],
            variantSize32: 12,
            variantAlign32: 4,
            variantPayloadOffset32: 4,
            variantFlatCount: 3,
            payloadMaybeNull: false,
          })
          , 12, 4 ],['outputClosed', _lowerFlatBool, 1, 1 ],], size32: 24, align32: 4 }), 24, 4, 6],
          ],
          variantSize32: 28,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 7,
          payloadMaybeNull: false,
        })
        , 28, 4 ],['acknowledged', _lowerFlatBool, 1, 1 ],['sourceClosed', _lowerFlatBool, 1, 1 ],], size32: 88, align32: 8 }), 88, 8, null],
        ],
        variantSize32: 96,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: null,
        payloadMaybeNull: false,
      })
      , 96, 8 ],['naturalSourceAck', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatRecord({ fieldMetas: [['loan', 
        _lowerFlatOption({
          caseMetas: [
          [ 'none', null, 0, 0, 0 ],
          [ 'some', _lowerFlatRecord({ fieldMetas: [['operationId', _lowerFlatStringAny, 8, 4 ],['generation', _lowerFlatStringAny, 8, 4 ],['instanceId', _lowerFlatU32, 4, 4 ],['declaration', _lowerFlatRecord({ fieldMetas: [['formatKind', _lowerFlatStringAny, 8, 4 ],['extension', _lowerFlatStringAny, 8, 4 ],['mediaType', _lowerFlatStringAny, 8, 4 ],['binary', _lowerFlatBool, 1, 1 ],], size32: 28, align32: 4 }), 28, 4 ],['extent', _lowerFlatU32, 4, 4 ],], size32: 52, align32: 4 }), 52, 4, 13],
          ],
          variantSize32: 56,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 14,
          payloadMaybeNull: false,
        })
        , 56, 4 ],['owner', _lowerFlatU64, 8, 8 ],['seq', _lowerFlatU64, 8, 8 ],['kind', _lowerFlatU8, 1, 1 ],['extent', _lowerFlatU32, 4, 4 ],['phase', 
        _lowerFlatEnum({
          caseMetas: [['prepare', null, 1, 1, 1],['begin', null, 1, 1, 1],['page', null, 1, 1, 1],['complete', null, 1, 1, 1],['cancel', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1 ],['pageIndex', 
        _lowerFlatOption({
          caseMetas: [
          [ 'none', null, 0, 0, 0 ],
          [ 'some', _lowerFlatU32, 4, 4, 1],
          ],
          variantSize32: 8,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 2,
          payloadMaybeNull: false,
        })
        , 8, 4 ],['result', 
        _lowerFlatEnum({
          caseMetas: [['retry', null, 1, 1, 1],['pending', null, 1, 1, 1],['accepted', null, 1, 1, 1],['stale', null, 1, 1, 1],['refused', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1 ],['notice', 
        _lowerFlatOption({
          caseMetas: [
          [ 'none', null, 0, 0, 0 ],
          [ 'some', _lowerFlatList({
            elemLowerFn: _lowerFlatU8,
            elemSize32: 1,
            elemAlign32: 1,
          }), 8, 4, 2],
          ],
          variantSize32: 12,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 3,
          payloadMaybeNull: false,
        })
        , 12, 4 ],], size32: 112, align32: 8 }), 112, 8, null],
        ],
        variantSize32: 120,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: null,
        payloadMaybeNull: false,
      })
      , 120, 8 ],['originalMediaAck', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatRecord({ fieldMetas: [['loan', _lowerFlatRecord({ fieldMetas: [['operationId', _lowerFlatStringAny, 8, 4 ],['generation', _lowerFlatStringAny, 8, 4 ],['instanceId', _lowerFlatU32, 4, 4 ],['documentId', _lowerFlatStringAny, 8, 4 ],['baseRevision', _lowerFlatStringAny, 8, 4 ],], size32: 36, align32: 4 }), 36, 4 ],['owner', _lowerFlatU64, 8, 8 ],['seq', _lowerFlatU64, 8, 8 ],['kind', _lowerFlatU8, 1, 1 ],['extent', _lowerFlatU32, 4, 4 ],['phase', 
        _lowerFlatEnum({
          caseMetas: [['begin', null, 1, 1, 1],['page', null, 1, 1, 1],['complete', null, 1, 1, 1],['cancel', null, 1, 1, 1],['custody-page', null, 1, 1, 1],['custody-ack', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1 ],['pageIndex', 
        _lowerFlatOption({
          caseMetas: [
          [ 'none', null, 0, 0, 0 ],
          [ 'some', _lowerFlatU32, 4, 4, 1],
          ],
          variantSize32: 8,
          variantAlign32: 4,
          variantPayloadOffset32: 4,
          variantFlatCount: 2,
          payloadMaybeNull: false,
        })
        , 8, 4 ],['commit', 
        _lowerFlatOption({
          caseMetas: [
          [ 'none', null, 0, 0, 0 ],
          [ 'some', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['revision', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2],
          ],
          variantSize32: 24,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: 3,
          payloadMaybeNull: false,
        })
        , 24, 8 ],['custody', 
        _lowerFlatOption({
          caseMetas: [
          [ 'none', null, 0, 0, 0 ],
          [ 'some', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['actionSequence', _lowerFlatU64, 8, 8 ],], size32: 16, align32: 8 }), 16, 8, 2],
          ],
          variantSize32: 24,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: 3,
          payloadMaybeNull: false,
        })
        , 24, 8 ],['result', 
        _lowerFlatEnum({
          caseMetas: [['retry', null, 1, 1, 1],['pending', null, 1, 1, 1],['accepted', null, 1, 1, 1],['stale', null, 1, 1, 1],['refused', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1 ],], size32: 136, align32: 8 }), 136, 8, null],
        ],
        variantSize32: 144,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: null,
        payloadMaybeNull: false,
      })
      , 144, 8 ],['kind', _lowerFlatU8, 1, 1 ],['cursor', _lowerFlatRecord({ fieldMetas: [['owner', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['commandIndex', _lowerFlatU32, 4, 4 ],['commandCount', _lowerFlatU32, 4, 4 ],['instance', _lowerFlatU32, 4, 4 ],['seq', _lowerFlatU64, 8, 8 ],['kind', _lowerFlatU8, 1, 1 ],['pageIndex', _lowerFlatU32, 4, 4 ],['pageCount', _lowerFlatU32, 4, 4 ],['itemCount', _lowerFlatU32, 4, 4 ],['metadata', _lowerFlatU32, 4, 4 ],], size32: 64, align32: 8 }), 64, 8 ],['fault', _lowerFlatList({
        elemLowerFn: _lowerFlatU8,
        elemSize32: 1,
        elemAlign32: 1,
      }), 8, 4 ],], size32: 528, align32: 8 }), 528, 8 ],['coldPairIngress', _lowerFlatVariant({
        caseMetas: [[ 'idle', null, 0, 0, 0 ],[ 'page-accepted', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['transferGeneration', _lowerFlatU64, 8, 8 ],['pageIndex', _lowerFlatU32, 4, 4 ],['pageCount', _lowerFlatU32, 4, 4 ],], size32: 40, align32: 8 }), 40, 8, 6 ],[ 'backpressure', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['transferGeneration', _lowerFlatU64, 8, 8 ],['pageIndex', _lowerFlatU32, 4, 4 ],['pageCount', _lowerFlatU32, 4, 4 ],], size32: 40, align32: 8 }), 40, 8, 6 ],[ 'loading', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['transferGeneration', _lowerFlatU64, 8, 8 ],['pageIndex', _lowerFlatU32, 4, 4 ],['pageCount', _lowerFlatU32, 4, 4 ],], size32: 40, align32: 8 }), 40, 8, 6 ],[ 'applied', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['transferGeneration', _lowerFlatU64, 8, 8 ],['baselineFrontier', _lowerFlatRecord({ fieldMetas: [['documentId', _lowerFlatStringAny, 8, 4 ],['headEditOrdinal', _lowerFlatU64, 8, 8 ],['headEditId', _lowerFlatStringAny, 8, 4 ],['lastCommitSeq', _lowerFlatU64, 8, 8 ],['chainSha256', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 40, align32: 8 }), 40, 8 ],['aggregateSha256', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 80, align32: 8 }), 80, 8, 14 ],[ 'fault', _lowerFlatRecord({ fieldMetas: [['cursor', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['transferGeneration', _lowerFlatU64, 8, 8 ],['pageIndex', _lowerFlatU32, 4, 4 ],['pageCount', _lowerFlatU32, 4, 4 ],], size32: 40, align32: 8 }), 40, 8 ],['fault', _lowerFlatList({
          elemLowerFn: _lowerFlatU8,
          elemSize32: 1,
          elemAlign32: 1,
        }), 8, 4 ],], size32: 48, align32: 8 }), 48, 8, 8 ],],
        variantSize32: 88,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 15,
      } ), 88, 8 ],['lifecycleReceipt', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatVariant({
          caseMetas: [[ 'captured', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['requestSequence', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8, 4 ],[ 'accepted', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['requestSequence', _lowerFlatU64, 8, 8 ],['closeGeneration', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8, 5 ],[ 'retired', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['requestSequence', _lowerFlatU64, 8, 8 ],['closeGeneration', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8, 5 ],],
          variantSize32: 48,
          variantAlign32: 8,
          variantPayloadOffset32: 8,
          variantFlatCount: 6,
        } ), 48, 8, 6],
        ],
        variantSize32: 56,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 7,
        payloadMaybeNull: false,
      })
      , 56, 8 ],['uiPatchReceipt', 
      _lowerFlatOption({
        caseMetas: [
        [ 'none', null, 0, 0, 0 ],
        [ 'some', _lowerFlatRecord({ fieldMetas: [['lifetime', _lowerFlatRecord({ fieldMetas: [['activationGeneration', _lowerFlatU64, 8, 8 ],['instanceId', _lowerFlatU32, 4, 4 ],['guestLifetime', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['patchSequence', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8, 4],
        ],
        variantSize32: 40,
        variantAlign32: 8,
        variantPayloadOffset32: 8,
        variantFlatCount: 5,
        payloadMaybeNull: false,
      })
      , 40, 8 ],], size32: 960, align32: 8 }), 968, 8, 8 ],
      [ 'err', _lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['failure', _lowerFlatVariant({
        caseMetas: [[ 'authority', 
        _lowerFlatEnum({
          caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
          variantSize32: 1,
          variantAlign32: 1,
          variantPayloadOffset32: 1,
          variantFlatCount: 1,
        })
        , 1, 1, 1 ],[ 'semantic', null, 0, 0, 0 ],],
        variantSize32: 2,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 2,
      } ), 2, 1 ],], size32: 136, align32: 8 }), 968, 8, 8 ],
      ],
      variantSize32: 968,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: null,
    })
    ],
    stringEncoding: 'utf8',
    resultTypeIdx: 47,
  },
  );
  const trampoline44 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['ready', _liftFlatBool, 1, 1],['disposition', 
    _liftFlatEnum({
      caseMetas: [['borrowed', null, 1, 1, 1],['retained', null, 1, 1, 1],['returned', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1],['returnedWire', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', _liftFlatList({
        elemLiftFn: _liftFlatU8,
        elemAlign32: 1,
        elemSize32: 1,
        typedArray: Uint8Array,
      }), 8, 4, 2, ['i32','i32'] ],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
      variantPayloadFlatTypes: ['i32','i32'],
      payloadMaybeNull: false,
    })
    , 12, 4],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', 
      _liftFlatEnum({
        caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1, 1, ['i32'] ],
      ],
      variantSize32: 2,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 2,
      variantPayloadFlatTypes: ['i32'],
      payloadMaybeNull: false,
    })
    , 2, 1],], size32: 152, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['ready', _lowerFlatBool, 1, 1 ],['disposition', 
    _lowerFlatEnum({
      caseMetas: [['borrowed', null, 1, 1, 1],['retained', null, 1, 1, 1],['returned', null, 1, 1, 1],],
      variantSize32: 1,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 1,
    })
    , 1, 1 ],['returnedWire', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatList({
        elemLowerFn: _lowerFlatU8,
        elemSize32: 1,
        elemAlign32: 1,
      }), 8, 4, 2],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    , 12, 4 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', 
      _lowerFlatEnum({
        caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1, 1],
      ],
      variantSize32: 2,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    , 2, 1 ],], size32: 152, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 48,
  },
  );
  const trampoline45 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['complete', _liftFlatBool, 1, 1],['blocked', _liftFlatBool, 1, 1],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', 
      _liftFlatEnum({
        caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1, 1, ['i32'] ],
      ],
      variantSize32: 2,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 2,
      variantPayloadFlatTypes: ['i32'],
      payloadMaybeNull: false,
    })
    , 2, 1],], size32: 136, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['complete', _lowerFlatBool, 1, 1 ],['blocked', _lowerFlatBool, 1, 1 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', 
      _lowerFlatEnum({
        caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1, 1],
      ],
      variantSize32: 2,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    , 2, 1 ],], size32: 136, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 49,
  },
  );
  const trampoline46 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: false,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatRecord({ fieldMetas: [['input', _liftFlatRecord({ fieldMetas: [['operation', _liftFlatU64, 8, 8],['generation', _liftFlatU64, 8, 8],['epoch', _liftFlatU64, 8, 8],['work', _liftFlatRecord({ fieldMetas: [['clockBinding', _liftFlatU64, 8, 8],['absoluteDeadlineUs', _liftFlatU64, 8, 8],['fuel', _liftFlatU64, 8, 8],], size32: 24, align32: 8 }), 24, 8],['grant', _liftFlatRecord({ fieldMetas: [['maximumItems', _liftFlatU64, 8, 8],['maximumCopyBytes', _liftFlatU64, 8, 8],['maximumCapacityBytes', _liftFlatU64, 8, 8],['maximumReleaseBytes', _liftFlatU64, 8, 8],['maximumDepth', _liftFlatU64, 8, 8],], size32: 40, align32: 8 }), 40, 8],], size32: 88, align32: 8 }), 88, 8],['spent', _liftFlatRecord({ fieldMetas: [['copiedItems', _liftFlatU64, 8, 8],['copiedBytes', _liftFlatU64, 8, 8],['retainedCapacityBytes', _liftFlatU64, 8, 8],['releasedBytes', _liftFlatU64, 8, 8],], size32: 32, align32: 8 }), 32, 8],['workUnitsSpent', _liftFlatU64, 8, 8],['ready', _liftFlatBool, 1, 1],['refusal', 
    _liftFlatOption({
      caseMetas: [
      ['none', null, 0, 0, 0, [] ],
      ['some', 
      _liftFlatEnum({
        caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1, 1, ['i32'] ],
      ],
      variantSize32: 2,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 2,
      variantPayloadFlatTypes: ['i32'],
      payloadMaybeNull: false,
    })
    , 2, 1],], size32: 136, align32: 8 })],
    lowerFns: [_lowerFlatRecord({ fieldMetas: [['input', _lowerFlatRecord({ fieldMetas: [['operation', _lowerFlatU64, 8, 8 ],['generation', _lowerFlatU64, 8, 8 ],['epoch', _lowerFlatU64, 8, 8 ],['work', _lowerFlatRecord({ fieldMetas: [['clockBinding', _lowerFlatU64, 8, 8 ],['absoluteDeadlineUs', _lowerFlatU64, 8, 8 ],['fuel', _lowerFlatU64, 8, 8 ],], size32: 24, align32: 8 }), 24, 8 ],['grant', _lowerFlatRecord({ fieldMetas: [['maximumItems', _lowerFlatU64, 8, 8 ],['maximumCopyBytes', _lowerFlatU64, 8, 8 ],['maximumCapacityBytes', _lowerFlatU64, 8, 8 ],['maximumReleaseBytes', _lowerFlatU64, 8, 8 ],['maximumDepth', _lowerFlatU64, 8, 8 ],], size32: 40, align32: 8 }), 40, 8 ],], size32: 88, align32: 8 }), 88, 8 ],['spent', _lowerFlatRecord({ fieldMetas: [['copiedItems', _lowerFlatU64, 8, 8 ],['copiedBytes', _lowerFlatU64, 8, 8 ],['retainedCapacityBytes', _lowerFlatU64, 8, 8 ],['releasedBytes', _lowerFlatU64, 8, 8 ],], size32: 32, align32: 8 }), 32, 8 ],['workUnitsSpent', _lowerFlatU64, 8, 8 ],['ready', _lowerFlatBool, 1, 1 ],['refusal', 
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', 
      _lowerFlatEnum({
        caseMetas: [['invalid-value', null, 1, 1, 1],['canceled', null, 1, 1, 1],['ownership-limit', null, 1, 1, 1],['allocation-failed', null, 1, 1, 1],['work-limit', null, 1, 1, 1],['depth-limit', null, 1, 1, 1],['unsupported-owner', null, 1, 1, 1],['invariant-violated', null, 1, 1, 1],],
        variantSize32: 1,
        variantAlign32: 1,
        variantPayloadOffset32: 1,
        variantFlatCount: 1,
      })
      , 1, 1, 1],
      ],
      variantSize32: 2,
      variantAlign32: 1,
      variantPayloadOffset32: 1,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    , 2, 1 ],], size32: 136, align32: 8 })],
    stringEncoding: 'utf8',
    resultTypeIdx: 50,
  },
  );
  const trampoline47 = taskReturn.bind(
  null,
  {
    componentIdx: 0,
    useDirectParams: true,
    getMemoryFn: () => memory0,
    memoryIdx: 0,
    callbackFnIdx: null,
    liftFns: [_liftFlatList({
      elemLiftFn: _liftFlatU8,
      elemAlign32: 1,
      elemSize32: 1,
      typedArray: Uint8Array,
    })],
    lowerFns: [_lowerFlatList({
      elemLowerFn: _lowerFlatU8,
      elemSize32: 1,
      elemAlign32: 1,
    })],
    stringEncoding: 'utf8',
    resultTypeIdx: 8,
  },
  );
  let trampoline48 = _trampoline48.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 48,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline48.manuallyAsync,
    paramLiftFns: [_liftFlatList({
      elemLiftFn: _liftFlatU8,
      elemAlign32: 1,
      elemSize32: 1,
      typedArray: Uint8Array,
    })],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline48,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 48,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline48.manuallyAsync,
    paramLiftFns: [_liftFlatList({
      elemLiftFn: _liftFlatU8,
      elemAlign32: 1,
      elemSize32: 1,
      typedArray: Uint8Array,
    })],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline48,
  },
  );
  let trampoline49 = _trampoline49.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 49,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline49.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatList({
        elemLowerFn: _lowerFlatU8,
        elemSize32: 1,
        elemAlign32: 1,
      }), 8, 4, 2],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: () => realloc0,
    importFn: _trampoline49,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 49,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline49.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatList({
        elemLowerFn: _lowerFlatU8,
        elemSize32: 1,
        elemAlign32: 1,
      }), 8, 4, 2],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: () => realloc0,
    importFn: _trampoline49,
  },
  );
  let trampoline50 = _trampoline50.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 50,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline50.manuallyAsync,
    paramLiftFns: [_liftFlatStringAny,_liftFlatList({
      elemLiftFn: _liftFlatU8,
      elemAlign32: 1,
      elemSize32: 1,
      typedArray: Uint8Array,
    })],
    resultLowerFns: [_lowerFlatU64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline50,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 50,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline50.manuallyAsync,
    paramLiftFns: [_liftFlatStringAny,_liftFlatList({
      elemLiftFn: _liftFlatU8,
      elemAlign32: 1,
      elemSize32: 1,
      typedArray: Uint8Array,
    })],
    resultLowerFns: [_lowerFlatU64],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline50,
  },
  );
  let trampoline51 = new WebAssembly.Suspending(_suspendingImport(0, _lowerImport.bind(
  null,
  {
    trampolineIdx: 51,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline51.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatU64, 16, 8, 8 ],
      [ 'err', _lowerFlatU32, 16, 8, 8 ],
      ],
      variantSize32: 16,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 2,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: true,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline51,
  },
  ), false, false, false));
  let trampoline52 = _trampoline52.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 52,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline52.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatU64, 8, 8, 1],
      ],
      variantSize32: 16,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline52,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 52,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline52.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatU64, 8, 8, 1],
      ],
      variantSize32: 16,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline52,
  },
  );
  let trampoline53 = _trampoline53.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 53,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline53.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatU64, 8, 8, 1],
      ],
      variantSize32: 16,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline53,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 53,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline53.manuallyAsync,
    paramLiftFns: [_liftFlatU64],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatU64, 8, 8, 1],
      ],
      variantSize32: 16,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline53,
  },
  );
  let trampoline54 = _trampoline54.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 54,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline54.manuallyAsync,
    paramLiftFns: [_liftFlatStringAny,_liftFlatStringAny],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline54,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 54,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline54.manuallyAsync,
    paramLiftFns: [_liftFlatStringAny,_liftFlatStringAny],
    resultLowerFns: [],
    hasResultPointer: false,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline54,
  },
  );
  
  const trampoline55 = waitableSetPoll.bind(
  null,
  {
    componentIdx: 0,
    isAsync: false,
    isCancellable: false,
    memoryIdx: 0,
    getMemoryFn: () => memory0,
  }
  );
  
  let trampoline56 = _trampoline56.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 56,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline56.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatTuple({ elemLowerMetas: [[_lowerFlatU64, 8, 8],[_lowerFlatU64, 8, 8],], size32: 16, align32: 8 })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline56,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 56,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline56.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatTuple({ elemLowerMetas: [[_lowerFlatU64, 8, 8],[_lowerFlatU64, 8, 8],], size32: 16, align32: 8 })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline56,
  },
  );
  let trampoline57 = _trampoline57.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 57,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline57.manuallyAsync,
    paramLiftFns: [_liftFlatList({
      elemLiftFn: _liftFlatBorrow.bind(null, 0),
      elemAlign32: 4,
      elemSize32: 4,
      typedArray: undefined,
    })],
    resultLowerFns: [_lowerFlatList({
      elemLowerFn: _lowerFlatU32,
      elemSize32: 4,
      elemAlign32: 4,
    })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: () => realloc0,
    importFn: _trampoline57,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 57,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline57.manuallyAsync,
    paramLiftFns: [_liftFlatList({
      elemLiftFn: _liftFlatBorrow.bind(null, 0),
      elemAlign32: 4,
      elemSize32: 4,
      typedArray: undefined,
    })],
    resultLowerFns: [_lowerFlatList({
      elemLowerFn: _lowerFlatU32,
      elemSize32: 4,
      elemAlign32: 4,
    })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: () => realloc0,
    importFn: _trampoline57,
  },
  );
  let trampoline58 = _trampoline58.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 58,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline58.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3)],
    resultLowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatU64, 16, 8, 8 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'last-operation-failed', _lowerFlatOwn({
          componentIdx: 0,
          tableIdx: 1,
          lowerFn: 
          function lowerImportedOwnedHost_Error$1(obj) {
            if (!(obj instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error$1\" resource.');
            }
            let handle = obj[symbolRscHandle];
            if (!handle) {
              const rep = obj[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, obj);
              handle = rscTableCreateOwn(handleTable1, rep);
            }
            return handle;
          }
          ,
        }), 4, 4, 1 ],[ 'closed', null, 0, 0, 0 ],],
        variantSize32: 8,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 2,
      } ), 16, 8, 8 ],
      ],
      variantSize32: 16,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 3,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline58,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 58,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline58.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3)],
    resultLowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', _lowerFlatU64, 16, 8, 8 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'last-operation-failed', _lowerFlatOwn({
          componentIdx: 0,
          tableIdx: 1,
          lowerFn: 
          function lowerImportedOwnedHost_Error$1(obj) {
            if (!(obj instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error$1\" resource.');
            }
            let handle = obj[symbolRscHandle];
            if (!handle) {
              const rep = obj[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, obj);
              handle = rscTableCreateOwn(handleTable1, rep);
            }
            return handle;
          }
          ,
        }), 4, 4, 1 ],[ 'closed', null, 0, 0, 0 ],],
        variantSize32: 8,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 2,
      } ), 16, 8, 8 ],
      ],
      variantSize32: 16,
      variantAlign32: 8,
      variantPayloadOffset32: 8,
      variantFlatCount: 3,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline58,
  },
  );
  let trampoline59 = _trampoline59.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 59,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline59.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3),_liftFlatList({
      elemLiftFn: _liftFlatU8,
      elemAlign32: 1,
      elemSize32: 1,
      typedArray: Uint8Array,
    })],
    resultLowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', null, 12, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'last-operation-failed', _lowerFlatOwn({
          componentIdx: 0,
          tableIdx: 1,
          lowerFn: 
          function lowerImportedOwnedHost_Error$1(obj) {
            if (!(obj instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error$1\" resource.');
            }
            let handle = obj[symbolRscHandle];
            if (!handle) {
              const rep = obj[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, obj);
              handle = rscTableCreateOwn(handleTable1, rep);
            }
            return handle;
          }
          ,
        }), 4, 4, 1 ],[ 'closed', null, 0, 0, 0 ],],
        variantSize32: 8,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 2,
      } ), 12, 4, 4 ],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline59,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 59,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline59.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3),_liftFlatList({
      elemLiftFn: _liftFlatU8,
      elemAlign32: 1,
      elemSize32: 1,
      typedArray: Uint8Array,
    })],
    resultLowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', null, 12, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'last-operation-failed', _lowerFlatOwn({
          componentIdx: 0,
          tableIdx: 1,
          lowerFn: 
          function lowerImportedOwnedHost_Error$1(obj) {
            if (!(obj instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error$1\" resource.');
            }
            let handle = obj[symbolRscHandle];
            if (!handle) {
              const rep = obj[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, obj);
              handle = rscTableCreateOwn(handleTable1, rep);
            }
            return handle;
          }
          ,
        }), 4, 4, 1 ],[ 'closed', null, 0, 0, 0 ],],
        variantSize32: 8,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 2,
      } ), 12, 4, 4 ],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline59,
  },
  );
  let trampoline60 = _trampoline60.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 60,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline60.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3)],
    resultLowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', null, 12, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'last-operation-failed', _lowerFlatOwn({
          componentIdx: 0,
          tableIdx: 1,
          lowerFn: 
          function lowerImportedOwnedHost_Error$1(obj) {
            if (!(obj instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error$1\" resource.');
            }
            let handle = obj[symbolRscHandle];
            if (!handle) {
              const rep = obj[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, obj);
              handle = rscTableCreateOwn(handleTable1, rep);
            }
            return handle;
          }
          ,
        }), 4, 4, 1 ],[ 'closed', null, 0, 0, 0 ],],
        variantSize32: 8,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 2,
      } ), 12, 4, 4 ],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline60,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 60,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline60.manuallyAsync,
    paramLiftFns: [_liftFlatBorrow.bind(null, 3)],
    resultLowerFns: [
    _lowerFlatResult({
      caseMetas: [
      [ 'ok', null, 12, 4, 4 ],
      [ 'err', _lowerFlatVariant({
        caseMetas: [[ 'last-operation-failed', _lowerFlatOwn({
          componentIdx: 0,
          tableIdx: 1,
          lowerFn: 
          function lowerImportedOwnedHost_Error$1(obj) {
            if (!(obj instanceof Error$1)) {
              throw new TypeError('Resource error: Not a valid \"Error$1\" resource.');
            }
            let handle = obj[symbolRscHandle];
            if (!handle) {
              const rep = obj[symbolRscRep] || ++captureCnt1;
              captureTable1.set(rep, obj);
              handle = rscTableCreateOwn(handleTable1, rep);
            }
            return handle;
          }
          ,
        }), 4, 4, 1 ],[ 'closed', null, 0, 0, 0 ],],
        variantSize32: 8,
        variantAlign32: 4,
        variantPayloadOffset32: 4,
        variantFlatCount: 2,
      } ), 12, 4, 4 ],
      ],
      variantSize32: 12,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 3,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline60,
  },
  );
  let trampoline61 = _trampoline61.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 61,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline61.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatList({
      elemLowerFn: _lowerFlatTuple({ elemLowerMetas: [[_lowerFlatStringAny, 8, 4],[_lowerFlatStringAny, 8, 4],], size32: 16, align32: 4 }),
      elemSize32: 16,
      elemAlign32: 4,
    })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: () => realloc0,
    importFn: _trampoline61,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 61,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline61.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatList({
      elemLowerFn: _lowerFlatTuple({ elemLowerMetas: [[_lowerFlatStringAny, 8, 4],[_lowerFlatStringAny, 8, 4],], size32: 16, align32: 4 }),
      elemSize32: 16,
      elemAlign32: 4,
    })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: () => realloc0,
    importFn: _trampoline61,
  },
  );
  let trampoline62 = _trampoline62.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 62,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline62.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatOwn({
        componentIdx: 0,
        tableIdx: 4,
        lowerFn: 
        function lowerImportedOwnedHost_TerminalInput(obj) {
          if (!(obj instanceof TerminalInput)) {
            throw new TypeError('Resource error: Not a valid \"TerminalInput\" resource.');
          }
          let handle = obj[symbolRscHandle];
          if (!handle) {
            const rep = obj[symbolRscRep] || ++captureCnt4;
            captureTable4.set(rep, obj);
            handle = rscTableCreateOwn(handleTable4, rep);
          }
          return handle;
        }
        ,
      }), 4, 4, 1],
      ],
      variantSize32: 8,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline62,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 62,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline62.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatOwn({
        componentIdx: 0,
        tableIdx: 4,
        lowerFn: 
        function lowerImportedOwnedHost_TerminalInput(obj) {
          if (!(obj instanceof TerminalInput)) {
            throw new TypeError('Resource error: Not a valid \"TerminalInput\" resource.');
          }
          let handle = obj[symbolRscHandle];
          if (!handle) {
            const rep = obj[symbolRscRep] || ++captureCnt4;
            captureTable4.set(rep, obj);
            handle = rscTableCreateOwn(handleTable4, rep);
          }
          return handle;
        }
        ,
      }), 4, 4, 1],
      ],
      variantSize32: 8,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline62,
  },
  );
  let trampoline63 = _trampoline63.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 63,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline63.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatOwn({
        componentIdx: 0,
        tableIdx: 5,
        lowerFn: 
        function lowerImportedOwnedHost_TerminalOutput(obj) {
          if (!(obj instanceof TerminalOutput)) {
            throw new TypeError('Resource error: Not a valid \"TerminalOutput\" resource.');
          }
          let handle = obj[symbolRscHandle];
          if (!handle) {
            const rep = obj[symbolRscRep] || ++captureCnt5;
            captureTable5.set(rep, obj);
            handle = rscTableCreateOwn(handleTable5, rep);
          }
          return handle;
        }
        ,
      }), 4, 4, 1],
      ],
      variantSize32: 8,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline63,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 63,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline63.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatOwn({
        componentIdx: 0,
        tableIdx: 5,
        lowerFn: 
        function lowerImportedOwnedHost_TerminalOutput(obj) {
          if (!(obj instanceof TerminalOutput)) {
            throw new TypeError('Resource error: Not a valid \"TerminalOutput\" resource.');
          }
          let handle = obj[symbolRscHandle];
          if (!handle) {
            const rep = obj[symbolRscRep] || ++captureCnt5;
            captureTable5.set(rep, obj);
            handle = rscTableCreateOwn(handleTable5, rep);
          }
          return handle;
        }
        ,
      }), 4, 4, 1],
      ],
      variantSize32: 8,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline63,
  },
  );
  let trampoline64 = _trampoline64.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 64,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline64.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatOwn({
        componentIdx: 0,
        tableIdx: 5,
        lowerFn: 
        function lowerImportedOwnedHost_TerminalOutput(obj) {
          if (!(obj instanceof TerminalOutput)) {
            throw new TypeError('Resource error: Not a valid \"TerminalOutput\" resource.');
          }
          let handle = obj[symbolRscHandle];
          if (!handle) {
            const rep = obj[symbolRscRep] || ++captureCnt5;
            captureTable5.set(rep, obj);
            handle = rscTableCreateOwn(handleTable5, rep);
          }
          return handle;
        }
        ,
      }), 4, 4, 1],
      ],
      variantSize32: 8,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline64,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 64,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline64.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [
    _lowerFlatOption({
      caseMetas: [
      [ 'none', null, 0, 0, 0 ],
      [ 'some', _lowerFlatOwn({
        componentIdx: 0,
        tableIdx: 5,
        lowerFn: 
        function lowerImportedOwnedHost_TerminalOutput(obj) {
          if (!(obj instanceof TerminalOutput)) {
            throw new TypeError('Resource error: Not a valid \"TerminalOutput\" resource.');
          }
          let handle = obj[symbolRscHandle];
          if (!handle) {
            const rep = obj[symbolRscRep] || ++captureCnt5;
            captureTable5.set(rep, obj);
            handle = rscTableCreateOwn(handleTable5, rep);
          }
          return handle;
        }
        ,
      }), 4, 4, 1],
      ],
      variantSize32: 8,
      variantAlign32: 4,
      variantPayloadOffset32: 4,
      variantFlatCount: 2,
      payloadMaybeNull: false,
    })
    ],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline64,
  },
  );
  let trampoline65 = _trampoline65.manuallyAsync ? new WebAssembly.Suspending(_suspendingImport(0, _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 65,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline65.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatRecord({ fieldMetas: [['seconds', _lowerFlatU64, 8, 8 ],['nanoseconds', _lowerFlatU32, 4, 4 ],], size32: 16, align32: 8 })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline65,
  },
  ), false, false, false)) : _lowerImportBackwardsCompat.bind(
  null,
  {
    trampolineIdx: 65,
    componentIdx: 0,
    isAsync: false,
    isManualAsync: _trampoline65.manuallyAsync,
    paramLiftFns: [],
    resultLowerFns: [_lowerFlatRecord({ fieldMetas: [['seconds', _lowerFlatU64, 8, 8 ],['nanoseconds', _lowerFlatU32, 4, 4 ],], size32: 16, align32: 8 })],
    hasResultPointer: true,
    funcTypeIsAsync: false,
    getCallbackFn: () => null,
    getPostReturnFn: () => null,
    isCancellable: false,
    memoryIdx: 0,
    stringEncoding: 'utf8',
    getMemoryFn: () => memory0,
    getReallocFn: undefined,
    importFn: _trampoline65,
  },
  );
  let _initTaskID0;
  try {
    
    [, _initTaskID0] = createNewCurrentTask({
      componentIdx: 0,
      isAsync: false,
      callingWasmExport: true,
      entryFnName: '<initialize>',
    });
    _setGlobalCurrentTaskMeta({ componentIdx: 0, taskID: _initTaskID0});
    
    Promise.all([module0, module1, module2]).catch(() => {});
    ({ exports: exports0 } = yield instantiateCore(yield module1));
    if (operationProgress[symbolCabiLower]) {
      trampoline1 = operationProgress[symbolCabiLower]({});
    }
    if (offloadCapacity[symbolCabiLower]) {
      trampoline2 = offloadCapacity[symbolCabiLower]({});
    }
    if (operationFinish[symbolCabiLower]) {
      trampoline3 = operationFinish[symbolCabiLower]({});
    }
    if (operationAllocation[symbolCabiLower]) {
      trampoline4 = operationAllocation[symbolCabiLower]({});
    }
    if (operationReserveReturn[symbolCabiLower]) {
      trampoline5 = operationReserveReturn[symbolCabiLower]({});
    }
    if (nowMs[symbolCabiLower]) {
      trampoline6 = nowMs[symbolCabiLower]({});
    }
    if (getRandomU64[symbolCabiLower]) {
      trampoline11 = getRandomU64[symbolCabiLower]({});
    }
    if (exit[symbolCabiLower]) {
      trampoline18 = exit[symbolCabiLower]({});
    }
    if (Pollable.prototype.block[symbolCabiLower]) {
      trampoline19 = Pollable.prototype.block[symbolCabiLower]({ resourceTables: [handleTable0],});
    }
    if (OutputStream.prototype.subscribe[symbolCabiLower]) {
      trampoline20 = OutputStream.prototype.subscribe[symbolCabiLower]({ resourceTables: [handleTable0, handleTable3],});
    }
    if (getStdin[symbolCabiLower]) {
      trampoline21 = getStdin[symbolCabiLower]({ resourceTables: [handleTable2],});
    }
    if (getStdout[symbolCabiLower]) {
      trampoline22 = getStdout[symbolCabiLower]({ resourceTables: [handleTable3],});
    }
    if (getStderr[symbolCabiLower]) {
      trampoline23 = getStderr[symbolCabiLower]({ resourceTables: [handleTable3],});
    }
    if (now[symbolCabiLower]) {
      trampoline24 = now[symbolCabiLower]({});
    }
    if (subscribeDuration[symbolCabiLower]) {
      trampoline25 = subscribeDuration[symbolCabiLower]({ resourceTables: [handleTable0],});
    }
    ({ exports: exports1 } = yield instantiateCore(yield module0, (_setGlobalCurrentTaskMeta({ componentIdx: 0, taskID: _initTaskID0 }), {
      $root: {
        '[context-get-0]': contextGet.bind(null, { componentIdx: 0, slot: 0 }),
        '[context-set-0]': contextSet.bind(null, { componentIdx: 0, slot: 0 }),
        '[waitable-join]': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline7), true), { _jcoMaySuspend: false }),
        '[waitable-set-drop]': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline9), true), { _jcoMaySuspend: false }),
        '[waitable-set-new]': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline8), true), { _jcoMaySuspend: false }),
        '[waitable-set-poll]': exports0['39'],
      },
      '[export]$root': {
        '[task-cancel]': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline10), true), { _jcoMaySuspend: false }),
      },
      '[export]semio:framework/checkpoint@1.0.0': {
        '[task-return]checkpoint': exports0['1'],
        '[task-return]restore': exports0['0'],
      },
      '[export]semio:framework/codec@1.0.0': {
        '[task-return]apply-ops': exports0['14'],
        '[task-return]genesis': exports0['13'],
        '[task-return]pack-schema-hash': exports0['20'],
        '[task-return]print-mirror': exports0['15'],
        '[task-return]replay-envelopes': exports0['21'],
        '[task-return]sqlite-close': exports0['16'],
        '[task-return]sqlite-export': exports0['17'],
        '[task-return]sqlite-import': exports0['18'],
        '[task-return]sqlite-retirement': exports0['23'],
        '[task-return]sqlite-schema': exports0['19'],
        '[task-return]sqlite-take-file': exports0['22'],
        '[task-return]sqlite-take-payload': exports0['24'],
      },
      '[export]semio:framework/describe@1.0.0': {
        '[task-return]describe': exports0['31'],
      },
      '[export]semio:framework/jobs@1.0.0': {
        '[task-return]acknowledge-actor-failure': exports0['10'],
        '[task-return]acknowledge-job-output': exports0['9'],
        '[task-return]cancel-job': exports0['4'],
        '[task-return]close-jobs': exports0['5'],
        '[task-return]publish-actor-failure': exports0['8'],
        '[task-return]read-actor-failure': exports0['7'],
        '[task-return]read-job-output': exports0['6'],
        '[task-return]retire-segmented-download': exports0['11'],
        '[task-return]start-job': exports0['3'],
        '[task-return]step-job': exports0['2'],
        '[task-return]take-segmented-download-chunk': exports0['12'],
      },
      '[export]semio:framework/reactor@1.0.0': {
        '[task-return]admit-actor-context': exports0['29'],
        '[task-return]admit-actor-input': exports0['26'],
        '[task-return]channel-version': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline0), true), { _jcoMaySuspend: false }),
        '[task-return]close-actor-context': exports0['30'],
        '[task-return]close-actor-output': exports0['27'],
        '[task-return]poll': exports0['25'],
        '[task-return]stage-command-page': exports0['28'],
      },
      'semio:framework/pure@1.0.0': {
        'actor-execution-clock-us': exports0['37'],
        log: exports0['38'],
        'now-ms': Object.assign(_guardTrap(0, trampoline6, false), { _jcoMaySuspend: false }),
        'offload-capacity': Object.assign(_guardTrap(0, trampoline2, false), { _jcoMaySuspend: false }),
        'offload-poll': exports0['33'],
        'offload-submit': exports0['34'],
        'operation-allocation': trampoline4,
        'operation-begin': exports0['35'],
        'operation-clock-us': exports0['36'],
        'operation-finish': trampoline3,
        'operation-progress': trampoline1,
        'operation-reserve-return': trampoline5,
        'report-fault': exports0['32'],
      },
      'wasi:cli/environment@0.2.0': {
        'get-environment': exports0['45'],
      },
      'wasi:cli/exit@0.2.0': {
        exit: Object.assign(_guardTrap(0, trampoline18, false), { _jcoMaySuspend: false }),
      },
      'wasi:cli/stderr@0.2.0': {
        'get-stderr': Object.assign(_guardTrap(0, trampoline23, false), { _jcoMaySuspend: false }),
      },
      'wasi:cli/stdin@0.2.0': {
        'get-stdin': Object.assign(_guardTrap(0, trampoline21, false), { _jcoMaySuspend: false }),
      },
      'wasi:cli/stdout@0.2.0': {
        'get-stdout': Object.assign(_guardTrap(0, trampoline22, false), { _jcoMaySuspend: false }),
      },
      'wasi:cli/terminal-input@0.2.0': {
        '[resource-drop]terminal-input': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline16), true), { _jcoMaySuspend: false }),
      },
      'wasi:cli/terminal-output@0.2.0': {
        '[resource-drop]terminal-output': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline17), true), { _jcoMaySuspend: false }),
      },
      'wasi:cli/terminal-stderr@0.2.0': {
        'get-terminal-stderr': exports0['48'],
      },
      'wasi:cli/terminal-stdin@0.2.0': {
        'get-terminal-stdin': exports0['46'],
      },
      'wasi:cli/terminal-stdout@0.2.0': {
        'get-terminal-stdout': exports0['47'],
      },
      'wasi:clocks/monotonic-clock@0.2.0': {
        now: Object.assign(_guardTrap(0, trampoline24, false), { _jcoMaySuspend: false }),
        'subscribe-duration': Object.assign(_guardTrap(0, trampoline25, false), { _jcoMaySuspend: false }),
      },
      'wasi:clocks/wall-clock@0.2.0': {
        now: exports0['49'],
      },
      'wasi:io/error@0.2.0': {
        '[resource-drop]error': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline12), true), { _jcoMaySuspend: false }),
      },
      'wasi:io/poll@0.2.0': {
        '[method]pollable.block': Object.assign(_guardTrap(0, trampoline19, false), { _jcoMaySuspend: false }),
        '[resource-drop]pollable': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline13), true), { _jcoMaySuspend: false }),
        poll: exports0['41'],
      },
      'wasi:io/streams@0.2.0': {
        '[method]output-stream.blocking-flush': exports0['44'],
        '[method]output-stream.check-write': exports0['42'],
        '[method]output-stream.subscribe': Object.assign(_guardTrap(0, trampoline20, false), { _jcoMaySuspend: false }),
        '[method]output-stream.write': exports0['43'],
        '[resource-drop]input-stream': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline14), true), { _jcoMaySuspend: false }),
        '[resource-drop]output-stream': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline15), true), { _jcoMaySuspend: false }),
      },
      'wasi:random/insecure-seed@0.2.9': {
        'insecure-seed': exports0['40'],
      },
      'wasi:random/random@0.2.9': {
        'get-random-u64': Object.assign(_guardTrap(0, trampoline11, false), { _jcoMaySuspend: false }),
      },
    })));
    memory0 = exports1.memory;
    realloc0 = (oldPtr, oldSize, align, newSize) => exports1.cabi_realloc(oldPtr, oldSize, align, newSize) >>> 0;
    
    try {
      const realloc0Promising = WebAssembly.promising(exports1.cabi_realloc);
      realloc0Async = async (oldPtr, oldSize, align, newSize) => (await realloc0Promising(oldPtr, oldSize, align, newSize)) >>> 0;
    } catch(err) {
      realloc0Async = realloc0;
    }
    
    if (reportFault[symbolCabiLower]) {
      trampoline48 = reportFault[symbolCabiLower]({ memory: memory0,});
    }
    if (offloadPoll[symbolCabiLower]) {
      trampoline49 = offloadPoll[symbolCabiLower]({ memory: memory0, realloc: realloc0,});
    }
    if (offloadSubmit[symbolCabiLower]) {
      trampoline50 = offloadSubmit[symbolCabiLower]({ memory: memory0,});
    }
    if (operationBegin[symbolCabiLower]) {
      trampoline51 = operationBegin[symbolCabiLower]({ memory: memory0,});
    }
    if (operationClockUs[symbolCabiLower]) {
      trampoline52 = operationClockUs[symbolCabiLower]({ memory: memory0,});
    }
    if (actorExecutionClockUs[symbolCabiLower]) {
      trampoline53 = actorExecutionClockUs[symbolCabiLower]({ memory: memory0,});
    }
    if (log[symbolCabiLower]) {
      trampoline54 = log[symbolCabiLower]({ memory: memory0,});
    }
    if (insecureSeed[symbolCabiLower]) {
      trampoline56 = insecureSeed[symbolCabiLower]({ memory: memory0,});
    }
    if (poll[symbolCabiLower]) {
      trampoline57 = poll[symbolCabiLower]({ memory: memory0, realloc: realloc0, resourceTables: [handleTable0],});
    }
    if (OutputStream.prototype.checkWrite[symbolCabiLower]) {
      trampoline58 = OutputStream.prototype.checkWrite[symbolCabiLower]({ memory: memory0, resourceTables: [handleTable1, handleTable3],});
    }
    if (OutputStream.prototype.write[symbolCabiLower]) {
      trampoline59 = OutputStream.prototype.write[symbolCabiLower]({ memory: memory0, resourceTables: [handleTable1, handleTable3],});
    }
    if (OutputStream.prototype.blockingFlush[symbolCabiLower]) {
      trampoline60 = OutputStream.prototype.blockingFlush[symbolCabiLower]({ memory: memory0, resourceTables: [handleTable1, handleTable3],});
    }
    if (getEnvironment[symbolCabiLower]) {
      trampoline61 = getEnvironment[symbolCabiLower]({ memory: memory0, realloc: realloc0,});
    }
    if (getTerminalStdin[symbolCabiLower]) {
      trampoline62 = getTerminalStdin[symbolCabiLower]({ memory: memory0, resourceTables: [handleTable4],});
    }
    if (getTerminalStdout[symbolCabiLower]) {
      trampoline63 = getTerminalStdout[symbolCabiLower]({ memory: memory0, resourceTables: [handleTable5],});
    }
    if (getTerminalStderr[symbolCabiLower]) {
      trampoline64 = getTerminalStderr[symbolCabiLower]({ memory: memory0, resourceTables: [handleTable5],});
    }
    if (now$1[symbolCabiLower]) {
      trampoline65 = now$1[symbolCabiLower]({ memory: memory0,});
    }
    ({ exports: exports2 } = yield instantiateCore(yield module2, (_setGlobalCurrentTaskMeta({ componentIdx: 0, taskID: _initTaskID0 }), {
      '': {
        $imports: exports0.$imports,
        '0': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline26), true), { _jcoMaySuspend: false }),
        '1': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline27), true), { _jcoMaySuspend: false }),
        '10': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline34), true), { _jcoMaySuspend: false }),
        '11': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline26), true), { _jcoMaySuspend: false }),
        '12': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline35), true), { _jcoMaySuspend: false }),
        '13': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline36), true), { _jcoMaySuspend: false }),
        '14': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline36), true), { _jcoMaySuspend: false }),
        '15': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline37), true), { _jcoMaySuspend: false }),
        '16': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline38), true), { _jcoMaySuspend: false }),
        '17': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline39), true), { _jcoMaySuspend: false }),
        '18': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline40), true), { _jcoMaySuspend: false }),
        '19': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline41), true), { _jcoMaySuspend: false }),
        '2': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline28), true), { _jcoMaySuspend: false }),
        '20': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline27), true), { _jcoMaySuspend: false }),
        '21': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline36), true), { _jcoMaySuspend: false }),
        '22': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline39), true), { _jcoMaySuspend: false }),
        '23': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline42), true), { _jcoMaySuspend: false }),
        '24': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline40), true), { _jcoMaySuspend: false }),
        '25': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline43), true), { _jcoMaySuspend: false }),
        '26': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline44), true), { _jcoMaySuspend: false }),
        '27': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline45), true), { _jcoMaySuspend: false }),
        '28': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline26), true), { _jcoMaySuspend: false }),
        '29': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline46), true), { _jcoMaySuspend: false }),
        '3': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline29), true), { _jcoMaySuspend: false }),
        '30': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline45), true), { _jcoMaySuspend: false }),
        '31': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline47), true), { _jcoMaySuspend: false }),
        '32': Object.assign(_guardTrap(0, trampoline48, false), { _jcoMaySuspend: false }),
        '33': Object.assign(_guardTrap(0, trampoline49, false), { _jcoMaySuspend: false }),
        '34': Object.assign(_guardTrap(0, trampoline50, false), { _jcoMaySuspend: false }),
        '35': trampoline51,
        '36': Object.assign(_guardTrap(0, trampoline52, false), { _jcoMaySuspend: false }),
        '37': Object.assign(_guardTrap(0, trampoline53, false), { _jcoMaySuspend: false }),
        '38': Object.assign(_guardTrap(0, trampoline54, false), { _jcoMaySuspend: false }),
        '39': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline55), true), { _jcoMaySuspend: false }),
        '4': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline29), true), { _jcoMaySuspend: false }),
        '40': Object.assign(_guardTrap(0, trampoline56, false), { _jcoMaySuspend: false }),
        '41': Object.assign(_guardTrap(0, trampoline57, false), { _jcoMaySuspend: false }),
        '42': Object.assign(_guardTrap(0, trampoline58, false), { _jcoMaySuspend: false }),
        '43': Object.assign(_guardTrap(0, trampoline59, false), { _jcoMaySuspend: false }),
        '44': Object.assign(_guardTrap(0, trampoline60, false), { _jcoMaySuspend: false }),
        '45': Object.assign(_guardTrap(0, trampoline61, false), { _jcoMaySuspend: false }),
        '46': Object.assign(_guardTrap(0, trampoline62, false), { _jcoMaySuspend: false }),
        '47': Object.assign(_guardTrap(0, trampoline63, false), { _jcoMaySuspend: false }),
        '48': Object.assign(_guardTrap(0, trampoline64, false), { _jcoMaySuspend: false }),
        '49': Object.assign(_guardTrap(0, trampoline65, false), { _jcoMaySuspend: false }),
        '5': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline29), true), { _jcoMaySuspend: false }),
        '6': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline30), true), { _jcoMaySuspend: false }),
        '7': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline31), true), { _jcoMaySuspend: false }),
        '8': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline32), true), { _jcoMaySuspend: false }),
        '9': Object.assign(_guardTrap(0, _guardMayLeave(0, trampoline33), true), { _jcoMaySuspend: false }),
      },
    })));
    
    callback_0 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/reactor@1.0.0#stage-command-page']);
    callback_0.fnName = "exports1['[callback][async-lift]semio:framework/reactor@1.0.0#stage-command-page']";
    
    postReturn0 = exports1['cabi_post_semio:framework/reactor@1.0.0#stage-cold-pair-page'];
    
    try {
      postReturn0Async = WebAssembly.promising(exports1['cabi_post_semio:framework/reactor@1.0.0#stage-cold-pair-page']);
    } catch(err) {
      postReturn0Async = exports1['cabi_post_semio:framework/reactor@1.0.0#stage-cold-pair-page'];
    }
    
    
    callback_1 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/reactor@1.0.0#admit-actor-context']);
    callback_1.fnName = "exports1['[callback][async-lift]semio:framework/reactor@1.0.0#admit-actor-context']";
    
    
    callback_2 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/reactor@1.0.0#admit-actor-input']);
    callback_2.fnName = "exports1['[callback][async-lift]semio:framework/reactor@1.0.0#admit-actor-input']";
    
    
    callback_3 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/reactor@1.0.0#close-actor-context']);
    callback_3.fnName = "exports1['[callback][async-lift]semio:framework/reactor@1.0.0#close-actor-context']";
    
    
    callback_4 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/reactor@1.0.0#close-actor-output']);
    callback_4.fnName = "exports1['[callback][async-lift]semio:framework/reactor@1.0.0#close-actor-output']";
    
    
    callback_5 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/reactor@1.0.0#poll']);
    callback_5.fnName = "exports1['[callback][async-lift]semio:framework/reactor@1.0.0#poll']";
    
    
    callback_6 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/reactor@1.0.0#channel-version']);
    callback_6.fnName = "exports1['[callback][async-lift]semio:framework/reactor@1.0.0#channel-version']";
    
    
    callback_7 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#start-job']);
    callback_7.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#start-job']";
    
    
    callback_8 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#step-job']);
    callback_8.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#step-job']";
    
    
    callback_9 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#read-job-output']);
    callback_9.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#read-job-output']";
    
    
    callback_10 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#acknowledge-job-output']);
    callback_10.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#acknowledge-job-output']";
    
    
    callback_11 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#cancel-job']);
    callback_11.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#cancel-job']";
    
    
    callback_12 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#close-jobs']);
    callback_12.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#close-jobs']";
    
    
    callback_13 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#publish-actor-failure']);
    callback_13.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#publish-actor-failure']";
    
    
    callback_14 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#read-actor-failure']);
    callback_14.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#read-actor-failure']";
    
    
    callback_15 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#acknowledge-actor-failure']);
    callback_15.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#acknowledge-actor-failure']";
    
    
    callback_16 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#take-segmented-download-chunk']);
    callback_16.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#take-segmented-download-chunk']";
    
    
    callback_17 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/jobs@1.0.0#retire-segmented-download']);
    callback_17.fnName = "exports1['[callback][async-lift]semio:framework/jobs@1.0.0#retire-segmented-download']";
    
    
    callback_18 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/checkpoint@1.0.0#checkpoint']);
    callback_18.fnName = "exports1['[callback][async-lift]semio:framework/checkpoint@1.0.0#checkpoint']";
    
    
    callback_19 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/checkpoint@1.0.0#restore']);
    callback_19.fnName = "exports1['[callback][async-lift]semio:framework/checkpoint@1.0.0#restore']";
    
    
    callback_20 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/describe@1.0.0#describe']);
    callback_20.fnName = "exports1['[callback][async-lift]semio:framework/describe@1.0.0#describe']";
    
    
    callback_21 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-schema']);
    callback_21.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-schema']";
    
    
    callback_22 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-export']);
    callback_22.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-export']";
    
    
    callback_23 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-import']);
    callback_23.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-import']";
    
    
    callback_24 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-take-file']);
    callback_24.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-take-file']";
    
    
    callback_25 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-take-payload']);
    callback_25.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-take-payload']";
    
    
    callback_26 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-retirement']);
    callback_26.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-retirement']";
    
    
    callback_27 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-close']);
    callback_27.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#sqlite-close']";
    
    
    callback_28 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#pack-schema-hash']);
    callback_28.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#pack-schema-hash']";
    
    
    callback_29 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#genesis']);
    callback_29.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#genesis']";
    
    
    callback_30 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#print-mirror']);
    callback_30.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#print-mirror']";
    
    
    callback_31 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#apply-ops']);
    callback_31.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#apply-ops']";
    
    
    callback_32 = WebAssembly.promising(exports1['[callback][async-lift]semio:framework/codec@1.0.0#replay-envelopes']);
    callback_32.fnName = "exports1['[callback][async-lift]semio:framework/codec@1.0.0#replay-envelopes']";
    
  } finally {
    
    _clearCurrentTask({ componentIdx: 0, taskID: _initTaskID0});
    clearCurrentTask(0, _initTaskID0);
    
  }
  reactor100StageCommandPage = WebAssembly.promising(exports1['[async-lift]semio:framework/reactor@1.0.0#stage-command-page']);
  reactor100StageColdPairPage = WebAssembly.promising(exports1['semio:framework/reactor@1.0.0#stage-cold-pair-page']);
  reactor100StageActorContextBudget = WebAssembly.promising(exports1['semio:framework/reactor@1.0.0#stage-actor-context-budget']);
  reactor100AdmitActorContext = WebAssembly.promising(exports1['[async-lift]semio:framework/reactor@1.0.0#admit-actor-context']);
  reactor100AdmitActorInput = WebAssembly.promising(exports1['[async-lift]semio:framework/reactor@1.0.0#admit-actor-input']);
  reactor100CloseActorContext = WebAssembly.promising(exports1['[async-lift]semio:framework/reactor@1.0.0#close-actor-context']);
  reactor100CloseActorOutput = WebAssembly.promising(exports1['[async-lift]semio:framework/reactor@1.0.0#close-actor-output']);
  reactor100Poll = WebAssembly.promising(exports1['[async-lift]semio:framework/reactor@1.0.0#poll']);
  reactor100ChannelVersion = WebAssembly.promising(exports1['[async-lift]semio:framework/reactor@1.0.0#channel-version']);
  jobs100StageJobBudget = WebAssembly.promising(exports1['semio:framework/jobs@1.0.0#stage-job-budget']);
  jobs100StartJob = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#start-job']);
  jobs100StepJob = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#step-job']);
  jobs100ReadJobOutput = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#read-job-output']);
  jobs100AcknowledgeJobOutput = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#acknowledge-job-output']);
  jobs100CancelJob = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#cancel-job']);
  jobs100CloseJobs = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#close-jobs']);
  jobs100PublishActorFailure = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#publish-actor-failure']);
  jobs100ReadActorFailure = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#read-actor-failure']);
  jobs100AcknowledgeActorFailure = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#acknowledge-actor-failure']);
  jobs100TakeSegmentedDownloadChunk = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#take-segmented-download-chunk']);
  jobs100RetireSegmentedDownload = WebAssembly.promising(exports1['[async-lift]semio:framework/jobs@1.0.0#retire-segmented-download']);
  checkpoint100Checkpoint = WebAssembly.promising(exports1['[async-lift]semio:framework/checkpoint@1.0.0#checkpoint']);
  checkpoint100Restore = WebAssembly.promising(exports1['[async-lift]semio:framework/checkpoint@1.0.0#restore']);
  describe100Describe = WebAssembly.promising(exports1['[async-lift]semio:framework/describe@1.0.0#describe']);
  codec100SqliteSchema = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#sqlite-schema']);
  codec100SqliteExport = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#sqlite-export']);
  codec100SqliteImport = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#sqlite-import']);
  codec100SqliteTakeFile = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#sqlite-take-file']);
  codec100SqliteTakePayload = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#sqlite-take-payload']);
  codec100SqliteRetirement = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#sqlite-retirement']);
  codec100SqliteClose = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#sqlite-close']);
  codec100PackSchemaHash = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#pack-schema-hash']);
  codec100Genesis = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#genesis']);
  codec100PrintMirror = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#print-mirror']);
  codec100ApplyOps = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#apply-ops']);
  codec100ReplayEnvelopes = WebAssembly.promising(exports1['[async-lift]semio:framework/codec@1.0.0#replay-envelopes']);
  const checkpoint100 = {
    checkpoint: checkpoint,
    restore: restore,
    
  };
  const codec100 = {
    applyOps: applyOps,
    genesis: genesis,
    packSchemaHash: packSchemaHash,
    printMirror: printMirror,
    replayEnvelopes: replayEnvelopes,
    sqliteClose: sqliteClose,
    sqliteExport: sqliteExport,
    sqliteImport: sqliteImport,
    sqliteRetirement: sqliteRetirement,
    sqliteSchema: sqliteSchema,
    sqliteTakeFile: sqliteTakeFile,
    sqliteTakePayload: sqliteTakePayload,
    
  };
  const describe100 = {
    describe: describe,
    
  };
  const jobs100 = {
    acknowledgeActorFailure: acknowledgeActorFailure,
    acknowledgeJobOutput: acknowledgeJobOutput,
    cancelJob: cancelJob,
    closeJobs: closeJobs,
    publishActorFailure: publishActorFailure,
    readActorFailure: readActorFailure,
    readJobOutput: readJobOutput,
    retireSegmentedDownload: retireSegmentedDownload,
    stageJobBudget: stageJobBudget,
    startJob: startJob,
    stepJob: stepJob,
    takeSegmentedDownloadChunk: takeSegmentedDownloadChunk,
    
  };
  const reactor100 = {
    admitActorContext: admitActorContext,
    admitActorInput: admitActorInput,
    channelVersion: channelVersion,
    closeActorContext: closeActorContext,
    closeActorOutput: closeActorOutput,
    poll: poll$1,
    stageActorContextBudget: stageActorContextBudget,
    stageColdPairPage: stageColdPairPage,
    stageCommandPage: stageCommandPage,
    
  };
  
  return { checkpoint: checkpoint100, codec: codec100, describe: describe100, jobs: jobs100, reactor: reactor100, 'semio:framework/checkpoint@1.0.0': checkpoint100, 'semio:framework/codec@1.0.0': codec100, 'semio:framework/describe@1.0.0': describe100, 'semio:framework/jobs@1.0.0': jobs100, 'semio:framework/reactor@1.0.0': reactor100,  };
})();
let promise, resolve, reject;
function normalizeInstantiationError(e) {
  // Native JSPI rejects a suspending import called from a
  // core start function before entering its JS wrapper.
  // At component instantiation time that always means the
  // implicit synchronous task attempted to block.
  if (typeof WebAssembly !== 'undefined' && typeof WebAssembly.SuspendError === 'function' && e instanceof WebAssembly.SuspendError) {
    return new WebAssembly.RuntimeError('cannot block a synchronous task before returning');
  }
  return e;
}
function runNext(value) {
  try {
    let done;
    do {
      ({ value, done } = gen.next(value));
    } while (!(value instanceof Promise) && !done);
    if (done) {
      if (resolve) return resolve(value);
      else return value;
    }
    if (!promise) promise = new Promise((_resolve, _reject) => (resolve = _resolve, reject= _reject));
    value.then(nextVal => done ? resolve() : runNext(nextVal), e => reject(normalizeInstantiationError(e)));
  }
  catch (e) {
    e = normalizeInstantiationError(e);
    if (reject) reject(e);
    else throw e;
  }
}
const maybeSyncReturn = runNext(null);
return promise || maybeSyncReturn;
};

export const _util = {
  
}


export const wasiImports = Object.freeze({ "wasi:cli/environment": __wasi_cli_environment, "wasi:cli/exit": __wasi_cli_exit, "wasi:cli/stderr": __wasi_cli_stderr, "wasi:cli/stdin": __wasi_cli_stdin, "wasi:cli/stdout": __wasi_cli_stdout, "wasi:cli/terminal-input": __wasi_cli_terminalInput, "wasi:cli/terminal-output": __wasi_cli_terminalOutput, "wasi:cli/terminal-stderr": __wasi_cli_terminalStderr, "wasi:cli/terminal-stdin": __wasi_cli_terminalStdin, "wasi:cli/terminal-stdout": __wasi_cli_terminalStdout, "wasi:clocks/monotonic-clock": __wasi_clocks_monotonicClock, "wasi:clocks/wall-clock": __wasi_clocks_wallClock, "wasi:io/error": __wasi_io_error, "wasi:io/poll": __wasi_io_poll, "wasi:io/streams": __wasi_io_streams, "wasi:random/insecure-seed": __wasi_random_insecureSeed, "wasi:random/random": __wasi_random_random });
