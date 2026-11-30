import type { NextApiRequest, NextApiResponse } from "next";
import { ValidationError } from "yup";
import { processPaymentNotification } from "../../../controllers/orderController";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  try {
    await processPaymentNotification({
      type: req.query.type ?? req.body?.type,
      paymentId: req.query["data.id"] ?? req.body?.data?.id,
    });
    res.status(200).json({ received: true });
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({ error: error.message });
    }
    console.error(error);
    res.status(500).json({ error: "Error interno" });
  }
}