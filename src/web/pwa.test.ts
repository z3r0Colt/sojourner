import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prompt = vi.fn();
vi.mock("../components/ui/toast", () => ({ toast: { prompt: (...args: unknown[]) => prompt(...args) } }));

/** The browser's service workers, as far as pwa.ts asks of them. */
class Workers extends EventTarget {
  controller: object | null = null;
  registration = Object.assign(new EventTarget(), { waiting: null as { postMessage: (m: string) => void } | null, installing: null, update: () => Promise.resolve() });
  register = () => Promise.resolve(this.registration);
  takeOver() {
    this.controller = {};
    this.dispatchEvent(new Event("controllerchange"));
  }
}

let workers: Workers;
const reload = vi.fn();

async function open(controlled: boolean, waiting = false) {
  workers = new Workers();
  if (controlled) workers.controller = {};
  if (waiting) workers.registration.waiting = { postMessage: vi.fn() };
  vi.stubGlobal("navigator", { serviceWorker: workers, userAgent: "", platform: "", maxTouchPoints: 0 });
  (await import("./pwa")).start();
  await Promise.resolve();
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubEnv("PROD", true);
  vi.stubGlobal("location", { reload });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  prompt.mockClear();
  reload.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("a service worker taking the page over", () => {
  it("does not reload a first visit", async () => {
    await open(false);
    workers.takeOver();
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads once when a new version replaces the first, in that same visit or a later one", async () => {
    await open(false);
    workers.takeOver();
    workers.takeOver();
    workers.takeOver();
    expect(reload).toHaveBeenCalledTimes(1);

    vi.resetModules();
    reload.mockClear();
    await open(true, true);
    expect(prompt).toHaveBeenCalledTimes(1);
    workers.takeOver();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
