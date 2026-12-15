import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

// Runs the real static page (docs/index.html) inside jsdom and drives its form.
const html = readFileSync(path.resolve(__dirname, "../../docs/index.html"), "utf8");
const body = /<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? "";
const script = /<script>([\s\S]*)<\/script>/.exec(body)?.[1] ?? "";

function field<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
}

function set(id: string, value: string) {
  const el = field<HTMLInputElement | HTMLSelectElement>(id);
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function fill(name: string, reach: string, impact: string, confidence: string, effort: string) {
  set("name", name);
  set("reach", reach);
  set("impact", impact);
  set("confidence", confidence);
  set("effort", effort);
}

const score = () => field("score").textContent;
const addButton = () => field<HTMLButtonElement>("add");
const backlogNames = () =>
  Array.from(document.querySelectorAll("#backlog tr td:first-child")).map((td) =>
    (td.lastChild?.textContent ?? "").trim(),
  );

beforeEach(() => {
  document.body.innerHTML = body.replace(/<script>[\s\S]*<\/script>/, "");
  new Function(script)();
});

describe("RICE calculator", () => {
  it.each([
    ["Onboarding", "1000", "3", "80", "2", "1200.00"],
    ["AI Assistant", "800", "2", "80", "4", "320.00"],
    ["Dark Mode", "600", "1", "80", "2", "240.00"],
  ])("scores %s as (Reach × Impact × Confidence) / Effort", (name, r, i, c, e, expected) => {
    fill(name, r, i, c, e);
    expect(score()).toBe(expected);
    expect(addButton().disabled).toBe(false);
  });

  it("shows — and keeps Add feature disabled until every input is valid", () => {
    expect(score()).toBe("—");
    expect(addButton().disabled).toBe(true);

    fill("Onboarding", "1000", "3", "80", "0");
    expect(score()).toBe("—");
    expect(addButton().disabled).toBe(true);
    expect(field("effort-error").textContent).not.toBe("");

    set("effort", "1.5");
    expect(score()).toBe("—");

    set("effort", "0.5");
    expect(score()).toBe("4800.00");

    set("reach", "-5");
    expect(score()).toBe("—");
    set("reach", "10.5");
    expect(score()).toBe("—");

    set("reach", "1000");
    set("name", "   ");
    expect(score()).toBe("4800.00");
    expect(addButton().disabled).toBe(true);
  });

  it("ranks the backlog from highest to lowest score and sizes bars against the top score", () => {
    fill("Dark Mode", "600", "1", "80", "2");
    addButton().click();
    fill("Zero Reach", "0", "3", "100", "1");
    addButton().click();
    fill("Onboarding", "1000", "3", "80", "2");
    addButton().click();
    fill("AI Assistant", "800", "2", "80", "4");
    addButton().click();

    expect(backlogNames()).toEqual(["Onboarding", "AI Assistant", "Dark Mode", "Zero Reach"]);
    const widths = Array.from(document.querySelectorAll<HTMLElement>("#bars .bar-fill")).map((b) =>
      Number.parseFloat(b.style.width),
    );
    expect(widths[0]).toBe(100);
    expect(widths[1]).toBeCloseTo((320 / 1200) * 100, 5);
    expect(widths[2]).toBeCloseTo(20, 5);
    expect(widths[3]).toBe(0);
  });

  it("clears the calculator after adding, and Reset leaves the backlog alone", () => {
    fill("Onboarding", "1000", "3", "80", "2");
    addButton().click();
    expect(field<HTMLInputElement>("name").value).toBe("");
    expect(score()).toBe("—");

    fill("Draft", "5", "1", "50", "0");
    field("reset-btn").click();
    expect(field<HTMLInputElement>("reach").value).toBe("");
    expect(field("effort-error").textContent).toBe("");
    expect(score()).toBe("—");
    expect(backlogNames()).toEqual(["Onboarding"]);
  });
});
