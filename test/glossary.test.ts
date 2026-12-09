import { expect, test } from "bun:test";
import { annotate, validateGlossary } from "../scripts/glossary.ts";

const lean = { term: "Lean", meaning: "A proof checker." };
const mathlib = { term: "Mathlib", meaning: "A library." };
const formal = { term: "Formal Conjectures", meaning: "A collection." };

const linked = (text: string, glossary = [lean, mathlib, formal]) =>
  annotate(text, glossary).map((p) => (typeof p === "string" ? p : `[${p.text}]`)).join("");

test("only the first use of a term is linked", () => {
  expect(linked("Lean checks it. Lean is strict.")).toBe("[Lean] checks it. Lean is strict.");
});

test("a term inside a longer word or identifier is not linked", () => {
  expect(linked("Leaning on Lean4 and Mathlib.Algebra")).toBe("Leaning on Lean4 and [Mathlib].Algebra");
});

test("matching is case-sensitive and an alias links to its term", () => {
  const sorry = { term: "sorry", aliases: ["sorries"], meaning: "A placeholder." };
  expect(linked("I am Sorry. It has sorries.", [sorry])).toBe("I am Sorry. It has [sorries].");
});

test("the longer term wins where two overlap", () => {
  const conjectures = { term: "Conjectures", meaning: "Guesses." };
  expect(linked("Formal Conjectures lists them.", [conjectures, formal])).toBe("[Formal Conjectures] lists them.");
});

test("a text with no terms comes back whole", () => {
  expect(annotate("Nothing here.", [lean])).toEqual(["Nothing here."]);
});

test("a duplicate label, a missing meaning, a bad url and an unused term are rejected", () => {
  const bad = [lean, { ...lean, meaning: "Again." }, { term: "x", meaning: " ", url: "http://x.test" }];
  const errors = validateGlossary(bad, ["Lean"]).join("\n");
  expect(errors).toContain('"Lean" names both Lean and Lean');
  expect(errors).toContain("x): meaning is required");
  expect(errors).toContain("x): url must be a full https address");
  expect(errors).toContain('"x" is not used by any summary');
});

test("a valid glossary that every term appears in passes", () => {
  expect(validateGlossary([lean, mathlib], ["Lean uses Mathlib."])).toEqual([]);
});
