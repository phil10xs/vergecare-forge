/**
 * E2E-only stand-in for @forge/bridge (vite aliases to this file when
 * VC_E2E=1). The real bridge throws at import outside Atlassian products,
 * so automated browser tests inject `window.__vcBridge` instead.
 * Production builds never include this file.
 */
function active(): {
  invoke: (name: string, payload?: unknown) => Promise<unknown>;
  requestJira: (path: string, options?: unknown) => Promise<{ ok: boolean }>;
} {
  const injected = (globalThis as unknown as { __vcBridge?: unknown }).__vcBridge;
  if (!injected) throw new Error("window.__vcBridge is not installed.");
  return injected as never;
}

export async function invoke(name: string, payload?: unknown): Promise<unknown> {
  return active().invoke(name, payload);
}

export async function requestJira(
  path: string,
  options?: unknown,
): Promise<{ ok: boolean }> {
  return active().requestJira(path, options);
}
