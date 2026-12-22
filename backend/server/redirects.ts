import { Router } from "express";

export const SPENDE_URL =
  "https://www.paypal.com/ncp/payment/YN53MVT9G9JK8";

export function redirectRoutes(): Router {
  const router = Router();
  router.get("/spende", (_req, res) => {
    res.redirect(302, SPENDE_URL);
  });
  return router;
}
