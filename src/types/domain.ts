export type ApplicationStatus =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "rejected";

export interface Companies {
  id: number;
  name: string;
  website: string;
  isGlobal: boolean;
  createdAt: Date;
}

export interface JobApplication {
  id: number;
  companyId: number;
  roleTitle: string;
  monthlyPayUsd: number;
  status: ApplicationStatus;
  appliedAt: Date;
}

export interface ActivePipelineItem {
  companyName: string;
  roleTitle: string;
  monthlyPayUsd: number;
  status: ApplicationStatus;
}

export interface CompanyApplicationCount {
  id: number;
  name: string;
  applicationCount: number;
}

export interface AboveAverageApplication {
  id: number;
  companyName: string;
  roleTitle: string;
  monthlyPayUsd: number;
  status: ApplicationStatus;
}

export type CreateApplicationDTO = Omit<JobApplication, "id" | "appliedAt">;
export type UpdateApplicationDTO = Partial<
  Pick<JobApplication, "status" | "monthlyPayUsd">
>;
export type CreateCompanyDTO = Omit<Companies, "id">;
