import { describe, expect, it } from "vitest";
import { toMessages } from "../gateway";

describe("toMessages", () => {
  it("puts earlier turns between the system prompt and the new question, oldest first", () => {
    const turns = [
      { question: "What's on tomorrow?", answer: "root = Stack([a])" },
      { question: "Who's on it?", answer: "root = Stack([b])" },
    ];
    expect(toMessages("SYS", turns, "Context…\nQuestion: And Friday?")).toEqual([
      { role: "system", content: "SYS" },
      { role: "user", content: "What's on tomorrow?" },
      { role: "assistant", content: "root = Stack([a])" },
      { role: "user", content: "Who's on it?" },
      { role: "assistant", content: "root = Stack([b])" },
      { role: "user", content: "Context…\nQuestion: And Friday?" },
    ]);
  });

  it("is just system and question with no turns", () => {
    expect(toMessages("SYS", [], "Q")).toEqual([
      { role: "system", content: "SYS" },
      { role: "user", content: "Q" },
    ]);
  });
});
