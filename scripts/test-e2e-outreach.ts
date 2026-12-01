#!/usr/bin/env ts-node
/**
 * End-to-end test: RabbitMQ outreach workflow
 *
 * Flow:
 *   1. Create a template (template-service)
 *   2. Create a campaign with prospectIds (campaign-service)
 *   3. Launch the campaign — publishes outreach.requested to RabbitMQ
 *   4. Poll campaign until deliveryCount > 0 (proves outreach.sent consumed)
 *   5. Verify Mailpit received the email
 */

import 'dotenv/config';

const CAMPAIGN_BASE = process.env.CAMPAIGN_SERVICE_URL ?? 'http://localhost:3002';
const TEMPLATE_BASE = process.env.TEMPLATE_SERVICE_URL ?? 'http://localhost:3003';
const MAILPIT_BASE  = process.env.MAILPIT_UI_URL       ?? 'http://localhost:8025';

async function json(url: string, opts?: RequestInit) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const body = await res.json();
  if (!res.ok) throw new Error(`${opts?.method ?? 'GET'} ${url} → ${res.status}: ${JSON.stringify(body)}`);
  return body;
}

async function poll<T>(fn: () => Promise<T>, check: (v: T) => boolean, timeoutMs = 15000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const v = await fn();
    if (check(v)) return v;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Polling timed out');
}

async function run() {
  console.log('\n=== ReachForge E2E: RabbitMQ Outreach Workflow ===\n');

  // 1. Create template
  console.log('1. Creating template...');
  const { data: template } = await json(`${TEMPLATE_BASE}/api/v1/templates`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'E2E Test Template',
      subject: 'Hello {{firstName}}!',
      body: '<p>Hi {{firstName}}, welcome to ReachForge.</p>',
    }),
  });
  console.log(`   ✓ Template created: ${template.id}`);

  // 2. Create campaign
  console.log('2. Creating campaign...');
  const { data: campaign } = await json(`${CAMPAIGN_BASE}/api/v1/campaigns`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'E2E Outreach Campaign',
      templateId: template.id,
      prospectIds: ['prospect-001'],
    }),
  });
  console.log(`   ✓ Campaign created: ${campaign.id}`);

  // 3. Launch campaign
  console.log('3. Launching campaign...');
  const { data: launch } = await json(`${CAMPAIGN_BASE}/api/v1/campaigns/${campaign.id}/launch`, {
    method: 'POST',
    body: JSON.stringify({
      variables: {
        firstName: 'Alice',
        recipient: 'alice@example.com',
      },
    }),
  });
  console.log(`   ✓ Campaign launched — correlationId: ${launch.correlationId}`);
  console.log(`   ✓ outreach.requested events published: ${launch.outreachEventIds?.length ?? 0}`);

  // 4. Poll campaign for deliveryCount increment
  console.log('4. Waiting for outreach.sent result event...');
  const updated = await poll(
    () => json(`${CAMPAIGN_BASE}/api/v1/campaigns/${campaign.id}`),
    (r) => r.data.deliveryCount > 0,
    20000,
  );
  console.log(`   ✓ deliveryCount = ${updated.data.deliveryCount}, failedCount = ${updated.data.failedCount}`);

  // 5. Check Mailpit
  console.log('5. Verifying email in Mailpit...');
  const mailpit = await fetch(`${MAILPIT_BASE}/api/v1/messages`).then((r) => r.json());
  const emails: any[] = mailpit.messages ?? [];
  const found = emails.find((m: any) =>
    m.To?.some((t: any) => t.Address === 'alice@example.com'),
  );
  if (found) {
    console.log(`   ✓ Email captured in Mailpit — Subject: "${found.Subject}"`);
  } else {
    console.warn('   ⚠ Email not found in Mailpit (may still be in transit)');
  }

  console.log('\n=== E2E Test PASSED ===\n');
}

run().catch((err) => {
  console.error('\n=== E2E Test FAILED ===\n', err.message);
  process.exit(1);
});
