export type PipelineEvent =
  | { type: "APPLIED"; roleTitle: string; date: string }
  | { type: "INTERVIEW_SCHEDULED"; round: number; interviewer: string }
  | { type: "OFFER_RECEIVED"; monthlyPayUsd: number }
  | { type: "REJECTED"; reason?: string };
