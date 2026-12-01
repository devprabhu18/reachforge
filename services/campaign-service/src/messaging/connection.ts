import amqplib, { type ChannelModel, type Channel } from 'amqplib';
import { EXCHANGE, QUEUES, ROUTING_KEYS } from '../../../../contracts/events';
import { config } from '../config';
import { createLogger } from '@reachforge/logger';

const logger = createLogger(config.name, config.logLevel as any);

let model: ChannelModel | null = null;
let channel: Channel | null = null;

export async function connect(): Promise<Channel> {
  if (channel) return channel;

  model = await amqplib.connect(config.rabbitmqUrl);
  channel = await model.createChannel();

  await channel.assertExchange(EXCHANGE, 'topic', { durable: true });

  await channel.assertQueue(QUEUES.OUTREACH_REQUESTS, {
    durable: true,
    arguments: { 'x-dead-letter-exchange': `${EXCHANGE}.dlx` },
  });
  await channel.bindQueue(QUEUES.OUTREACH_REQUESTS, EXCHANGE, ROUTING_KEYS.OUTREACH_REQUESTED);

  await channel.assertQueue(QUEUES.CAMPAIGN_RESULTS, { durable: true });
  await channel.bindQueue(QUEUES.CAMPAIGN_RESULTS, EXCHANGE, ROUTING_KEYS.OUTREACH_SENT);
  await channel.bindQueue(QUEUES.CAMPAIGN_RESULTS, EXCHANGE, ROUTING_KEYS.OUTREACH_FAILED);

  model.on('error', (err: Error) => logger.error('RabbitMQ connection error', { err: err.message }));
  model.on('close', () => logger.warn('RabbitMQ connection closed'));

  logger.info('RabbitMQ connected', { url: config.rabbitmqUrl.replace(/:\/\/.*@/, '://***@') });
  return channel;
}

export async function getChannel(): Promise<Channel> {
  if (channel) return channel;
  return connect();
}

export async function closeConnection(): Promise<void> {
  await channel?.close();
  await model?.close();
  channel = null;
  model = null;
}
