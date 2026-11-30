import { object, string } from "yup";

export const createOrderSchema = object({
  productId: string()
    .matches(/^rec[A-Za-z0-9]+$/, "Id de producto inválido")
    .required(),
});

export const orderIdSchema = object({
  orderId: string()
    .matches(/^[A-Za-z0-9]+$/, "Id de orden inválido")
    .required(),
});

export const paymentNotificationSchema = object({
  type: string().required(),
  paymentId: string()
    .matches(/^\d+$/, "Id de pago inválido")
    .required(),
});