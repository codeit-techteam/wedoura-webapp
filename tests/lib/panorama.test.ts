import { describe, expect, it } from "vitest";
import { canBe360, degToRad, looksEquirect, xmpSaysEquirect } from "@/lib/panorama";

describe("looksEquirect", () => {
  it("accepts exact 2:1", () => {
    expect(looksEquirect(4096, 2048)).toBe(true);
    expect(looksEquirect(8192, 4096)).toBe(true);
  });

  it("accepts 2:1 within 1%", () => {
    expect(looksEquirect(4096, 2068)).toBe(true); // 0.97% off
    expect(looksEquirect(4056, 2048)).toBe(true);
  });

  it("rejects beyond 1%", () => {
    expect(looksEquirect(4096, 2100)).toBe(false);
    expect(looksEquirect(3000, 2000)).toBe(false);
    expect(looksEquirect(1600, 2400)).toBe(false);
  });

  it("rejects degenerate sizes", () => {
    expect(looksEquirect(0, 0)).toBe(false);
    expect(looksEquirect(-4096, -2048)).toBe(false);
  });
});

describe("xmpSaysEquirect", () => {
  it("matches GPano attribute form", () => {
    expect(xmpSaysEquirect('<rdf:Description GPano:ProjectionType="equirectangular"/>')).toBe(true);
  });

  it("matches GPano element form", () => {
    expect(xmpSaysEquirect("<GPano:ProjectionType>equirectangular</GPano:ProjectionType>")).toBe(true);
  });

  it("needs the GPano namespace", () => {
    expect(xmpSaysEquirect('ProjectionType="equirectangular"')).toBe(false);
  });

  it("rejects other projections and plain text", () => {
    expect(xmpSaysEquirect('GPano:ProjectionType="cylindrical"')).toBe(false);
    expect(xmpSaysEquirect("an ordinary jpeg header")).toBe(false);
  });
});

describe("canBe360", () => {
  it("allows roughly 2:1 at any width", () => {
    expect(canBe360(1200, 600)).toBe(true);
    expect(canBe360(1800, 1000)).toBe(true); // 1.8:1
    expect(canBe360(2200, 1000)).toBe(true); // 2.2:1
  });

  it("refuses ordinary photo shapes", () => {
    expect(canBe360(525, 350)).toBe(false); // 3:2
    expect(canBe360(1600, 900)).toBe(false); // 16:9
    expect(canBe360(1600, 2400)).toBe(false);
    expect(canBe360(0, 0)).toBe(false);
  });
});

describe("conversion", () => {
  it("converts degrees to radians", () => {
    expect(degToRad(180)).toBeCloseTo(Math.PI);
    expect(degToRad(0)).toBe(0);
    expect(degToRad(90)).toBeCloseTo(Math.PI / 2);
  });
});
