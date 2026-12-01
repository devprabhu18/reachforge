import { createLogger } from '@reachforge/logger';
import { config } from '../config';

const logger = createLogger(config.name, config.logLevel as 'debug' | 'info' | 'warn' | 'error');

export interface Prospect {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  company: string;
}

export type ProspectValidationResult =
  | { ok: true; prospects: Prospect[] }
  | { ok: false; error: string; kind: 'NOT_FOUND' | 'SERVICE_ERROR' | 'TIMEOUT' };

// Fetches a single prospect from Prospect Service.
// Throws on network/timeout; returns null on 404; throws on other non-2xx.
async function fetchOne(id: string, requestId: string): Promise<Prospect | null> {
  const url = `${config.prospectServiceUrl}/api/v1/prospects/${id}`;
  const signal = AbortSignal.timeout(config.prospectServiceTimeoutMs);

  logger.debug('Fetching prospect', { prospectId: id, requestId, url });

  const response = await fetch(url, {
    signal,
    headers: { 'x-request-id': requestId },
  });

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error(`Prospect Service HTTP ${response.status} for prospect ${id}`);
  }

  const body = (await response.json()) as { success: boolean; data: Prospect };
  return body.data;
}

// Validates that all prospect IDs exist in Prospect Service.
// Makes parallel requests; fails fast on the first bad ID.
export async function validateProspects(
  ids: string[],
  requestId: string,
): Promise<ProspectValidationResult> {
  if (ids.length === 0) {
    return { ok: true, prospects: [] };
  }

  logger.info('Validating prospects', { count: ids.length, requestId });

  let results: (Prospect | null)[];

  try {
    results = await Promise.all(ids.map((id) => fetchOne(id, requestId)));
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      logger.error('Prospect Service timed out', { requestId, timeoutMs: config.prospectServiceTimeoutMs });
      return { ok: false, error: 'Prospect Service timed out', kind: 'TIMEOUT' };
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    logger.error('Prospect Service unreachable', { requestId, error: message });
    return { ok: false, error: `Prospect Service unavailable: ${message}`, kind: 'SERVICE_ERROR' };
  }

  for (let i = 0; i < ids.length; i++) {
    if (results[i] === null) {
      logger.warn('Prospect not found', { prospectId: ids[i], requestId });
      return { ok: false, error: `Prospect ${ids[i]} not found`, kind: 'NOT_FOUND' };
    }
  }

  const prospects = results as Prospect[];
  logger.info('All prospects validated', { count: prospects.length, requestId });
  return { ok: true, prospects };
}
