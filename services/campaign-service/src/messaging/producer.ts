import { randomUUID } from 'crypto';
import { EXCHANGE, ROUTING_KEYS, type OutreachRequestedEvent } from '../../../../contracts/events';
import { getChannel } from './connection';
import { createLogger } from '@reachforge/logger';
import { config } from '../config';

const logger = createLogger(config.name, config.logLevel as any);

export interface PublishOutreachParams {
  correlationId: string;
  campaignId: string;
  prospectId: string;
  recipient: string;
  subject: string;
  body: string;
}

export async function publishOutreachRequested(params: PublishOutreachParams): Promise<string> {
  const channel = await getChannel();
  const eventId = randomUUID();

  const event: OutreachRequestedEvent = {
    eventId,
    correlationId: params.correlationId,
    campaignId: params.campaignId,
    prospectId: params.prospectId,
    recipient: params.recipient,
    subject: params.subject,
    body: params.body,
    requestedAt: new Date().toISOString(),
  };

  channel.publish(
    EXCHANGE,
    ROUTING_KEYS.OUTREACH_REQUESTED,
    Buffer.from(JSON.stringify(event)),
    { persistent: true, messageId: eventId, correlationId: params.correlationId },
  );

  logger.info('Published outreach.requested', { eventId, campaignId: params.campaignId, prospectId: params.prospectId });
  return eventId;
}
