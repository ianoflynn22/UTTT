import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rememberNext, takeNext } from "./auth-next";

describe("auth-next", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it("returns the remembered path once", () => {
    rememberNext("/c/ann");
    expect(takeNext()).toBe("/c/ann");
    expect(takeNext()).toBeNull();
  });

  it("ignores other sites and malformed values", () => {
    for (const path of ["//evil.example", "/\\evil.example", "https://evil.example"]) {
      rememberNext(path);
      expect(takeNext()).toBeNull();
    }
    localStorage.setItem("uttt-next", "{");
    expect(takeNext()).toBeNull();
  });

  it("forgets after an hour", () => {
    vi.useFakeTimers();
    rememberNext("/online");
    vi.advanceTimersByTime(61 * 60 * 1000);
    expect(takeNext()).toBeNull();
  });
});
