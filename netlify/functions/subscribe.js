// Mailchimp subscribe proxy — keeps API key server-side
// Set MAILCHIMP_API_KEY in Netlify > Site settings > Environment variables

const AUDIENCE_ID = "b2eac45b07";

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }

  const apiKey = process.env.MAILCHIMP_API_KEY;
  if (!apiKey) {
    console.error("MAILCHIMP_API_KEY not set");
    return { statusCode: 500, body: JSON.stringify({ error: "Not configured" }) };
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid request" }) };
  }

  const { email, city, state, zip } = body;
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return { statusCode: 400, body: JSON.stringify({ error: "Valid email required" }) };
  }

  const server = apiKey.split("-").pop(); // e.g. "us10"
  const auth = Buffer.from(`anystring:${apiKey}`).toString("base64");

  const merge_fields = {};
  if (city) merge_fields.CITY = String(city).slice(0, 100);
  if (state) merge_fields.STATE = String(state).slice(0, 50);
  if (zip) merge_fields.ZIP = String(zip).slice(0, 10);

  const mcRes = await fetch(
    `https://${server}.api.mailchimp.com/3.0/lists/${AUDIENCE_ID}/members`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        email_address: email.trim().toLowerCase(),
        status: "subscribed",
        merge_fields,
      }),
    }
  );

  if (mcRes.ok) {
    return { statusCode: 200, body: JSON.stringify({ success: true }) };
  }

  const err = await mcRes.json().catch(() => ({}));

  // Already on the list — treat as success
  if (err.title === "Member Exists") {
    return { statusCode: 200, body: JSON.stringify({ success: true, already: true }) };
  }

  console.error("Mailchimp error:", err);
  return {
    statusCode: 400,
    body: JSON.stringify({ error: err.detail || "Subscription failed" }),
  };
};
