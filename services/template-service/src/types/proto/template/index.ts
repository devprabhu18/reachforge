import type * as grpc from '@grpc/grpc-js';
import type { MessageTypeDefinition } from '@grpc/proto-loader';
import type { TemplateServiceClient, TemplateServiceDefinition } from './v1/TemplateService';

type SubtypeConstructor<Constructor extends new (...args: any) => any, Subtype> = {
  new(...args: ConstructorParameters<Constructor>): Subtype;
};

export interface ProtoGrpcType {
  template: {
    v1: {
      TemplateService: SubtypeConstructor<typeof grpc.Client, TemplateServiceClient> & { service: TemplateServiceDefinition };
      RenderTemplateRequest: MessageTypeDefinition;
      RenderTemplateResponse: MessageTypeDefinition;
    };
  };
}
