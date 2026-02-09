import { parse, filter } from "../src/index";
import { describe, it, expect } from "vitest";

describe("Nil Value", () => {
  it("should support nil value in eq", () => {
    const f = parse('email eq nil');
    expect((f as any).op).toBe("eq");
    expect((f as any).compValue).toBe(null);
    
    const user1 = { email: null };
    const user2 = { email: "test" };
    const user3 = { email: undefined };
    
    expect(filter(f)(user1)).toBe(true);
    expect(filter(f)(user2)).toBe(false);
    expect(filter(f)(user3)).toBe(true);
  });

  it("should support nil value in ne", () => {
    const f = parse('email ne nil');
    expect((f as any).op).toBe("ne");
    expect((f as any).compValue).toBe(null);
    
    const user1 = { email: null };
    const user2 = { email: "test" };
    const user3 = { email: undefined };
    
    expect(filter(f)(user1)).toBe(false);
    expect(filter(f)(user2)).toBe(true);
    expect(filter(f)(user3)).toBe(false);
  });
});
