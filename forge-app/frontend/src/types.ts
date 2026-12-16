export interface SamRegion {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fw: number;
  fh: number;
}

export interface DefectSnag {
  action: string;
  areas: string[];
}

export interface Defect {
  mediaId: string;
  kind: string;
  mimeType: string;
  playbackUrl: string;
  transcript: string | null;
  description: string | null;
  trade: string | null;
  regions: SamRegion[];
  snag: DefectSnag | null;
}

export interface ChecklistEntry {
  id: string;
  section: string;
  label: string;
  checked: boolean;
  note: string | null;
}

export interface InspectionReport {
  notes: string;
  siteCondition: string | null;
  hazards: string | null;
  materials: string | null;
  nextSteps: string | null;
}

export interface Inspection {
  id: string;
  status: string;
  title: string;
  trade: string | null;
  severity: string | null;
  costBand: string | null;
  priority: string;
  propertyAddress: string | null;
  defects: Defect[];
  checklist: ChecklistEntry[];
  report: InspectionReport | null;
}

export interface SubmissionBlob {
  url: string;
  name: string;
  type: string;
  size: number;
}
