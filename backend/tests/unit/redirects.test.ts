import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { redirectRoutes, SPENDE_URL } from "../../server/redirects.ts";

function app() {
  const a = express();
  a.use(redirectRoutes());
  a.get("/{*splat}", (_req, res) => {
    res.status(200).type("text/plain").send("spa");
  });
  return a;
}

describe("redirectRoutes", () => {
  it("redirects /spende to the PayPal payment page", async () => {
    const res = await request(app()).get("/spende").redirects(0);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(SPENDE_URL);
  });

  it("redirects /spende/ and mixed case to the same target", async () => {
    const trailing = await request(app()).get("/spende/").redirects(0);
    expect(trailing.status).toBe(302);
    expect(trailing.headers.location).toBe(SPENDE_URL);

    const mixed = await request(app()).get("/Spende").redirects(0);
    expect(mixed.status).toBe(302);
    expect(mixed.headers.location).toBe(SPENDE_URL);
  });

  it("leaves other paths to the SPA fallback", async () => {
    const res = await request(app()).get("/spenden");
    expect(res.status).toBe(200);
    expect(res.text).toBe("spa");
  });
});
