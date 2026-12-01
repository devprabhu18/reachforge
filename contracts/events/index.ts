export interface OutreachRequestedEvent {
  eventId: string;
  correlationId: string;
  campaignId: string;
  prospectId: string;
  recipient: string;
  subject: string;
  body: string;
  requestedAt: string;
}

export interface OutreachSentEvent {
  eventId: string;
  correlationId: string;
  campaignId: string;
  prospectId: string;
  outreachId: string;
  status: 'sent';
  processedAt: string;
}

export interface OutreachFailedEvent {
  eventId: string;
  correlationId: string;
  campaignId: string;
  prospectId: string;
  outreachId: string;
  errorCode: string;
  retryable: boolean;
  processedAt: string;
}

export const EXCHANGE = 'reachforge.events';
export const ROUTING_KEYS = {
  OUTREACH_REQUESTED: 'outreach.requested',
  OUTREACH_SENT: 'outreach.sent',
  OUTREACH_FAILED: 'outreach.failed',
} as const;

export const QUEUES = {
  OUTREACH_REQUESTS: 'outreach.requests',
  CAMPAIGN_RESULTS: 'campaign.results',
} as const;
