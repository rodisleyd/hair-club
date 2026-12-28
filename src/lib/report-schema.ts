import { z } from 'zod';

export const HairReportSchema = z.object({
  hairType: z.object({
    curlPattern: z.string().min(1),
    confidence: z.enum(['alta', 'média', 'baixa']),
    length: z.string(),
    volume: z.string(),
    color: z.string(),
    thicknessAppearance: z.string(),
  }),
  observed: z.array(z.string()).default([]),
  inferred: z.array(z.string()).default([]),
  condition: z.object({
    dryness: z.string(),
    frizz: z.string(),
    ends: z.string(),
    oilinessAppearance: z.string(),
    breakageSigns: z.string(),
    notes: z.string(),
  }),
  priorities: z.array(z.string()).default([]),
  careSchedule: z
    .array(
      z.object({
        week: z.number().int().min(1).max(4),
        focus: z.string(),
        actions: z.array(z.string()),
      }),
    )
    .min(1),
  routine: z.object({
    wash: z.string(),
    conditioning: z.string(),
    finishing: z.string(),
    heatProtection: z.string(),
  }),
  productRecommendations: z.array(
    z.object({
      category: z.string(),
      purpose: z.string(),
      characteristicsToLookFor: z.array(z.string()),
      usage: z.string(),
      frequency: z.string(),
      budgetOptions: z.array(z.string()),
    }),
  ),
  naturalOptions: z.array(
    z.object({
      name: z.string(),
      howToUse: z.string(),
      cautions: z.string(),
    }),
  ),
  chemicalGuidance: z.object({
    recommendedToDiscuss: z.array(z.string()),
    avoidForNow: z.array(z.string()),
    patchTestReminder: z.boolean(),
  }),
  haircutSuggestions: z.array(
    z.object({
      name: z.string(),
      whyItFits: z.string(),
      maintenance: z.string(),
    }),
  ),
  avoid: z.array(z.string()).default([]),
  salonServices: z.array(z.string()).default([]),
  warningSigns: z.array(z.string()).default([]),
  summaryForClient: z.string(),
  professionalNotes: z.string(),
});

export type HairReport = z.infer<typeof HairReportSchema>;

export interface StoredAnalysisReport {
  id: string;
  salon_id: string;
  clientName: string;
  mainGoal: string;
  mode: 'ai' | 'demo';
  demoReason?: string;
  createdAt: string;
  allergies?: string;
  report: HairReport;
}
