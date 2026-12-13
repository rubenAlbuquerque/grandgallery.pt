/**
 * The few Cloudflare Workers runtime types this project uses (D1, the execution context, the handler and the
 * `cloudflare:workers` module). Not the full `@cloudflare/workers-types`: those redefine browser globals
 * (Element, Response…) and break the type-checking of the browser scripts, which share this TypeScript project.
 * The Env interface (bindings and variables) is generated from wrangler.jsonc: `pnpm cf:types`.
 * Shapes follow https://developers.cloudflare.com/d1/worker-api/ and /workers/runtime-apis/handlers/.
 */

interface D1Meta {
  duration: number;
  size_after: number;
  rows_read: number;
  rows_written: number;
  last_row_id: number;
  changed_db: boolean;
  changes: number;
}
interface D1Response {
  success: true;
  meta: D1Meta & Record<string, unknown>;
  error?: never;
}
type D1Result<T = unknown> = D1Response & { results: T[] };
interface D1ExecResult {
  count: number;
  duration: number;
}
declare abstract class D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(colName: string): Promise<T | null>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  raw<T = unknown[]>(options: { columnNames: true }): Promise<[string[], ...T[]]>;
  raw<T = unknown[]>(options?: { columnNames?: false }): Promise<T[]>;
}
declare abstract class D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<D1ExecResult>;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}
interface ScheduledController {
  readonly scheduledTime: number;
  readonly cron: string;
  noRetry(): void;
}
interface ExportedHandler<E = unknown> {
  fetch?: (request: Request, env: E, ctx: ExecutionContext) => Response | Promise<Response>;
  scheduled?: (controller: ScheduledController, env: E, ctx: ExecutionContext) => void | Promise<void>;
}

declare module 'cloudflare:workers' {
  /** The Worker's bindings and variables (wrangler.jsonc, secrets), available anywhere in server code. */
  export const env: Cloudflare.Env;
}
