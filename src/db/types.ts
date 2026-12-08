export type GradingMode = 'verbatim' | 'meaning';

export const GRADING_MODE_LABELS: Record<GradingMode, { title: string; detail: string }> = {
  verbatim: {
    title: 'Word for word',
    detail: 'Military style. Steps must be recited exactly as written.',
  },
  meaning: {
    title: 'By meaning',
    detail: 'Airline style. Steps must be correct in substance and order.',
  },
};

export type AircraftProfile = {
  id: string;
  aircraft: string;
  gradingMode: GradingMode;
  createdAt: string;
  updatedAt: string;
};

export type EpStep = {
  id: string;
  position: number;
  text: string;
};

export type EmergencyProcedure = {
  id: string;
  profileId: string;
  title: string;
  position: number;
  recordingFile: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EmergencyProcedureWithSteps = EmergencyProcedure & { steps: EpStep[] };

export type Limitation = {
  id: string;
  profileId: string;
  name: string;
  value: string;
  recordingFile: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ConsentKind = 'terms' | 'cloud_ai';
export type ConsentAction = 'accepted' | 'withdrawn';

export type ConsentRecord = {
  id: number;
  kind: ConsentKind;
  action: ConsentAction;
  version: string;
  occurredAt: string;
};

/** The item a voice recording belongs to. */
export type RecordingOwner = { kind: 'ep' | 'limitation'; id: string };
