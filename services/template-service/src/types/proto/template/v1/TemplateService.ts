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
  RenderTemplate(
    argument: RenderTemplateRequest,
    callback: grpc.requestCallback<RenderTemplateResponse>,
  ): grpc.ClientUnaryCall;
  RenderTemplate(
    argument: RenderTemplateRequest,
    metadataOrOptions: grpc.Metadata | grpc.CallOptions | null,
    callback: grpc.requestCallback<RenderTemplateResponse>,
  ): grpc.ClientUnaryCall;
  RenderTemplate(
    argument: RenderTemplateRequest,
    metadata: grpc.Metadata | null,
    options: grpc.CallOptions | null,
    callback: grpc.requestCallback<RenderTemplateResponse>,
  ): grpc.ClientUnaryCall;
}

export type RenderTemplateHandlers = grpc.UntypedServiceImplementation & {
  RenderTemplate: grpc.handleUnaryCall<RenderTemplateRequest, RenderTemplateResponse>;
};

export interface TemplateServiceDefinition extends grpc.ServiceDefinition {
  RenderTemplate: grpc.MethodDefinition<RenderTemplateRequest, RenderTemplateResponse>;
}
