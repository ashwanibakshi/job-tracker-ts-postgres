import { pool } from "./config/db";
import http, { IncomingMessage } from "http";
import { ApplicationBase } from "./repositories/application.repository";
import { CompanyBase } from "./repositories/company.repository";
import {
  isCreateApplicationDTO,
  isCreateCompanyDTO,
  isPipelineEvent,
} from "./utils/type-guards";

const appRepo = new ApplicationBase();
const companyRepo = new CompanyBase();

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", (err) => reject(err));
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url ?? "";
  console.log(`Incoming: ${req.method} ${url}`);
  res.setHeader("Content-Type", "application/json");

  try {
    // GET /companies/:id
    const companyMatch = url.match(/^\/companies\/(\d+)$/);
    if (req.method === "GET" && companyMatch) {
      const id = Number(companyMatch[1]);
      const company = await companyRepo.findById(id);
      if (!company) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Company not found" }));
      }
      res.writeHead(200);
      return res.end(JSON.stringify({ data: company }));
    }

    // POST /companies
    if (req.method === "POST" && url === "/companies") {
      const parsedData = await readJsonBody(req);
      if (!isCreateCompanyDTO(parsedData)) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({ error: "Invalid company payload structure" }),
        );
      }
      const created = await companyRepo.create(parsedData);
      res.writeHead(201);
      return res.end(JSON.stringify({ data: created }));
    }

    // GET /applications/:id
    const appMatch = url.match(/^\/applications\/(\d+)$/);
    if (req.method === "GET" && appMatch) {
      const id = Number(appMatch[1]);
      const application = await appRepo.findById(id);
      if (!application) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Application not found" }));
      }
      res.writeHead(200);
      return res.end(JSON.stringify({ data: application }));
    }

    // DELETE /applications/:id
    if (req.method === "DELETE" && appMatch) {
      const id = Number(appMatch[1]);
      const deleted = await appRepo.deleteById(id);
      if (!deleted) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Application not found" }));
      }
      res.writeHead(200);
      return res.end(
        JSON.stringify({ message: "Application deleted", data: deleted }),
      );
    }

    // PATCH /applications/:id/events
    const eventMatch = url.match(/^\/applications\/(\d+)\/events$/);
    if (req.method === "PATCH" && eventMatch) {
      const id = Number(eventMatch[1]);
      const parsedData = await readJsonBody(req);
      if (!isPipelineEvent(parsedData)) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: "Invalid event payload" }));
      }
      const updated = await appRepo.addEventBy(id, parsedData);
      if (!updated) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Application not found" }));
      }
      res.writeHead(200);
      return res.end(JSON.stringify({ data: updated }));
    }

    // GET /activepipeline
    if (req.method === "GET" && url === "/activepipeline") {
      const activePipeline = await appRepo.getActivePipeline();
      res.writeHead(200);
      return res.end(JSON.stringify({ data: activePipeline }));
    }

    // GET /companyapplicationcounts
    if (req.method === "GET" && url === "/companyapplicationcounts") {
      const companyApplicationCounts =
        await appRepo.getCompanyApplicationCounts();
      res.writeHead(200);
      return res.end(JSON.stringify({ data: companyApplicationCounts }));
    }

    // GET /aboveaveragepayapplications
    if (req.method === "GET" && url === "/aboveaveragepayapplications") {
      const averagePayApp = await appRepo.getAboveAveragePayApplications();
      res.writeHead(200);
      return res.end(JSON.stringify({ data: averagePayApp }));
    }

    // POST /newapplication
    if (req.method === "POST" && url === "/newapplication") {
      const parsedData = await readJsonBody(req);
      if (!isCreateApplicationDTO(parsedData)) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({ error: "Invalid application payload structure" }),
        );
      }

      const result = await appRepo.create(parsedData);
      res.writeHead(201);
      return res.end(JSON.stringify({ data: result }));
    }

    // Fallback 404
    res.writeHead(404);
    return res.end(JSON.stringify({ status: 404, error: "Route not found" }));
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_JSON") {
      res.writeHead(400);
      return res.end(JSON.stringify({ error: "Malformed JSON body" }));
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "23503"
    ) {
      res.writeHead(400);
      return res.end(
        JSON.stringify({ error: "Referenced companyId does not exist" }),
      );
    }

    console.error("Server error:", error);
    res.writeHead(500);
    return res.end(JSON.stringify({ error: "Internal Server Error" }));
  }
});

server.listen(3001, () => {
  console.log("Server is running on port 3001");
});

const shutdown = async () => {
  console.log("Shutting down server...");
  server.close(async () => {
    console.log("HTTP server closed.");
    await pool.end();
    console.log("Database pool closed.");
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
