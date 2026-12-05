import {
  ApplicationStatus,
  CreateApplicationDTO,
  CreateCompanyDTO,
  JobApplication,
  SortableApplicationField,
  UpdateApplicationDTO,
  ApplicationFieldMask,
  RequirePay,
  FirstArg,
  SecondArg,
} from "../types/domain";
import { PipelineEvent } from "../types/events";
import { ApplicationBase } from "../repositories/application.repository";
import { CompanyBase } from "../repositories/company.repository";

type CreateAppInput = FirstArg<ApplicationBase["create"]>;
type CreateCompanyInput = FirstArg<CompanyBase["create"]>;
type AddEventInput = SecondArg<ApplicationBase["addEventBy"]>;

const VALID_STATUSES: ApplicationStatus[] = [
  "applied",
  "screening",
  "interview",
  "offer",
  "rejected",
];

export function hasRequiredPay<T extends object>(
  item: T | unknown,
): item is T & RequirePay<T> {
  return (
    typeof item === "object" &&
    item !== null &&
    "monthlyPayUsd" in item &&
    typeof item.monthlyPayUsd === "number" &&
    Number.isFinite(item.monthlyPayUsd)
  );
}

export function isCreateApplicationDTO(
  payload: unknown,
): payload is CreateAppInput {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }
  const record = payload as Record<string, unknown>;

  if (typeof record.companyId !== "number" || Number.isNaN(record.companyId)) {
    return false;
  }
  if (typeof record.roleTitle !== "string" || record.roleTitle.trim() === "") {
    return false;
  }
  if (
    typeof record.monthlyPayUsd !== "number" ||
    Number.isNaN(record.monthlyPayUsd) ||
    record.monthlyPayUsd < 0
  ) {
    return false;
  }
  if (
    typeof record.status !== "string" ||
    !VALID_STATUSES.includes(record.status as ApplicationStatus)
  ) {
    return false;
  }
  return true;
}

export function validateApplicationUpdate(
  payload: UpdateApplicationDTO,
  touchedMask: ApplicationFieldMask<UpdateApplicationDTO>,
):
  | {
      valid: true;
      data: RequirePay<UpdateApplicationDTO> | UpdateApplicationDTO;
    }
  | { valid: false; error: string } {
  if (!touchedMask.status && !touchedMask.monthlyPayUsd) {
    return {
      valid: false,
      error:
        "At least one valid field (status or monthlyPayUsd) must be provided.",
    };
  }
  if (touchedMask.status) {
    if (
      typeof payload.status !== "string" ||
      !VALID_STATUSES.includes(payload.status)
    ) {
      return {
        valid: false,
        error: "status was marked as updated but is missing or invalid.",
      };
    }
  }

  if (touchedMask.monthlyPayUsd) {
    if (!hasRequiredPay(payload) || payload.monthlyPayUsd < 0) {
      return {
        valid: false,
        error: "monthlyPayUsd was marked as updated but is missing or invalid.",
      };
    }

    return { valid: true, data: payload };
  }

  return { valid: true, data: payload };
}

export function isCreateCompanyDTO(
  payload: unknown,
): payload is CreateCompanyInput {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }
  const record = payload as Record<string, unknown>;

  if (typeof record.name !== "string" || record.name.trim() === "") {
    return false;
  }
  if (typeof record.website !== "string" || record.website.trim() === "") {
    return false;
  }
  if (typeof record.isGlobal !== "boolean") {
    return false;
  }

  // Default createdAt to now if client omits it in JSON
  if (record.createdAt === undefined) {
    record.createdAt = new Date();
  } else if (
    typeof record.createdAt === "string" &&
    !Number.isNaN(Date.parse(record.createdAt))
  ) {
    record.createdAt = new Date(record.createdAt);
  } else if (!(record.createdAt instanceof Date)) {
    return false;
  }

  return true;
}

export function isPipelineEvent(payload: unknown): payload is AddEventInput {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }
  const record = payload as Record<string, unknown>;

  switch (record.type) {
    case "APPLIED":
      return (
        typeof record.roleTitle === "string" &&
        record.roleTitle.trim() !== "" &&
        typeof record.date === "string" &&
        !Number.isNaN(Date.parse(record.date))
      );
    case "INTERVIEW_SCHEDULED":
      return (
        typeof record.round === "number" &&
        !Number.isNaN(record.round) &&
        typeof record.interviewer === "string" &&
        record.interviewer.trim() !== ""
      );
    case "OFFER_RECEIVED":
      return (
        typeof record.monthlyPayUsd === "number" &&
        !Number.isNaN(record.monthlyPayUsd) &&
        record.monthlyPayUsd >= 0
      );
    case "REJECTED":
      return record.reason === undefined || typeof record.reason === "string";
    default:
      return false;
  }
}

const VALID_SORT_FIELDS: SortableApplicationField[] = [
  "id",
  "monthlyPayUsd",
  "appliedAt",
];

export function isSortableApplicationField(
  field: unknown,
): field is SortableApplicationField {
  return (
    typeof field === "string" &&
    VALID_SORT_FIELDS.includes(field as SortableApplicationField)
  );
}

export function getApplicationField<K extends SortableApplicationField>(
  app: JobApplication,
  key: K,
): JobApplication[K] {
  return app[key];
}
