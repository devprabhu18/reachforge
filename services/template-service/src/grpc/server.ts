import path from 'path';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import type { ProtoGrpcType } from '../types/proto/template';
import type { RenderTemplateHandlers } from '../types/proto/template/v1/TemplateService';
import prisma from '../db';
import { createLogger } from '@reachforge/logger';
import { config } from '../config';

const logger = createLogger(config.name, config.logLevel as 'debug' | 'info' | 'warn' | 'error');

const PROTO_PATH = path.resolve(
  __dirname,
  '../../../../contracts/proto/template/v1/template.proto',
);

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const proto = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;

// Render {{variableName}} placeholders in a string.
function interpolate(template: string, variables: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    if (!(key in variables)) {
      throw new Error(`Missing variable: ${key}`);
    }
    return variables[key];
  });
}

const renderTemplate: RenderTemplateHandlers['RenderTemplate'] = async (call, callback) => {
  const { templateId, variables } = call.request;

  if (!templateId) {
    callback({
      code: grpc.status.INVALID_ARGUMENT,
      message: 'templateId is required',
    });
    return;
  }

  try {
    const template = await prisma.template.findUnique({ where: { id: templateId } });

    if (!template) {
      callback({
        code: grpc.status.NOT_FOUND,
        message: `Template ${templateId} not found`,
      });
      return;
    }

    const vars = variables as Record<string, string> ?? {};

    let renderedSubject: string;
    let renderedBody: string;

    try {
      renderedSubject = interpolate(template.subject, vars);
      renderedBody = interpolate(template.body, vars);
    } catch (varErr) {
      callback({
        code: grpc.status.INVALID_ARGUMENT,
        message: varErr instanceof Error ? varErr.message : 'Variable substitution failed',
      });
      return;
    }

    callback(null, {
      templateId: template.id,
      subject: renderedSubject,
      body: renderedBody,
    });
  } catch (err) {
    logger.error('RenderTemplate failed', { error: err instanceof Error ? err.message : err });
    callback({
      code: grpc.status.INTERNAL,
      message: 'Internal server error',
    });
  }
};

export function createGrpcServer(): grpc.Server {
  const server = new grpc.Server();

  server.addService(proto.template.v1.TemplateService.service, {
    renderTemplate,
  });

  return server;
}

export function startGrpcServer(port: number): Promise<grpc.Server> {
  return new Promise((resolve, reject) => {
    const server = createGrpcServer();
    const address = `0.0.0.0:${port}`;

    server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (err, boundPort) => {
      if (err) {
        reject(err);
        return;
      }
      logger.info('gRPC server started', { port: boundPort });
      resolve(server);
    });
  });
}
