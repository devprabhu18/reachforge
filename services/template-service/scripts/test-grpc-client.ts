/**
 * Standalone gRPC test client for Template Service.
 *
 * Usage (from services/template-service):
 *   TEMPLATE_ID=<id> pnpm grpc:test
 *
 * The script:
 *  1. Creates a template via REST (POST /api/v1/templates).
 *  2. Calls RenderTemplate via gRPC with sample variables.
 *  3. Prints the rendered subject and body to stdout.
 *
 * Prerequisites:
 *  - Template Service must be running (pnpm dev).
 *  - Set TEMPLATE_GRPC_PORT if not using the default 50051.
 */

import 'dotenv/config';
import path from 'path';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import http from 'http';

const GRPC_PORT = parseInt(process.env['TEMPLATE_GRPC_PORT'] ?? '50051', 10);
const HTTP_PORT = parseInt(process.env['TEMPLATE_SERVICE_PORT'] ?? '3003', 10);
const HOST = process.env['TEMPLATE_HOST'] ?? 'localhost';

const PROTO_PATH = path.resolve(
  __dirname,
  '../../../contracts/proto/template/v1/template.proto',
);

// ── helpers ──────────────────────────────────────────────────────────────────

function httpPost(port: number, path: string, body: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const options: http.RequestOptions = {
      hostname: HOST,
      port,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error(`Non-JSON response: ${data}`));
        }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// ── main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  // Step 1 — create a template via REST (or use a supplied TEMPLATE_ID)
  let templateId = process.env['TEMPLATE_ID'] ?? '';

  if (!templateId) {
    console.log('Creating a test template via REST…');
    const result = (await httpPost(HTTP_PORT, '/api/v1/templates', {
      name: 'Welcome Email',
      subject: 'Welcome to {{company}}, {{firstName}}!',
      body: 'Hi {{firstName}},\n\nThank you for joining {{company}}.\nWe will reach out at {{email}} soon.',
    })) as { success: boolean; data?: { id: string } };

    if (!result.success || !result.data?.id) {
      console.error('Failed to create template:', result);
      process.exit(1);
    }
    templateId = result.data.id;
    console.log(`Template created: ${templateId}`);
  }

  // Step 2 — call RenderTemplate via gRPC
  const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const proto = grpc.loadPackageDefinition(packageDefinition) as any;
  const TemplateService = proto.template.v1.TemplateService as typeof grpc.Client;

  const client = new TemplateService(
    `${HOST}:${GRPC_PORT}`,
    grpc.credentials.createInsecure(),
  ) as grpc.Client & {
    renderTemplate: (
      req: { templateId: string; variables: Record<string, string> },
      cb: (err: grpc.ServiceError | null, res?: { templateId: string; subject: string; body: string }) => void,
    ) => void;
  };

  console.log(`\nCalling RenderTemplate on ${HOST}:${GRPC_PORT}…`);
  client.renderTemplate(
    {
      templateId,
      variables: { firstName: 'Alice', company: 'Acme Corp', email: 'alice@acme.com' },
    },
    (err, response) => {
      if (err) {
        console.error('gRPC error:', err.message);
        process.exit(1);
      }
      console.log('\n✓ RenderTemplate succeeded');
      console.log('  templateId:', response?.templateId);
      console.log('  subject   :', response?.subject);
      console.log('  body      :\n' + response?.body?.split('\n').map((l) => '    ' + l).join('\n'));
      grpc.closeClient(client);
    },
  );
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
