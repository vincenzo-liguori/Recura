import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Button, ConfirmDialog } from '../../components';
import { expenseRepository } from '../../data';
import {
  getTodayLocal,
  parseAndValidateBackup,
  serializeBackup,
  type BackupPayload,
} from '../../domain';

export interface BackupViewProps {
  readonly onBack: () => void;
}

export function BackupView({ onBack }: BackupViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentCount, setCurrentCount] = useState<number | null>(null);
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    expenseRepository
      .getAll()
      .then((expenses) => {
        if (!cancelled) {
          setCurrentCount(expenses.length);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage('Impossibile leggere i dati salvati sul dispositivo.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleExport(): Promise<void> {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsExporting(true);
    try {
      const expenses = await expenseRepository.getAll();
      const json = serializeBackup(expenses);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `recura-backup-${getTodayLocal()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setCurrentCount(expenses.length);
      setSuccessMessage('Backup esportato correttamente.');
    } catch {
      setErrorMessage('Impossibile esportare il backup.');
    } finally {
      setIsExporting(false);
    }
  }

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const rawText = await file.text();
      const result = parseAndValidateBackup(rawText);
      if (!result.ok) {
        setErrorMessage(`Importazione annullata: ${result.error}`);
        return;
      }
      setPendingImport(result.payload);
    } catch {
      setErrorMessage('Impossibile leggere il file selezionato.');
    }
  }

  async function handleConfirmImport(): Promise<void> {
    if (!pendingImport) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsImporting(true);
    try {
      await expenseRepository.replaceAll(pendingImport.expenses);
      const importedCount = pendingImport.expenses.length;
      setCurrentCount(importedCount);
      setPendingImport(null);
      setSuccessMessage(
        importedCount === 1
          ? 'Backup importato: 1 spesa ripristinata.'
          : `Backup importato: ${importedCount} spese ripristinate.`,
      );
    } catch {
      setErrorMessage('Impossibile importare il backup. I dati precedenti sono stati mantenuti.');
    } finally {
      setIsImporting(false);
    }
  }

  const countLabel =
    currentCount === null
      ? 'Caricamento…'
      : currentCount === 1
        ? '1 spesa salvata su questo dispositivo.'
        : `${currentCount} spese salvate su questo dispositivo.`;

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={onBack} className="-ml-3">
          ← Calendario
        </Button>
      </header>

      <h1 className="text-2xl font-semibold tracking-tight text-text">Backup</h1>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-border bg-surface p-4 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-border bg-surface p-4 text-sm text-text"
        >
          {successMessage}
        </div>
      ) : null}

      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-text">Esporta dati</h2>
        <p className="mt-1 text-sm text-text-muted">{countLabel}</p>
        <p className="mt-2 text-sm text-text-muted">
          Scarica una copia di tutte le spese in formato JSON per conservarla o trasferirla su un
          altro dispositivo.
        </p>
        <div className="mt-4">
          <Button
            variant="primary"
            onClick={() => {
              void handleExport();
            }}
            disabled={isExporting || currentCount === null}
          >
            {isExporting ? 'Esportazione…' : 'Esporta JSON'}
          </Button>
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-text">Importa dati</h2>
        <p className="mt-2 text-sm text-text-muted">
          Seleziona un file di backup JSON. Il file viene validato prima di procedere: se non è
          valido, nessun dato viene modificato.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            void handleFileSelected(event);
          }}
          className="sr-only"
          aria-label="Seleziona file di backup JSON"
        />
        <div className="mt-4">
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
          >
            Seleziona file JSON
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Sostituire tutti i dati?"
        message={
          pendingImport
            ? `Verranno importate ${pendingImport.expenses.length} spese dal backup, sostituendo le ${currentCount ?? 0} spese attualmente salvate. L'operazione non può essere annullata.`
            : ''
        }
        confirmLabel={isImporting ? 'Importazione…' : 'Sostituisci dati'}
        destructive
        isPending={isImporting}
        onConfirm={() => {
          void handleConfirmImport();
        }}
        onCancel={() => setPendingImport(null)}
      />
    </section>
  );
}
