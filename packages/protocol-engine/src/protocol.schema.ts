
import { z } from "zod";

export const ProtocolSchema = z.object({
  id: z.string().min(1),
  version: z.string().min(1),

  sport: z.string().min(1),
  task: z.string().min(1),

  requiredObservations: z.array(z.string()).min(1),

  captureConditions: z.object({
    cameraView: z.enum(["front", "side", "any"]),
    notes: z.string()
  }),

  states: z.array(z.string()).min(1),

  transitions: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      ruleId: z.string()
    })
  ),

  rules: z.array(
    z.object({
      id: z.string(),
      description: z.string(),
      requiresCoachReview: z.boolean()
    })
  ),

  feedbackPhraseIds: z.array(z.string()),

  reviewRequirements: z.object({
    coachReviewRequired: z.boolean(),
    status: z.enum(["draft", "reviewed", "approved"])
  })
});

export type SportsProtocol =
  z.infer<typeof ProtocolSchema>;
