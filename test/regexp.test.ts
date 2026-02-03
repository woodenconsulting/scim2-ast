import { parse, filter } from "../src/index";
import { describe, it, expect } from "vitest";

describe("Regexp Operator", () => {
  it("should support regexp operator", () => {
    const f = parse('userName regexp "^[a-z]+\\.[a-z]+$"');
    expect((f as any).op).toBe("regexp");
    expect((f as any).compValue).toBe("^[a-z]+\\.[a-z]+$");
    
    const user1 = { userName: "john.doe" };
    const user2 = { userName: "John.Doe" }; // Case sensitive by default
    const user3 = { userName: "john" };
    
    expect(filter(f)(user1)).toBe(true);
    expect(filter(f)(user2)).toBe(false);
    expect(filter(f)(user3)).toBe(false);
  });

  it("should handle invalid regexp", () => {
    // Should be handled gracefully, assuming the parser allows string value.
    // However, the Tester catches errors and returns false.
    const f = parse('userName regexp "["'); // Invalid regex
    
    const user1 = { userName: "john.doe" };
    expect(filter(f)(user1)).toBe(false);
  });
  
  it("should handle null/undefined", () => {
    const f = parse('userName regexp "^.*$"');
    expect(filter(f)({ userName: null })).toBe(false);
    expect(filter(f)({ userName: undefined })).toBe(false);
  });
});
