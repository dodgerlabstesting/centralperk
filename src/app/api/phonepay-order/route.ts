"use server";

import { NextResponse } from "next/server";

export async function POST() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    // 1. Get Access Token
    const tokenRes = await fetch(
      "https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id:
            process.env.PHONEPE_MERCHANT_ID || "SU2510141320189814659334",
          client_secret:
            process.env.PHONEPE_SALT_KEY ||
            "2d86a564-22e9-46f0-abe2-79979dea81e0",
          grant_type: "client_credentials",
          client_version: "1",
        }).toString(),
      }
    );
    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) throw new Error("Failed to get access token");
    const merchantOrderId =
      "ORDER_" + Date.now() + Math.floor(Math.random() * 1000);
    // 2. Prepare your payment payload
    const paymentBody = {
      merchantOrderId,
      amount: 100,
      expireAfter: 600,
      metaInfo: {
        udf1: "optional info",
        udf2: "another detail",
      },
      paymentFlow: {
        type: "PG_CHECKOUT",
        message: "Payment initiated through PhonePe Checkout",
        merchantUrls: {
          redirectUrl: `${baseUrl}/order-summary`,
          callbackUrl: `${baseUrl}/api/place-order`,
        },
        paymentModeConfig: {
          enabledPaymentModes: [
            { type: "UPI_INTENT" },
            { type: "UPI_COLLECT" },
            { type: "UPI_QR" },
            { type: "NET_BANKING" },
            {
              type: "CARD",
              cardTypes: ["DEBIT_CARD", "CREDIT_CARD"],
            },
          ],
        },
      },
    };

    // 3. Send the checkout request
    const res = await fetch(
      "https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `O-Bearer ${accessToken}`,
        },
        body: JSON.stringify(paymentBody),
      }
    );

    const data = await res.json();

    if (!res.ok) throw new Error(JSON.stringify(data));

    // 4. Return redirect URL (to show or redirect on frontend)
    return NextResponse.json({
      success: true,
      redirectUrl: data.redirectUrl,
      orderId: data.orderId,
    });
  } catch (error: unknown) {
    console.error("PhonePe Checkout Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : typeof error === "string"
        ? error
        : "An unexpected error occurred";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
