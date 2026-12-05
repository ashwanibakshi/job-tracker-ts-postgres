import { ApplicationBase } from "../repositories/application.repository";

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

export type SortableApplicationField = "id" | "monthlyPayUsd" | "appliedAt";

export type CreateApplicationDTO = Omit<JobApplication, "id" | "appliedAt">;
export type UpdateApplicationDTO = Partial<
  Pick<JobApplication, "status" | "monthlyPayUsd">
>;
export type CreateCompanyDTO = Omit<Companies, "id">;

export type ApplicationFieldMask<T> = { [P in keyof T]: boolean };
export type JobFieldsMask = ApplicationFieldMask<JobApplication>;
export type UpdatePartialMask = Partial<
  ApplicationFieldMask<UpdateApplicationDTO>
>;
export type RequirePay<T> = T extends {
  monthlyPayUsd?: number | null | undefined;
}
  ? Omit<T, "monthlyPayUsd"> & { monthlyPayUsd: number }
  : T;

export type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;

export type ElementOf<T> = T extends (infer Item)[] ? Item : T;

export type RepoRowType<T extends (...args: never[]) => unknown> = ElementOf<
  UnwrapPromise<ReturnType<T>>
>;

export type FirstArg<T> = T extends (
  first: infer A,
  ...rest: unknown[]
) => unknown
  ? A
  : any;

export type SecondArg<T> = T extends (
  first: unknown,
  second: infer B,
  ...rest: unknown[]
) => unknown
  ? B
  : any;
