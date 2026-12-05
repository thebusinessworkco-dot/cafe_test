import { beforeEach, describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getMenu } from "@/app/api/menu/route";
import { POST as verifyPinPost } from "@/app/api/tables/[tableId]/verify-pin/route";
import { getDevMemoryState, resetDevMemoryState } from "@/lib/dev-memory-store";
import { resetMemoryRateLimits } from "@/lib/rate-limit";

describe("Phase 7 — End-to-End API Route Handlers", () => {
  beforeEach(() => {
    resetDevMemoryState();
    resetMemoryRateLimits();
  });

  it("GET /api/health returns service ok", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; service: string };
    expect(body.ok).toBe(true);
    expect(body.service).toBe("hearth-and-pour");
  });

  it("GET /api/menu returns public catalog with zero PIN/secret exposure", async () => {
    const res = await getMenu();
    expect(res.status).toBe(200);
    const text = await res.text();
    const parsed = JSON.parse(text) as {
      categories: unknown[];
      items: unknown[];
    };
    expect(parsed.categories).toHaveLength(28);
    expect(parsed.items).toHaveLength(206);
    expect(text).not.toContain("pin_plain");
    expect(text).not.toContain("pin_hash");
  });

  it("POST /api/tables/[tableId]/verify-pin enforces 404, 401, and HTTP-only session cookie", async () => {
    const req404 = new Request("http://localhost:3000/api/tables/T9/verify-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "1401" }),
    });
    const res404 = await verifyPinPost(req404, {
      params: Promise.resolve({ tableId: "T9" }),
    });
    expect(res404.status).toBe(404);

    const realPin = getDevMemoryState().secrets.get("T1")!.pin_plain;
    const wrongPin = realPin === "9991" ? "9992" : "9991";

    const req401 = new Request("http://localhost:3000/api/tables/T1/verify-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: wrongPin }),
    });
    const res401 = await verifyPinPost(req401, {
      params: Promise.resolve({ tableId: "T1" }),
    });
    expect(res401.status).toBe(401);
    expect(res401.headers.get("set-cookie")).toBeNull();

    const req200 = new Request("http://localhost:3000/api/tables/T1/verify-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: realPin }),
    });
    const res200 = await verifyPinPost(req200, {
      params: Promise.resolve({ tableId: "T1" }),
    });
    expect(res200.status).toBe(200);
    const cookieHeader = res200.headers.get("set-cookie") ?? "";
    expect(cookieHeader).toContain("hp_tbl_sess_T1=");
    expect(cookieHeader.toLowerCase()).toContain("httponly");
  });
});
