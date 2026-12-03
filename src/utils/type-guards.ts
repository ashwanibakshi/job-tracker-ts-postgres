import {
  ApplicationStatus,
  CreateApplicationDTO,
  CreateCompanyDTO,
} from "../types/domain";
import { PipelineEvent } from "../types/events";

const VALID_STATUSES: ApplicationStatus[] = [
  "applied",
  "screening",
  "interview",
  "offer",
  "rejected",
];

export function isCreateApplicationDTO(
  payload: unknown,
): payload is CreateApplicationDTO {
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

export function isCreateCompanyDTO(
  payload: unknown,
): payload is CreateCompanyDTO {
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

export function isPipelineEvent(payload: unknown): payload is PipelineEvent {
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
