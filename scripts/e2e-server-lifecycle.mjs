
import { spawn as defaultSpawn } from "node:child_process";
import { mkdirSync, readdirSync, existsSync } from "node:fs";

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

  const child = spawn(command, args, {
    env: childEnv,
    stdio: ["ignore", "inherit", "inherit"],
  });

  let childExited = false;
  let exitCode = null;
  let exitSignal = null;
  const childExit = new Promise((resolve) => {
    child.once("exit", (code, signal) => {
      childExited = true;
      exitCode = code;
      exitSignal = signal;
      resolve({ code, signal });
    });
  });

  let readyError = null;
  try {
    await Promise.race([
      waitForReady(),
      sleep(readyTimeoutMs).then(() => {
        throw new Error(`server never became ready within ${readyTimeoutMs}ms`);
      }),
    ]);
  } catch (err) {
    readyError = err instanceof Error ? err.message : String(err);
  }

  let taskError = null;
  if (!readyError) {
    try {
      await task();
    } catch (err) {
      taskError = err instanceof Error ? err.message : String(err);
    }
  }

  if (!childExited) {
    try {
      child.kill("SIGTERM");
    } catch {
    }
  }

  const childResult = await childExit;

  let signalError = null;
  if (childResult.signal && childResult.signal !== "SIGTERM") {
    signalError = `server child terminated by signal ${childResult.signal}`;
  }

  let dumpError = null;
  if (!signalError) {
    const found = await waitForDump(dumpDir, timeoutMs);
    if (!found) {
      dumpError = `no V8 coverage dump appeared in ${dumpDir} within ${timeoutMs}ms`;
    }
  }

  const error = readyError || taskError || signalError || dumpError;
  if (error) {
    return { exitCode: 1, error };
  }

  if (typeof childResult.code === "number" && childResult.code !== 0) {
    return {
      exitCode: childResult.code,
      error: `server child exited with code ${childResult.code}`,
    };
  }

  return { exitCode: 0 };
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

async function defaultWaitForReady() {
}
