import { Webhook } from 'npm:standardwebhooks@1.0.0';

type SmsHookPayload = {
  user?: { phone?: string };
  sms?: { otp?: string };
};

function failure(status: number, message: string) {
  return Response.json({ error: { http_code: status, message } }, { status });
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return failure(405, 'POST required');

  const secret = Deno.env.get('SEND_SMS_HOOK_SECRET')?.replace(/^v1,whsec_/, '');
  if (!secret) return failure(503, 'SMS hook is not configured');

  let payload: SmsHookPayload;
  try {
    const body = await request.text();
    payload = new Webhook(secret).verify(body, Object.fromEntries(request.headers)) as SmsHookPayload;
  } catch {
    return failure(401, 'Invalid webhook signature');
  }

  const recipient = payload?.user?.phone?.replace(/^\+/, '');
  const otp = payload?.sms?.otp;
  if (!recipient || !/^947\d{8}$/.test(recipient) || !otp || !/^\d{6}$/.test(otp)) {
    return failure(400, 'A Sri Lankan mobile number and valid OTP are required');
  }

  const token = Deno.env.get('TEXTLK_API_TOKEN')?.trim();
  const senderId = Deno.env.get('TEXTLK_SENDER_ID')?.trim();
  if (!token || !senderId || senderId.toLowerCase() === 'textlkdemo') {
    return failure(503, 'SMS provider is not configured');
  }

  try {
    const response = await fetch('https://app.text.lk/api/v3/sms/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        recipient,
        sender_id: senderId,
        type: 'plain',
        message: `Your Axzell Education login code is ${otp}.`,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(4000),
    });
    const result = await response.json();
    if (response.ok && (result?.status === true || result?.status === 'success')) {
      return Response.json({});
    }
    console.error('Text.lk rejected the SMS request', response.status);
  } catch {
    console.error('Text.lk SMS request failed');
  }
  return failure(502, 'SMS delivery failed');
});
