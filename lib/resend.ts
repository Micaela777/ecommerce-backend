import { Resend } from "resend";

type OrderInfo = { orderId: string; productName: string; amount: number };

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Falta la variable RESEND_API_KEY");
  return new Resend(key);
}

export async function sendAuthCode(email: string, code: string) {
  const { error } = await getResend().emails.send({
    from: process.env.EMAIL_FROM as string,
    to: email,
    subject: "Tu código de acceso",
    html: `<p>Tu código es <strong>${code}</strong>.</p><p>Vence en 15 minutos.</p>`,
  });

  if (error) throw new Error(`No se pudo enviar el email: ${error.message}`);
}

async function sendEmail(to: string, subject: string, html: string) {
  const { error } = await getResend().emails.send({
    from: process.env.EMAIL_FROM as string,
    to,
    subject,
    html,
  });
  if (error) throw new Error(`No se pudo enviar el email: ${error.message}`);
}

export async function sendPaymentConfirmation(email: string, order: OrderInfo) {
  await sendEmail(
    email,
    "Tu pago se realizó correctamente",
    `<p>¡Gracias por tu compra!</p>
     <p>Recibimos el pago de <strong>$${order.amount}</strong> por <strong>${order.productName}</strong>.</p>
     <p>Número de orden: ${order.orderId}</p>`
  );
}

export async function sendInternalNotice(order: OrderInfo & { userEmail: string }) {
  const to = process.env.INTERNAL_EMAIL;
  if (!to) throw new Error("Falta la variable INTERNAL_EMAIL");

  await sendEmail(
    to,
    "Nueva compra para procesar",
    `<p>Hay una compra pagada para procesar.</p>
     <ul>
       <li>Orden: ${order.orderId}</li>
       <li>Producto: ${order.productName}</li>
       <li>Monto: $${order.amount}</li>
       <li>Comprador: ${order.userEmail}</li>
     </ul>`
  );
}