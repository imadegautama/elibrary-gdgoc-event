import type { Bindings } from '../types';
import * as fineService from '../services/fine.service';

/**
 * Cron handler that checks for overdue borrowings and generates fines.
 *
 * 1. Updates all borrowings where status='borrowed' AND due_date < now to status='overdue'
 * 2. Calls fine.service.generateOverdueFines to create fine records
 * 3. Logs results
 */
export async function handleOverdueCheck(env: Bindings): Promise<void> {
  const db = env.DB;
  const finePerDay = parseFloat(env.FINE_PER_DAY) || 1000;

  console.log('[Cron] Starting overdue check...');

  try {
    // Step 1: Update borrowings that are past due date to 'overdue' status
    const now = new Date().toISOString();
    const updateResult = await db
      .prepare(
        `UPDATE borrowings SET status = 'overdue'
         WHERE status = 'borrowed' AND due_date < ?`
      )
      .bind(now)
      .run();

    const updatedCount = updateResult.meta?.changes ?? 0;
    console.log(`[Cron] Updated ${updatedCount} borrowing(s) to 'overdue' status`);

    // Step 2: Generate fines for overdue borrowings that don't have fines yet
    const finesCreated = await fineService.generateOverdueFines(db, finePerDay);
    console.log(`[Cron] Generated ${finesCreated} new fine(s)`);

    console.log('[Cron] Overdue check completed successfully');
  } catch (error) {
    console.error('[Cron] Overdue check failed:', error);
    throw error;
  }
}
