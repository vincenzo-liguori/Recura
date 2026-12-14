# Expense Tracker: specifica MVP

## Obiettivo
PWA personale, minimale, a calendario, per registrare spese. Funziona offline su PC e telefono. Nessun backend, nessun account. Ogni dispositivo ha i propri dati.

## Schermate
### 1. Calendario (home)
- Vista di un mese, settimana da lunedì, frecce mese precedente/successivo e tasto "Oggi".
- Celle pulite: solo il numero del giorno. Un piccolo punto indica che ci sono spese.
- Click su un giorno: apre la schermata Giorno. Link alla schermata Resoconto.

### 2. Giorno
- Totale del giorno ed elenco delle spese.
- Aggiunta, modifica, eliminazione (con conferma).
- Campi: importo (obbligatorio, > 0, accetta la virgola), categoria (obbligatoria), descrizione (facoltativa).
- Scegliendo una categoria, un popup/riquadro mostra: data dell'ultima spesa in quella categoria, giorni trascorsi da allora, totale del mese in quella categoria. Si considerano le spese fino al giorno selezionato. La spesa in modifica è esclusa.
- Il tasto "indietro" del browser e del telefono torna al calendario.

### 3. Resoconto mensile
- Totale del mese e confronto con il mese precedente.
- Grafico a ciambella per categoria, grafico a barre per giorno.
- Per ogni categoria: totale, numero di spese, ultima spesa, totale del mese precedente e differenza in EUR. Sono incluse le categorie con spese in almeno uno dei due mesi.

### Backup
- Export di tutti i dati in JSON.
- Import con validazione: sostituisce i dati solo dopo conferma; un file non valido non modifica nulla.

## Stile
- Minimale e arioso: molto spazio bianco, nessuna decorazione superflua.
- Mobile first; su desktop il contenuto è centrato, larghezza massima circa 720 px.
- Neutri più un solo colore d'accento; tema chiaro e scuro secondo il sistema.
- Font di sistema, cifre tabulari per gli importi.
- Colori, spaziature e raggi definiti una volta sola come token Tailwind.
- Un colore fisso per categoria, uguale in elenchi e grafici.
- Aree toccabili di almeno 44 px, focus visibile, contrasto WCAG AA.
- Stati vuoti ed errori curati, con testo chiaro.
- Animazioni brevi e discrete.

## Modello dati
`Expense { id: string (UUID), date: "YYYY-MM-DD", amountCents: integer, categoryId: string, description?: string, createdAt: ISO, updatedAt: ISO }`

Categorie fisse in un file di configurazione: Supermercato, Ristoranti e bar, Trasporti, Macchina: rifornimento, Macchina: manutenzione, Casa, Bollette, Salute, Svago, Abbonamenti, Asporto, Altro.

## Stack
React, TypeScript (strict), Vite, Tailwind, Dexie (IndexedDB), Recharts, vite-plugin-pwa, Vitest, Playwright. Deploy su GitHub Pages tramite GitHub Actions. Routing basato su hash.

## Fuori dall'MVP
Backend, sincronizzazione, login, budget, spese ricorrenti, entrate, categorie personalizzate, multi-valuta (solo EUR).

## Criteri di completamento
- Installabile e utilizzabile offline dopo il primo caricamento.
- I dati restano dopo chiusura e riapertura.
- Usabile su uno schermo largo 360 px.
- CI verde.
