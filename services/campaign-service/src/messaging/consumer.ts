import { getChannel } from './connection';
import { QUEUES, type OutreachSentEvent, type OutreachFailedEvent } from '../../../../contracts/events';
import prisma from '../db';
import { createLogger } from '@reachforge/logger';
import { config } from '../config';

const logger = createLogger(config.name, config.logLevel as any);

export async function startResultConsumer(): Promise<void> {
  const channel = await getChannel();
  await channel.prefetch(10);

  await channel.consume(QUEUES.CAMPAIGN_RESULTS, async (msg) => {
    if (!msg) return;

    let event: OutreachSentEvent | OutreachFailedEvent;
    try {
      event = JSON.parse(msg.content.toString());
    } catch {
      logger.error('Failed to parse result event — discarding', { content: msg.content.toString() });
      channel.nack(msg, false, false);
      return;
    }

    const { campaignId } = event;
    const isSent = event.eventId && 'status' in event && (event as OutreachSentEvent).status === 'sent';

    try {
      if (isSent) {
        const sent = event as OutreachSentEvent;
        logger.info('Received outreach.sent', { eventId: sent.eventId, campaignId, outreachId: sent.outreachId });
        await prisma.campaign.update({
          where: { id: campaignId },
          data: { deliveryCount: { increment: 1 } },
        });
      } else {
        const failed = event as OutreachFailedEvent;
        logger.warn('Received outreach.failed', { eventId: failed.eventId, campaignId, errorCode: failed.errorCode });
        await prisma.campaign.update({
          where: { id: campaignId },
          data: { failedCount: { increment: 1 } },
        });
      }
      channel.ack(msg);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error('Error processing result event', { campaignId, err: message });
      channel.nack(msg, false, true);
    }
  });

  logger.info('Campaign result consumer started', { queue: QUEUES.CAMPAIGN_RESULTS });
}
