export type OtpPurpose = "login" | "alert" | "validation";

export interface OtpSender {
  send(phone: string, code: string, purpose: OtpPurpose): Promise<void>;
}

class ConsoleOtpSender implements OtpSender {
  async send(phone: string, code: string, purpose: OtpPurpose) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("OTP_PROVIDER=console est interdit en production.");
    }
    console.log(`[OTP ${purpose}] ${phone} : ${code}`);
  }
}

class TwilioSmsSender implements OtpSender {
  async send(phone: string, code: string) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.OTP_SMS_FROM;
    if (!sid || !token || !from) throw new Error("Configuration Twilio incomplète.");
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: "+" + phone.replace(/\D/g, ""), From: from, Body: `PharMap : ton code est ${code}. Valable 5 minutes.` }),
    });
    if (!res.ok) throw new Error("Échec de l'envoi du SMS.");
  }
}

class AfricasTalkingSmsSender implements OtpSender {
  async send(phone: string, code: string) {
    const key = process.env.AFRICAS_TALKING_API_KEY;
    const username = process.env.AFRICAS_TALKING_USERNAME;
    const from = process.env.OTP_SMS_FROM;
    if (!key || !username) throw new Error("Configuration Africa's Talking incomplète.");
    const body = new URLSearchParams({ username, to: "+" + phone.replace(/\D/g, ""), message: `PharMap : ton code est ${code}. Valable 5 minutes.` });
    if (from) body.set("from", from);
    const res = await fetch("https://api.africastalking.com/version1/messaging", {
      method: "POST",
      headers: { apiKey: key, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body,
    });
    if (!res.ok) throw new Error("Échec de l'envoi du SMS.");
  }
}

class WhatsAppCloudSender implements OtpSender {
  async send(phone: string, code: string) {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_ID;
    if (!token || !phoneId) throw new Error("Configuration WhatsApp incomplète.");
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone.replace(/\D/g, ""),
        type: "text",
        text: { body: `PharMap : ton code est ${code}. Valable 5 minutes.` },
      }),
    });
    if (!res.ok) throw new Error("Échec de l'envoi WhatsApp.");
  }
}

export function getOtpSender(): OtpSender {
  const provider = process.env.OTP_PROVIDER ?? "console";
  switch (provider) {
    case "twilio":
      return new TwilioSmsSender();
    case "africas_talking":
      return new AfricasTalkingSmsSender();
    case "whatsapp":
      return new WhatsAppCloudSender();
    case "console":
      if (process.env.NODE_ENV === "production") {
        throw new Error("OTP_PROVIDER=console est interdit en production.");
      }
      return new ConsoleOtpSender();
    default:
      throw new Error(`OTP_PROVIDER inconnu : ${provider}`);
  }
}
