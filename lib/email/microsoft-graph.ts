import "server-only";

type GraphEmail = {
  to: string;
  subject: string;
  html: string;
};

const GRAPH_CONFIG_KEYS = [
  "MS365_TENANT_ID",
  "MS365_CLIENT_ID",
  "MS365_CLIENT_SECRET",
  "MS365_SENDER_EMAIL",
] as const;

export function isMicrosoftGraphConfigured() {
  return GRAPH_CONFIG_KEYS.every((key) => Boolean(process.env[key]?.trim()));
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] ?? char);
}

export { escapeHtml };

export async function sendMicrosoftGraphEmail({ to, subject, html }: GraphEmail) {
  const tenantId = process.env.MS365_TENANT_ID?.trim();
  const clientId = process.env.MS365_CLIENT_ID?.trim();
  const clientSecret = process.env.MS365_CLIENT_SECRET;
  const sender = process.env.MS365_SENDER_EMAIL?.trim();

  if (!tenantId || !clientId || !clientSecret || !sender) {
    throw new Error("MICROSOFT_GRAPH_NOT_CONFIGURED");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) {
    throw new Error("MICROSOFT_GRAPH_EMAIL_INVALID");
  }

  const tokenResponse = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    },
  );

  const tokenPayload = await tokenResponse.json().catch(() => ({})) as {
    access_token?: string;
    error?: string;
  };
  if (!tokenResponse.ok || !tokenPayload.access_token) {
    throw new Error("MICROSOFT_GRAPH_TOKEN_FAILED");
  }

  const sendResponse = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenPayload.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          subject,
          body: { contentType: "HTML", content: html },
          toRecipients: [{ emailAddress: { address: to } }],
        },
        saveToSentItems: true,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    },
  );

  if (sendResponse.status !== 202) {
    // Do not log response bodies; they may contain tenant or account details.
    throw new Error(`MICROSOFT_GRAPH_SEND_FAILED_${sendResponse.status}`);
  }
}
