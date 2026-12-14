import { MercadoPagoConfig, Payment, Preference } from "mercadopago";

function getClient() {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("Falta la variable MP_ACCESS_TOKEN");
  return new MercadoPagoConfig({ accessToken: token });
}

function getNotificationUrl() {
  const base = process.env.PUBLIC_URL;
  return base ? `${base}/api/ipn/mercadopago` : undefined;
}

function getBackUrls() {
  const base = process.env.FRONT_URL;
  if (!base) return undefined;

  const thanks = `${base}/thanks`;
  return {
    back_urls: { success: thanks, pending: thanks, failure: thanks },
    auto_return: base.startsWith("https://") ? ("approved" as const) : undefined,
  };
}

export async function createPaymentUrl(order: {
  orderId: string;
  title: string;
  price: number;
}) {
  const preference = await new Preference(getClient()).create({
    body: {
      items: [
        {
          id: order.orderId,
          title: order.title,
          quantity: 1,
          unit_price: order.price,
          currency_id: "ARS",
        },
      ],
      external_reference: order.orderId,
      notification_url: getNotificationUrl(),
      ...getBackUrls(),
    },
  });

  if (!preference.init_point) {
    throw new Error("MercadoPago no devolvió la URL de pago");
  }
  return preference.init_point;
}

export async function getPayment(paymentId: string) {
  const payment = await new Payment(getClient()).get({ id: paymentId });
  return {
    status: payment.status,
    orderId: payment.external_reference,
    amount: payment.transaction_amount,
  };
}