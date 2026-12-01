import type * as grpc from '@grpc/grpc-js';

export interface RenderTemplateRequest {
  templateId?: string;
  variables?: Record<string, string>;
}

export interface RenderTemplateResponse {
  templateId?: string;
  subject?: string;
  body?: string;
}

export interface TemplateServiceClient extends grpc.Client {
  renderTemplate(
    argument: RenderTemplateRequest,
    callback: grpc.requestCallback<RenderTemplateResponse>,
  ): grpc.ClientUnaryCall;
  renderTemplate(
    argument: RenderTemplateRequest,
    metadataOrOptions: grpc.Metadata | grpc.CallOptions | null,
    callback: grpc.requestCallback<RenderTemplateResponse>,
  ): grpc.ClientUnaryCall;
}
