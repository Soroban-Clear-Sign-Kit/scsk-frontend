import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

const CSS_PATH = path.resolve(__dirname, "../../src/styles.module.css");
const cssSource = fs.readFileSync(CSS_PATH, "utf-8");

function extractTokensFromBlock(blockCss: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  const regex = /(--clearsign-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(blockCss)) !== null) {
    const key = match[1];
    const value = match[2];
    if (key && value) {
      tokens[key] = value.trim();
    }
  }
  return tokens;
}

function getThemeTokens(): {
  light: Record<string, string>;
  dark: Record<string, string>;
} {
  const lightMatch = cssSource.match(
    /:root,\s*\[data-theme="light"\]\s*\{([\s\S]*?)\}/,
  );
  const darkMatch = cssSource.match(
    /:root\[data-theme="dark"\],\s*\[data-theme="dark"\]\s*\{([\s\S]*?)\}/,
  );

  if (!lightMatch?.[1] || !darkMatch?.[1]) {
    throw new Error(
      "Could not locate light/dark token blocks in src/styles.module.css",
    );
  }

  return {
    light: extractTokensFromBlock(lightMatch[1]),
    dark: extractTokensFromBlock(darkMatch[1]),
  };
}

function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function getLuminance(hex: string): number {
  const normalized = hex.replace("#", "");
  const r = parseInt(normalized.substring(0, 2), 16);
  const g = parseInt(normalized.substring(2, 4), 16);
  const b = parseInt(normalized.substring(4, 6), 16);
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

function requireToken(tokens: Record<string, string>, name: string): string {
  const val = tokens[name];
  expect(val, `Missing CSS token ${name} in src/styles.module.css`).toMatch(
    /^#[0-9a-fA-F]{6}$/,
  );
  return val as string;
}

describe("WCAG AA Theme Contrast Verification (parsed directly from src/styles.module.css)", () => {
  const WCAG_AA_NORMAL_TEXT_MIN = 4.5;
  const { light, dark } = getThemeTokens();

  describe("Dark Mode Tokens (src/styles.module.css)", () => {
    it("ensures normal dark mode body text exceeds WCAG AA against background", () => {
      const ratio = getContrastRatio(
        requireToken(dark, "--clearsign-text"),
        requireToken(dark, "--clearsign-bg"),
      );
      expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
    });

    it("ensures dark mode muted text meets WCAG AA against background and surface", () => {
      const muted = requireToken(dark, "--clearsign-text-muted");
      expect(
        getContrastRatio(muted, requireToken(dark, "--clearsign-bg")),
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
      expect(
        getContrastRatio(muted, requireToken(dark, "--clearsign-surface")),
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
    });

    it("ensures primary action button text meets WCAG AA in dark mode", () => {
      const ratio = getContrastRatio(
        requireToken(dark, "--clearsign-primary-text"),
        requireToken(dark, "--clearsign-primary"),
      );
      expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
    });

    it("ensures all risk banners (ok, review, blocked, info) meet WCAG AA in dark mode", () => {
      const pairs: Array<[string, string]> = [
        ["--clearsign-risk-ok-text", "--clearsign-risk-ok-bg"],
        ["--clearsign-risk-review-text", "--clearsign-risk-review-bg"],
        ["--clearsign-risk-blocked-text", "--clearsign-risk-blocked-bg"],
        ["--clearsign-risk-info-text", "--clearsign-risk-info-bg"],
      ];
      for (const [fg, bg] of pairs) {
        expect(
          getContrastRatio(requireToken(dark, fg), requireToken(dark, bg)),
          `Contrast failed for ${fg} on ${bg}`,
        ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
      }
    });

    it("ensures positive and negative balance indicators meet WCAG AA against dark surface", () => {
      const surface = requireToken(dark, "--clearsign-surface");
      expect(
        getContrastRatio(requireToken(dark, "--clearsign-positive"), surface),
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
      expect(
        getContrastRatio(requireToken(dark, "--clearsign-negative"), surface),
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
    });
  });

  describe("Light Mode Tokens (src/styles.module.css)", () => {
    it("ensures light mode text, muted text, and primary button meet WCAG AA", () => {
      const bg = requireToken(light, "--clearsign-bg");
      expect(
        getContrastRatio(requireToken(light, "--clearsign-text"), bg),
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
      expect(
        getContrastRatio(requireToken(light, "--clearsign-text-muted"), bg),
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
      expect(
        getContrastRatio(
          requireToken(light, "--clearsign-primary-text"),
          requireToken(light, "--clearsign-primary"),
        ),
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
    });

    it("ensures all risk banners (ok, review, blocked, info) meet WCAG AA in light mode", () => {
      const pairs: Array<[string, string]> = [
        ["--clearsign-risk-ok-text", "--clearsign-risk-ok-bg"],
        ["--clearsign-risk-review-text", "--clearsign-risk-review-bg"],
        ["--clearsign-risk-blocked-text", "--clearsign-risk-blocked-bg"],
        ["--clearsign-risk-info-text", "--clearsign-risk-info-bg"],
      ];
      for (const [fg, bg] of pairs) {
        expect(
          getContrastRatio(requireToken(light, fg), requireToken(light, bg)),
          `Contrast failed for ${fg} on ${bg}`,
        ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT_MIN);
      }
    });
  });
});
