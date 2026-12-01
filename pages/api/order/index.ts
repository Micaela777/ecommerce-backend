import type { NextApiRequest, NextApiResponse } from "next";
import { authMiddleware } from "../../../middlewares/authMiddleware";
import { createOrder } from "../../../controllers/orderController";

async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
  userId: string
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const result = await createOrder(userId, { productId: req.query.productId });
  if (result === null) {
    return res.status(404).json({ error: "Producto no encontrado" });
  }
  if (result === "out_of_stock") {
    return res.status(409).json({ error: "Producto sin stock" });
  }

  res.status(201).json(result);
}

export default authMiddleware(handler);