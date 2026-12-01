import { randomUUID } from 'crypto';
import { EXCHANGE, ROUTING_KEYS, type OutreachSentEvent, type OutreachFailedEvent } from '../../../../contracts/events';
import { getChannel } from './connection';
import { createLogger } from '@reachforge/logger';
import { config } from '../config';

const logger = createLogger(config.name, config.logLevel as any);

export async function publishOutreachSent(params: {
  correlationId: string;
  campaignId: string;
  prospectId: string;
  outreachId: string;
}): Promise<void> {
  const channel = await getChannel();
  const eventId = randomUUID();

  const event: OutreachSentEvent = {
    eventId,
    correlationId: params.correlationId,
    campaignId: params.campaignId,
    prospectId: params.prospectId,
    outreachId: params.outreachId,
    status: 'sent',
    processedAt: new Date().toISOString(),
  };

  channel.publish(
    EXCHANGE,
    ROUTING_KEYS.OUTREACH_SENT,
    Buffer.from(JSON.stringify(event)),
    { persistent: true, messageId: eventId, correlationId: params.correlationId },
  );

  logger.info('Published outreach.sent', { eventId, campaignId: params.campaignId, outreachId: params.outreachId });
}

export async function publishOutreachFailed(params: {
  correlationId: string;
  campaignId: string;
  prospectId: string;
  outreachId: string;
  errorCode: string;
  retryable: boolean;
}): Promise<void> {
  const channel = await getChannel();
  const eventId = randomUUID();

  const event: OutreachFailedEvent = {
    eventId,
    correlationId: params.correlationId,
    campaignId: params.campaignId,
    prospectId: params.prospectId,
    outreachId: params.outreachId,
    errorCode: params.errorCode,
    retryable: params.retryable,
    processedAt: new Date().toISOString(),
  };

  channel.publish(
    EXCHANGE,
    ROUTING_KEYS.OUTREACH_FAILED,
    Buffer.from(JSON.stringify(event)),
    { persistent: true, messageId: eventId, correlationId: params.correlationId },
  );

  logger.warn('Published outreach.failed', { eventId, campaignId: params.campaignId, errorCode: params.errorCode });
}
