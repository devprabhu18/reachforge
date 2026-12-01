import { getChannel } from './connection';
import { QUEUES, type OutreachRequestedEvent } from '../../../../contracts/events';
import prisma from '../db';
import { sendEmail } from '../email/mailer';
import { publishOutreachSent, publishOutreachFailed } from './producer';
import { createLogger } from '@reachforge/logger';
import { config } from '../config';

const logger = createLogger(config.name, config.logLevel as any);

export async function startOutreachConsumer(): Promise<void> {
  const channel = await getChannel();
  await channel.prefetch(5);

  await channel.consume(QUEUES.OUTREACH_REQUESTS, async (msg) => {
    if (!msg) return;

    let event: OutreachRequestedEvent;
    try {
      event = JSON.parse(msg.content.toString());
    } catch {
      logger.error('Failed to parse outreach.requested — discarding', { content: msg.content.toString() });
      channel.nack(msg, false, false);
      return;
    }

    const { eventId, correlationId, campaignId, prospectId, recipient, subject, body } = event;
    logger.info('Received outreach.requested', { eventId, campaignId, prospectId, recipient });

    // Idempotency: skip if already processed
    const existing = await prisma.outreach.findUnique({ where: { eventId } }).catch(() => null);
    if (existing) {
      logger.info('Duplicate outreach.requested — skipping', { eventId, outreachId: existing.id });
      channel.ack(msg);
      return;
    }

    // Create PENDING record first
    const outreach = await prisma.outreach.create({
      data: { eventId, correlationId, campaignId, prospectId, recipient, subject, body, status: 'PENDING' },
    });

    try {
      await sendEmail({ to: recipient, subject, html: body });

      await prisma.outreach.update({
        where: { id: outreach.id },
        data: { status: 'SENT', processedAt: new Date() },
      });

      await publishOutreachSent({ correlationId, campaignId, prospectId, outreachId: outreach.id });

      logger.info('Outreach sent', { outreachId: outreach.id, campaignId, recipient });
      channel.ack(msg);
    } catch (err) {
      const errorCode = err instanceof Error ? err.constructor.name : 'UNKNOWN_ERROR';
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.error('Failed to send outreach', { outreachId: outreach.id, campaignId, recipient, err: errorMessage });

      await prisma.outreach.update({
        where: { id: outreach.id },
        data: { status: 'FAILED', errorCode, retryable: false, processedAt: new Date() },
      }).catch(() => {});

      await publishOutreachFailed({
        correlationId, campaignId, prospectId, outreachId: outreach.id,
        errorCode, retryable: false,
      });

      channel.nack(msg, false, false);
    }
  });

  logger.info('Outreach consumer started', { queue: QUEUES.OUTREACH_REQUESTS });
}
