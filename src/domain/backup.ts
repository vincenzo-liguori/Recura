import { isCategoryId } from './categories';
import { isValidDateString } from './dates';
import type { Expense } from './types';

export const BACKUP_VERSION = 1 as const;

export interface BackupPayload {
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly expenses: Expense[];
}

export type BackupValidationResult =
  | { readonly ok: true; readonly payload: BackupPayload }
  | { readonly ok: false; readonly error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidIsoTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !Number.isNaN(Date.parse(value));
}

export function serializeBackup(
  expenses: readonly Expense[],
  exportedAt = new Date().toISOString(),
): string {
  const payload: BackupPayload = {
    version: BACKUP_VERSION,
    exportedAt,
    expenses: [...expenses],
  };
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(rawJson: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Il file selezionato non contiene JSON valido.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Struttura del backup non valida.' };
  }

  if (parsed.version !== BACKUP_VERSION) {
    return {
      ok: false,
      error: `Versione del backup non supportata (attesa versione ${BACKUP_VERSION}).`,
    };
  }

  if (!isValidIsoTimestamp(parsed.exportedAt)) {
    return { ok: false, error: 'Campo "exportedAt" mancante o non valido.' };
  }

  if (!Array.isArray(parsed.expenses)) {
    return { ok: false, error: 'Campo "expenses" mancante o non valido.' };
  }

  const seenIds = new Set<string>();
  const expenses: Expense[] = [];

  for (let index = 0; index < parsed.expenses.length; index += 1) {
    const item: unknown = parsed.expenses[index];
    const position = index + 1;

    if (!isRecord(item)) {
      return { ok: false, error: `Spesa #${position}: formato non valido.` };
    }

    if (typeof item.id !== 'string' || item.id.trim().length === 0) {
      return { ok: false, error: `Spesa #${position}: ID mancante o non valido.` };
    }
    if (seenIds.has(item.id)) {
      return { ok: false, error: `Spesa #${position}: ID duplicato (${item.id}).` };
    }
    seenIds.add(item.id);

    if (typeof item.date !== 'string' || !isValidDateString(item.date)) {
      return { ok: false, error: `Spesa #${position}: data non valida.` };
    }

    if (
      typeof item.amountCents !== 'number' ||
      !Number.isInteger(item.amountCents) ||
      item.amountCents <= 0
    ) {
      return { ok: false, error: `Spesa #${position}: importo non valido.` };
    }

    if (typeof item.categoryId !== 'string' || !isCategoryId(item.categoryId)) {
      return { ok: false, error: `Spesa #${position}: categoria non valida.` };
    }

    let description: string | undefined;
    if (item.description !== undefined) {
      if (typeof item.description !== 'string') {
        return { ok: false, error: `Spesa #${position}: descrizione non valida.` };
      }
      const trimmed = item.description.trim();
      description = trimmed.length > 0 ? trimmed : undefined;
    }

    if (!isValidIsoTimestamp(item.createdAt)) {
      return { ok: false, error: `Spesa #${position}: campo "createdAt" non valido.` };
    }

    if (!isValidIsoTimestamp(item.updatedAt)) {
      return { ok: false, error: `Spesa #${position}: campo "updatedAt" non valido.` };
    }

    expenses.push({
      id: item.id,
      date: item.date,
      amountCents: item.amountCents,
      categoryId: item.categoryId,
      ...(description !== undefined ? { description } : {}),
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  }

  return {
    ok: true,
    payload: {
      version: BACKUP_VERSION,
      exportedAt: parsed.exportedAt,
      expenses,
    },
  };
}
