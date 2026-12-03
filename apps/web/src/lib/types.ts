export type ProspectStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'UNQUALIFIED' | 'CONVERTED';
export type CampaignStatus = 'DRAFT' | 'LAUNCHING' | 'ACTIVE' | 'FAILED';
export type OutreachStatus = 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED';
export type ServiceHealth = 'healthy' | 'degraded' | 'down' | 'unknown';

export interface Prospect {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  phone: string | null;
  source: string | null;
  status: ProspectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  templateId: string;
  prospectIds: string[];
  status: CampaignStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Template {
  id: string;
  name: string;
  subject: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Outreach {
  id: string;
  eventId: string;
  correlationId: string;
  campaignId: string;
  prospectId: string;
  recipient: string;
  subject: string;
  body: string;
  status: OutreachStatus;
  errorCode: string | null;
  retryable: boolean | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
