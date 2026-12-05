import { CreateCompanyDTO, Companies } from "../types/domain";
import { Repository } from "./base.repository";
import { pool } from "../config/db";

const COMPANY_COLUMNS = `
  id,
  name,
  website,
  is_global AS "isGlobal",
  created_at AS "createdAt"
`;

export class CompanyBase implements Repository<Companies, CreateCompanyDTO> {
  async findById(id: number): Promise<Companies | null> {
    const result = await pool.query<Companies>(
      `SELECT ${COMPANY_COLUMNS}
       FROM companies
       WHERE id = $1`,
      [id],
    );
    return result.rows[0] ?? null;
  }

  async create(data: CreateCompanyDTO): Promise<Companies> {
    const result = await pool.query<Companies>(
      `INSERT INTO companies (name, website, is_global, created_at)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COMPANY_COLUMNS}`,
      [data.name, data.website, data.isGlobal, data.createdAt],
    );

    const created = result.rows[0];
    if (!created) {
      throw new Error("Failed to create company: no row returned");
    }
    return created;
  }
}
