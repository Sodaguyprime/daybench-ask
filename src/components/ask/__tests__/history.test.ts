import { describe, expect, it } from "vitest";
import { back, canBack, canForward, current, emptyHistory, forward, HISTORY_MAX, push, setText, TURN_MAX_CHARS, turnsFor, turnsToSend } from "../history";

const a = (q: string) => ({ question: q, text: `root = Text("${q}")` });

describe("answer history", () => {
  it("starts on the ask home with nothing to go back or forward to", () => {
    const h = emptyHistory();
    expect(current(h)).toBeNull();
    expect(canBack(h)).toBe(false);
    expect(canForward(h)).toBe(false);
  });

  it("shows the newest answer after a push, and Back from the first answer returns home", () => {
    const h = push(emptyHistory(), a("q1"));
    expect(current(h)?.question).toBe("q1");
    expect(canBack(h)).toBe(true);
    expect(current(back(h))).toBeNull();
  });

  it("steps Back and Forward through stored answers, replaying their text", () => {
    const h = push(push(push(emptyHistory(), a("q1")), a("q2")), a("q3"));
    const b2 = back(back(h));
    expect(current(b2)).toEqual(a("q1"));
    expect(canForward(b2)).toBe(true);
    expect(current(forward(b2))).toEqual(a("q2"));
    expect(canForward(h)).toBe(false);
    expect(forward(h)).toBe(h);
  });

  it("drops the forward answers when a new question is asked after going Back", () => {
    const h = push(back(push(push(emptyHistory(), a("q1")), a("q2"))), a("q3"));
    expect(h.entries.map((e) => e.question)).toEqual(["q1", "q3"]);
    expect(canForward(h)).toBe(false);
  });

  it("keeps only the newest HISTORY_MAX answers", () => {
    let h = emptyHistory();
    for (let i = 1; i <= HISTORY_MAX + 3; i++) h = push(h, a(`q${i}`));
    expect(h.entries).toHaveLength(HISTORY_MAX);
    expect(h.entries[0].question).toBe("q4");
    expect(current(h)?.question).toBe(`q${HISTORY_MAX + 3}`);
  });

  it("updates the text of the answer on screen while it streams, without touching the rest", () => {
    const h = push(push(emptyHistory(), a("q1")), { question: "q2", text: "" });
    const s = setText(h, "root = Stack([])");
    expect(current(s)?.text).toBe("root = Stack([])");
    expect(s.entries[0]).toBe(h.entries[0]);
    expect(setText(emptyHistory(), "x")).toEqual(emptyHistory());
  });
});

describe("turnsFor (follow-up context)", () => {
  it("is empty on the ask home: a question asked there starts a new conversation", () => {
    let h = push(emptyHistory(), a("q1"));
    h = { ...h, index: -1 };
    expect(turnsFor(h)).toEqual([]);
  });

  it("gives the answers up to the one on screen, oldest first, at most 3", () => {
    let h = emptyHistory();
    for (const q of ["q1", "q2", "q3", "q4"]) h = push(h, a(q));
    expect(turnsFor(h).map((t) => t.question)).toEqual(["q2", "q3", "q4"]);
    expect(turnsFor(back(h)).map((t) => t.question)).toEqual(["q1", "q2", "q3"]);
  });

  it("skips answers that failed, and trims long ones", () => {
    let h = push(emptyHistory(), { question: "big", text: "x".repeat(5000) });
    h = push(h, { question: "failed", text: "" });
    const turns = turnsFor(h);
    expect(turns.map((t) => t.question)).toEqual(["big"]);
    expect(turns[0].answer.length).toBe(TURN_MAX_CHARS);
  });
});

describe("turnsToSend", () => {
  const twoAnswers = push(push(emptyHistory(), a("Who owes me?")), a("And last month?"));

  it("sends the conversation with a follow-up", () => {
    expect(turnsToSend(twoAnswers)).toHaveLength(2);
  });

  it("sends the conversation before the answer a retry replaces", () => {
    expect(turnsToSend(twoAnswers, { replace: true })).toEqual([{ question: "Who owes me?", answer: a("Who owes me?").text }]);
  });

  it("sends nothing for a suggestion chip, so it can be answered from its recording (S6.2)", () => {
    expect(turnsToSend(twoAnswers, { fresh: true })).toEqual([]);
  });
});
