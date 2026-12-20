
import { describe, it, expect } from "vitest";
import { ProtocolSchema } from "../src/protocol.schema";

const demoProtocol = {
  id: "squat-demo",
  version: "0.1.0",
  sport: "General Fitness",
  task: "Squat observation",
  requiredObservations: ["hip_visibility"],
  captureConditions: {
    cameraView: "side",
    notes: "Demo only"
  },
  states: ["ready", "completed"],
  transitions: [],
  rules: [
    {
      id: "visibility",
      description: "Check visibility",
      requiresCoachReview: true
    }
  ],
  feedbackPhraseIds: ["camera_visibility"],
  reviewRequirements: {
    coachReviewRequired: true,
    status: "draft"
  }
};

describe("Sports Protocol Engine", () => {

  it("accepts a valid protocol", () => {
    const result = ProtocolSchema.safeParse(demoProtocol);
    expect(result.success).toBe(true);
  });

  it("rejects a protocol without an ID", () => {
    const invalid = { ...demoProtocol, id: "" };
    const result = ProtocolSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

});
