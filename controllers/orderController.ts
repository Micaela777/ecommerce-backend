import { createOrderSchema, orderIdSchema, paymentNotificationSchema } from "../schemas/orderSchema";
import { Product } from "../models/productModel";
import { Order } from "../models/orderModel";
import { User } from "../models/userModel";
import { createPaymentUrl, getPayment } from "../lib/mercadopago";
import { sendPaymentConfirmation, sendInternalNotice } from "../lib/resend";

export async function createOrder(userId: string, query: unknown) {
  const { productId } = await createOrderSchema.validate(query);

  const product = await Product.findById(productId);
  if (!product) return null;
  if (!product.inStock) return "out_of_stock" as const;

  if (typeof product.price !== "number") {
    throw new Error("El producto no tiene precio");
  }

  const order = await Order.createPending(userId, {
    id: product.id,
    name: product.name,
    price: product.price,
  });

  const url = await createPaymentUrl({
    orderId: order.id,
    title: product.name,
    price: product.price,
  });

  return { url, orderId: order.id };
}

function toPublicOrder(order: Order) {
  const { productId, productName, amount, status, createdAt } = order.data;
  return { id: order.id, productId, productName, amount, status, createdAt };
}

export async function getMyOrders(userId: string) {
  const orders = await Order.findByUserId(userId);
  return orders.map(toPublicOrder);
}

export async function getOrder(userId: string, query: unknown) {
  const { orderId } = await orderIdSchema.validate(query);

  const order = await Order.findById(orderId);
  if (!order || order.data.userId !== userId) return null;

  return toPublicOrder(order);
}

export async function processPaymentNotification(input: unknown) {
  const { type, paymentId } = await paymentNotificationSchema.validate(input);
  if (type !== "payment") return;

  const payment = await getPayment(paymentId);
  console.log("IPN:", paymentId, payment.status, payment.orderId);
  if (payment.status !== "approved" || !payment.orderId) return;

  const order = await Order.findById(payment.orderId);
  if (!order || order.data.amount !== payment.amount) return;

  const changed = await order.markAsPaid(paymentId);
  if (!changed) return;

  const user = await User.findById(order.data.userId);
  const info = {
    orderId: order.id,
    productName: order.data.productName,
    amount: order.data.amount,
  };

  try {
    if (user) await sendPaymentConfirmation(user.data.email, info);
    await sendInternalNotice({ ...info, userEmail: user?.data.email ?? "desconocido" });
  } catch (error) {
    console.error("No se pudo enviar un aviso del pago:", error);
  }
}