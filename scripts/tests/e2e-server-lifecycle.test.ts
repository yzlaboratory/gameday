import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EventEmitter } from "node:events";
import { runE2eServer } from "../e2e-server-lifecycle.mjs";

class FakeChild extends EventEmitter {
  killed: NodeJS.Signals | null = null;
  pid = 9999;
  kill(signal: NodeJS.Signals = "SIGTERM") {
    this.killed = signal;
    return true;
  }
}

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "e2e-life-"));
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("runE2eServer", () => {
  it("exits 0 when child writes a coverage dump on SIGTERM", async () => {
    const dumpDir = join(tmp, "dump");
    mkdirSync(dumpDir, { recursive: true });

    const child = new FakeChild();

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: {},
      dumpDir,
      timeoutMs: 1000,
      readyTimeoutMs: 1000,
      spawn: () => child as any,
      waitForReady: async () => {},
      task: async () => {
        return { ok: true };
      },
    });

    setTimeout(() => {
      writeFileSync(join(dumpDir, "coverage-abc.json"), "{}");
      child.emit("exit", 0, null);
    }, 20);

    const result = await promise;
    expect(result.exitCode).toBe(0);
    expect(child.killed).toBe("SIGTERM");
  });

  it("exits non-zero when child never writes a dump file before timeout", async () => {
    const dumpDir = join(tmp, "dump");
    mkdirSync(dumpDir, { recursive: true });

    const child = new FakeChild();

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: {},
      dumpDir,
      timeoutMs: 100,
      readyTimeoutMs: 1000,
      spawn: () => child as any,
      waitForReady: async () => {},
      task: async () => ({ ok: true }),
    });

    setTimeout(() => {
      child.emit("exit", 0, null);
    }, 10);

    const result = await promise;
    expect(result.exitCode).not.toBe(0);
    expect(result.error).toMatch(/dump/i);
  });

  it("surfaces failure (non-zero exit) when child is SIGKILL'd externally", async () => {
    const dumpDir = join(tmp, "dump");
    mkdirSync(dumpDir, { recursive: true });

    const child = new FakeChild();

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: {},
      dumpDir,
      timeoutMs: 1000,
      readyTimeoutMs: 1000,
      spawn: () => child as any,
      waitForReady: async () => {},
      task: async () => ({ ok: true }),
    });

    setTimeout(() => {
      child.emit("exit", null, "SIGKILL");
    }, 10);

    const result = await promise;
    expect(result.exitCode).not.toBe(0);
    expect(result.error).toMatch(/sigkill|signal/i);
  });

  it("propagates the task's failure as a non-zero exit", async () => {
    const dumpDir = join(tmp, "dump");
    mkdirSync(dumpDir, { recursive: true });

    const child = new FakeChild();

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: {},
      dumpDir,
      timeoutMs: 1000,
      readyTimeoutMs: 1000,
      spawn: () => child as any,
      waitForReady: async () => {},
      task: async () => {
        throw new Error("playwright failed");
      },
    });

    setTimeout(() => {
      writeFileSync(join(dumpDir, "coverage-xyz.json"), "{}");
      child.emit("exit", 0, null);
    }, 20);

    const result = await promise;
    expect(result.exitCode).not.toBe(0);
    expect(result.error).toMatch(/playwright failed/);
    expect(child.killed).toBe("SIGTERM");
  });

  it("fails clearly when the server never becomes ready", async () => {
    const dumpDir = join(tmp, "dump");
    mkdirSync(dumpDir, { recursive: true });

    const child = new FakeChild();

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: {},
      dumpDir,
      timeoutMs: 1000,
      readyTimeoutMs: 50,
      spawn: () => child as any,
      waitForReady: async () => {
        throw new Error("readiness probe timed out");
      },
      task: async () => ({ ok: true }),
    });

    setTimeout(() => {
      child.emit("exit", 0, null);
    }, 20);

    const result = await promise;
    expect(result.exitCode).not.toBe(0);
    expect(result.error).toMatch(/readi|ready/i);
  });

  it("creates the dump dir if it doesn't exist", async () => {
    const dumpDir = join(tmp, "missing-dir", "dump");
    expect(existsSync(dumpDir)).toBe(false);

    const child = new FakeChild();

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: {},
      dumpDir,
      timeoutMs: 1000,
      readyTimeoutMs: 1000,
      spawn: () => child as any,
      waitForReady: async () => {},
      task: async () => ({ ok: true }),
    });

    setTimeout(() => {
      writeFileSync(join(dumpDir, "coverage-1.json"), "{}");
      child.emit("exit", 0, null);
    }, 20);

    const result = await promise;
    expect(result.exitCode).toBe(0);
    expect(existsSync(dumpDir)).toBe(true);
  });

  it("requires a dumpDir and a task function", async () => {
    const missingDump = await runE2eServer({
      command: "node",
      args: [],
      dumpDir: "",
      waitForReady: async () => {},
      task: async () => ({ ok: true }),
    });
    expect(missingDump.exitCode).toBe(2);
    expect(missingDump.error).toMatch(/dumpDir/i);

    const missingTask = await runE2eServer({
      command: "node",
      args: [],
      dumpDir: join(tmp, "dump"),
      waitForReady: async () => {},
    });
    expect(missingTask.exitCode).toBe(2);
    expect(missingTask.error).toMatch(/task/i);
  });

  it("uses the default readiness wait and reports a non-zero child exit code", async () => {
    const dumpDir = join(tmp, "dump");
    mkdirSync(dumpDir, { recursive: true });
    const child = new FakeChild();

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: {},
      dumpDir,
      timeoutMs: 1000,
      spawn: () => child as any,
      task: async () => ({ ok: true }),
    });

    setTimeout(() => {
      writeFileSync(join(dumpDir, "coverage-exit.json"), "{}");
      child.emit("exit", 7, null);
    }, 20);

    const result = await promise;
    expect(result.exitCode).toBe(7);
    expect(result.error).toMatch(/code 7/);
  });

  it("passes NODE_V8_COVERAGE in the child env equal to dumpDir", async () => {
    const dumpDir = join(tmp, "dump");
    mkdirSync(dumpDir, { recursive: true });

    const child = new FakeChild();
    let observedEnv: NodeJS.ProcessEnv | undefined;

    const promise = runE2eServer({
      command: "node",
      args: ["server.mjs"],
      env: { FOO: "bar" },
      dumpDir,
      timeoutMs: 1000,
      readyTimeoutMs: 1000,
      spawn: (_cmd: string, _args: string[], opts?: { env?: NodeJS.ProcessEnv }) => {
        observedEnv = opts?.env as NodeJS.ProcessEnv | undefined;
        return child as any;
      },
      waitForReady: async () => {},
      task: async () => ({ ok: true }),
    });

    setTimeout(() => {
      writeFileSync(join(dumpDir, "coverage-1.json"), "{}");
      child.emit("exit", 0, null);
    }, 20);

    await promise;
    expect(observedEnv?.NODE_V8_COVERAGE).toBe(dumpDir);
    expect(observedEnv?.FOO).toBe("bar");
  });
});
