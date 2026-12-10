import { pingDatabase } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export function getHealth(req, res) {
  res.json({ data: { status: 'ok', uptime: process.uptime() } });
}

export async function getReadiness(req, res) {
  if (!(await pingDatabase())) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Database is not reachable');
  }
  res.json({ data: { status: 'ready', database: 'connected' } });
}
