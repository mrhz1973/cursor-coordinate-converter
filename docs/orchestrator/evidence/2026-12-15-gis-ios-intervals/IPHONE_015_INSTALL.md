# GIS Tool 0.15 installata su iPhone

18 dicembre 2026, Amman. Aggiornamento in posto da 0.14 build 14 a 0.15 build 15 su iPhone 12 Pro Max. Sorgenti su `482b86d4bef6572a2a0a2dc999b31f0fd64d7aa6`. La stessa identità dell’app e il profilo di sviluppo annuale sono stati verificati prima dell’installazione. Il profilo scade il 16 dicembre 2027 alle 00:43:23, ora di Amman.

Prima dell’aggiornamento sono state copiate privatamente sul Mac le directory del registro SQLite, di WebKit e delle preferenze. Il controllo SQLite della copia ha restituito `ok`. La copia WebKit include LocalStorage. Dopo l’aggiornamento iOS ha restituito versione 0.15, build 15. Le tre copie prima e dopo sono identiche byte per byte. Nessun archivio personale è incluso in Git.

Su Mac sono passati il controllo JavaScript delle mappe e dei waypoint rapidi, compilazione Release, verifiche del registro SQLite, lettura GPX nelle versioni web 337 e 345 e controllo WebKit in verticale e orizzontale. Il primo tentativo di firma manuale è stato rifiutato da Xcode perché il profilo è gestito da Xcode. La build installata è stata firmata usando la gestione automatica e lo stesso profilo annuale verificato.

Resta la prova in condizioni reali su iPhone per GPS a schermo bloccato e durante il cambio app, Esri e OSM, waypoint GPS e R/B con traccia in pausa e persistenza alla riapertura. Includere la sequenza Ferma GPS e nuovo waypoint immediato. GPS reale non avviato durante l’installazione. Nessun intervento sul VPS o su GitHub Actions.
