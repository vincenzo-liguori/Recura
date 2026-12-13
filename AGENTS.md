# Regole per gli agenti

Leggi `SPEC.md` prima di ogni task. Non aggiungere funzioni fuori specifica.

## Modo di lavorare
- Un task = una issue = un branch = una PR piccola.
- Prima di scrivere codice, proponi un piano breve e attendi approvazione.
- Non aggiungere dipendenze senza chiedere.
- Se la specifica è ambigua, chiedi.

## Codice
- TypeScript strict, niente `any`.
- Struttura: `src/domain` (logica pura, senza React), `src/data` (Dexie, repository), `src/features/{calendar,day,report,backup}`, `src/components`.
- La UI accede ai dati solo tramite il repository in `src/data` (servirà per aggiungere il backend).
- Importi sempre in centesimi interi. Date come stringhe `YYYY-MM-DD` in ora locale; mai `toISOString()` per ricavare il giorno.
- Testi dell'interfaccia in italiano, identificatori in inglese.

## Interfaccia
- Segui la sezione "Stile" di `SPEC.md` e riusa i componenti in `src/components`.
- Per ogni PR che tocca la UI, controlla il risultato a 360 px e 1280 px, in tema chiaro e scuro.

## Verifica
- Ogni funzione in `src/domain` ha test Vitest.
- Prima di dichiarare finito: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- Non disattivare test o regole per far passare la CI.

## Sicurezza (repo pubblico)
- Mai committare dati reali, file di backup, chiavi o `.env`.
- Nei test e negli esempi usa solo dati inventati.
- Nessuna chiamata di rete, analytics o script di terze parti a runtime.
