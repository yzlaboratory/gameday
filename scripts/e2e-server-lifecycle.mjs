
import { spawn as defaultSpawn } from "node:child_process";
import { mkdirSync, readdirSync, existsSync } from "node:fs";

function startChild(spawn, command, args, childEnv) {
  const child = spawn(command, args, {
    env: childEnv,
    stdio: ["ignore", "inherit", "inherit"],
  });
  let childExited = false;
  const exit = new Promise((resolve) => {
    child.once("exit", (code, signal) => {
      childExited = true;
      resolve({ code, signal });
    });
  });
  return {
    child,
    exit,
    hasExited: () => childExited,
  };
}

function errorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

async function waitForReadyWithTimeout(waitForReady, readyTimeoutMs) {
  try {
    await Promise.race([
      waitForReady(),
      sleep(readyTimeoutMs).then(() => {
        throw new Error(`server never became ready within ${readyTimeoutMs}ms`);
      }),
    ]);
    return null;
  } catch (err) {
    return errorMessage(err);
  }
}

async function runTask(task) {
  try {
    await task();
    return null;
  } catch (err) {
    return errorMessage(err);
  }
}

function stopChild(child, hasExited) {
  if (hasExited()) return;
  try {
    child.kill("SIGTERM");
  } catch {
  }
}

function signalFailure(childResult) {
  if (childResult.signal && childResult.signal !== "SIGTERM") {
    return `server child terminated by signal ${childResult.signal}`;
  }
  return null;
}

async function dumpFailure(dumpDir, timeoutMs) {
  const found = await waitForDump(dumpDir, timeoutMs);
  if (found) return null;
  return `no V8 coverage dump appeared in ${dumpDir} within ${timeoutMs}ms`;
}

function exitFailure(childResult) {
  if (typeof childResult.code === "number" && childResult.code !== 0) {
    return {
      exitCode: childResult.code,
      error: `server child exited with code ${childResult.code}`,
    };
  }
  return null;
}

export async function runE2eServer(opts) {
  const {
    command,
    args,
    env = {},
    dumpDir,
    timeoutMs = 5000,
    readyTimeoutMs = 30000,
    spawn = defaultSpawn,
    waitForReady = defaultWaitForReady,
    task,
  } = opts;

  if (!dumpDir) {
    return { exitCode: 2, error: "dumpDir is required" };
  }
  if (typeof task !== "function") {
    return { exitCode: 2, error: "task is required" };
  }

  mkdirSync(dumpDir, { recursive: true });

  const childEnv = {
    ...process.env,
    ...env,
    NODE_V8_COVERAGE: dumpDir,
  };

  const { child, exit, hasExited } = startChild(
    spawn,
    command,
    args,
    childEnv,
  );

  const readyError = await waitForReadyWithTimeout(
    waitForReady,
    readyTimeoutMs,
  );
  const taskError = readyError ? null : await runTask(task);

  stopChild(child, hasExited);

  const childResult = await exit;
  const signalError = signalFailure(childResult);
  const dumpError = signalError
    ? null
    : await dumpFailure(dumpDir, timeoutMs);

  const error = readyError || taskError || signalError || dumpError;
  if (error) {
    return { exitCode: 1, error };
  }

  const exitError = exitFailure(childResult);
  if (exitError) {
    return exitError;
  }

  return { exitCode: 0, error: null };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForDump(dir, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (existsSync(dir)) {
      const entries = readdirSync(dir);
      if (entries.some((f) => /^coverage-.+\.json$/.test(f))) {
        return true;
      }
    }
    await sleep(25);
  }
  return false;
}

function defaultWaitForReady() {
  return Promise.resolve();
}
