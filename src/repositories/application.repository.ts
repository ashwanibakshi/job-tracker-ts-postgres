import { Repository } from "./base.repository";
import {
  CreateApplicationDTO,
  JobApplication,
  ActivePipelineItem,
  AboveAverageApplication,
  CompanyApplicationCount,
  ApplicationStatus,
  UpdateApplicationDTO,
} from "../types/domain";
import { PipelineEvent } from "../types/events";
import { pool } from "../config/db";

const APPLICATION_RETURNING = `
  id,
  company_id AS "companyId",
  role_title AS "roleTitle",
  monthly_pay_usd AS "monthlyPayUsd",
  status,
  applied_at AS "appliedAt"
`;

export class ApplicationBase implements Repository<
  JobApplication,
  CreateApplicationDTO
> {
  async create(data: CreateApplicationDTO): Promise<JobApplication> {
    const result = await pool.query<JobApplication>(
      `INSERT INTO applications (company_id, role_title, monthly_pay_usd, status)
       VALUES ($1, $2, $3, $4)
       RETURNING ${APPLICATION_RETURNING}`,
      [data.companyId, data.roleTitle, data.monthlyPayUsd, data.status],
    );

    const created = result.rows[0];
    if (!created) {
      throw new Error("Failed to create application: no row returned");
    }
    return created;
  }

  async findById(id: number): Promise<JobApplication | null> {
    const result = await pool.query<JobApplication>(
      `SELECT ${APPLICATION_RETURNING}
       FROM applications
       WHERE id = $1`,
      [id],
    );
    return result.rows[0] ?? null;
  }

  async addEventBy(
    id: number,
    event: PipelineEvent,
  ): Promise<JobApplication | null> {
    switch (event.type) {
      case "APPLIED": {
        const result = await pool.query<JobApplication>(
          `UPDATE applications 
           SET status = $1, role_title = $2, applied_at = $3 
           WHERE id = $4
           RETURNING ${APPLICATION_RETURNING}`,
          ["applied", event.roleTitle, new Date(event.date), id],
        );
        return result.rows[0] ?? null;
      }
      case "INTERVIEW_SCHEDULED": {
        console.log(
          `[App #${id}] Round ${event.round} scheduled with ${event.interviewer}`,
        );
        const result = await pool.query<JobApplication>(
          `UPDATE applications 
           SET status = $1
           WHERE id = $2
           RETURNING ${APPLICATION_RETURNING}`,
          ["interview", id],
        );
        return result.rows[0] ?? null;
      }
      case "OFFER_RECEIVED": {
        const result = await pool.query<JobApplication>(
          `UPDATE applications 
           SET status = $1, monthly_pay_usd = $2 
           WHERE id = $3
           RETURNING ${APPLICATION_RETURNING}`,
          ["offer", event.monthlyPayUsd, id],
        );
        return result.rows[0] ?? null;
      }
      case "REJECTED": {
        const result = await pool.query<JobApplication>(
          `UPDATE applications 
           SET status = $1
           WHERE id = $2
           RETURNING ${APPLICATION_RETURNING}`,
          ["rejected", id],
        );
        return result.rows[0] ?? null;
      }
      default: {
        const _exhaustiveCheck: never = event;
        throw new Error(
          `Unhandled event type: ${JSON.stringify(_exhaustiveCheck)}`,
        );
      }
    }
  }

  async getActivePipeline(
    statuses: ApplicationStatus[] = ["screening", "interview", "offer"],
  ): Promise<ActivePipelineItem[]> {
    const result = await pool.query<ActivePipelineItem>(
      `SELECT 
         c.name AS "companyName",
         a.role_title AS "roleTitle",
         a.monthly_pay_usd AS "monthlyPayUsd",
         a.status
       FROM applications a
       INNER JOIN companies c ON c.id = a.company_id
       WHERE a.status = ANY($1::text[])`,
      [statuses],
    );
    return result.rows;
  }

  async getCompanyApplicationCounts(): Promise<CompanyApplicationCount[]> {
    const result = await pool.query<CompanyApplicationCount>(
      `SELECT 
         c.id,
         c.name,
         COUNT(a.id)::int AS "applicationCount"
       FROM companies c
       LEFT JOIN applications a ON c.id = a.company_id
       GROUP BY c.id, c.name
       ORDER BY "applicationCount" DESC`,
    );
    return result.rows;
  }

  async getAboveAveragePayApplications(): Promise<AboveAverageApplication[]> {
    const result = await pool.query<AboveAverageApplication>(
      `SELECT 
         a.id,
         c.name AS "companyName",
         a.role_title AS "roleTitle",
         a.monthly_pay_usd AS "monthlyPayUsd",
         a.status
       FROM applications a
       INNER JOIN companies c ON a.company_id = c.id
       WHERE a.monthly_pay_usd > (SELECT AVG(monthly_pay_usd) FROM applications)`,
    );
    return result.rows;
  }
  async deleteById(id: number): Promise<JobApplication | null> {
    const result = await pool.query<JobApplication>(
      `DELETE FROM applications
       WHERE id = $1
       RETURNING ${APPLICATION_RETURNING}`,
      [id],
    );
    return result.rows[0] ?? null;
  }
  async findAll(): Promise<JobApplication[]> {
    const result = await pool.query<JobApplication>(
      `SELECT ${APPLICATION_RETURNING} FROM applications ORDER BY id ASC`,
    );
    return result.rows;
  }
  async updateApplication(
    id: number,
    data: UpdateApplicationDTO,
  ): Promise<JobApplication | null> {
    const result = await pool.query<JobApplication>(
      `UPDATE applications
     SET monthly_pay_usd = COALESCE($1, monthly_pay_usd),
         status = COALESCE($2, status)
     WHERE id = $3
     RETURNING ${APPLICATION_RETURNING}`,
      [data.monthlyPayUsd ?? null, data.status ?? null, id],
    );
    return result.rows[0] ?? null;
  }
}
