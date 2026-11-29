// Runs the deliverable as it ships: the built dist/main.js as its own process,
// against a real Postgres, reached only over HTTP.
import { spawn, type ChildProcess } from "node:child_process";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";

const READY = /listening on port (\d+)/;
const STARTUP_TIMEOUT_MS = 30_000;

export interface RunningService {
  readonly baseUrl: string;
  stop(): Promise<void>;
}

// Waits for the readiness signal the service prints once it accepts requests;
// a process that exits or stays silent fails the run instead of being waited on.
function awaitReadiness(child: ChildProcess): Promise<number> {
  return new Promise((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => {
      reject(
        new Error(
          `the service gave no readiness signal within ${String(STARTUP_TIMEOUT_MS)} ms:\n${output}`,
        ),
      );
    }, STARTUP_TIMEOUT_MS);
    const onData = (chunk: Buffer) => {
      output += chunk.toString();
      const ready = READY.exec(output);
      if (ready?.[1] !== undefined) {
        clearTimeout(timer);
        resolve(Number(ready[1]));
      }
    };
    child.stdout?.on("data", onData);
    child.stderr?.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(
        new Error(`the service exited with status ${String(code)} before it was ready:\n${output}`),
      );
    });
  });
}

export async function startService(entry: string): Promise<RunningService> {
  const database: StartedPostgreSqlContainer = await new PostgreSqlContainer(
    "postgres:17.2",
  ).start();
  const child = spawn(process.execPath, [entry], {
    env: { ...process.env, DATABASE_URL: database.getConnectionUri(), PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    const port = await awaitReadiness(child);
    return {
      baseUrl: `http://127.0.0.1:${String(port)}`,
      async stop() {
        child.kill("SIGTERM");
        await database.stop();
      },
    };
  } catch (error) {
    child.kill("SIGKILL");
    await database.stop();
    throw error;
  }
}
