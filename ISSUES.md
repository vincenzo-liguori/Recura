# Prime issue, in ordine

1. **Setup**: Vite + React + TS strict, Tailwind, ESLint, Prettier, Vitest, script npm. Il `.gitignore` esiste già: va integrato, non sovrascritto, come gli altri file presenti. Fatto quando i quattro comandi di verifica passano.
2. **CI/CD**: GitHub Actions con lint, typecheck, test, build sulle PR; deploy su Pages al merge su `main`, con `base` di Vite corretto. Fatto quando la pagina vuota è online.
3. **Dominio**: tipi, categorie, parsing importi (virgola), date, totali, statistiche di categoria, con test.
4. **Dati**: schema Dexie e repository (CRUD, query per giorno, mese, categoria); richiesta di storage persistente.
5. **Calendario**: griglia mensile, navigazione, punto sui giorni con spese.
6. **Giorno**: elenco, form, modifica, eliminazione.
7. **Popup di categoria**.
8. **Resoconto**: totali e grafici.
9. **Backup**: export e import con validazione.
10. **PWA**: manifest, icone, service worker, prova offline su telefono.
11. **Test end-to-end**: aggiungi, modifica, elimina; export e import.
