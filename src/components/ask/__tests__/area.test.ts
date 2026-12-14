import { describe, expect, it } from "vitest";
import { answerArea } from "../area";

describe("answerArea", () => {
  it("finds the schedule area from a schedule component", () => {
    const text = 'root = Stack([title, avail])\ntitle = Heading("Free Thursday")\navail = StaffAvailability("2026-12-17", 12, 17, "v3")';
    expect(answerArea(text)).toBe("sched");
  });

  it("is null when only core and edge-state components are used", () => {
    const offTopic = 'root = Stack([e, chips])\ne = EmptyState("I can only help with your business", "")\nchips = FollowUpChips(["What\'s on tomorrow?"])';
    expect(answerArea(offTopic)).toBeNull();
    expect(answerArea('root = Stack([p])\np = PickOne("Which Grace?", [])')).toBeNull();
  });

  it("goes by the first domain component when an answer mixes areas", () => {
    const text = 'root = Stack([owed, list, week])\nowed = Stat("Owed", "owed", "2026-12-01", "2026-12-14")\nlist = UnpaidList()\nweek = WeekStrip("2026-12-14")';
    expect(answerArea(text)).toBe("money");
  });

  it("maps customers and documents too", () => {
    expect(answerArea('root = Stack([c])\nc = CustomerCard("Ava Wright")')).toBe("cust");
    expect(answerArea('root = Stack([d])\nd = DocumentExpiryList(false)')).toBe("docs");
  });

  it("is null while the first component name is still streaming in", () => {
    expect(answerArea("root = Stack([a])\na = StaffAvail")).toBeNull();
    expect(answerArea("")).toBeNull();
  });
});
