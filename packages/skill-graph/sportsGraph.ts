
export interface LearningRecord {
  id: string;
  skill: string;

  sessions: {
    date: string;
    activity: string;

    evidenceStatus:
      | "observed"
      | "uncertain"
      | "not_assessed";

    evidenceId?: string;
    notes: string;
  }[];

  retentionStatus:
    | "not_assessed"
    | "observed"
    | "uncertain";

  transferStatus:
    | "not_assessed"
    | "observed"
    | "uncertain";
}

export function createLearningRecord(
  skill: string
): LearningRecord {

  return {
    id: crypto.randomUUID(),
    skill,
    sessions: [],
    retentionStatus: "not_assessed",
    transferStatus: "not_assessed"
  };
}

export function addLearningSession(
  record: LearningRecord,
  activity: string,
  evidenceStatus: "observed" | "uncertain" | "not_assessed"
): LearningRecord {

  return {
    ...record,
    sessions: [
      ...record.sessions,
      {
        date: new Date().toISOString(),
        activity,
        evidenceStatus,
        notes: ""
      }
    ]
  };
}
