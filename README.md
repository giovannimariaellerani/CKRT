# Ripasso CKRT

App di ripasso a carte sulla terapia sostitutiva renale continua, da installare sulla schermata Home dell'iPhone. Funziona senza rete e senza account: i progressi restano solo sul telefono.

Non serve compilare nulla: è un sito statico, `index.html` è la pagina iniziale.

## I file

| File | Che cosa contiene |
| --- | --- |
| `decks.json` | le carte, divise in mazzi |
| `piano.json` | il calendario delle lezioni e l'elenco delle carte essenziali |
| `app.js` | la logica di studio e le schermate |
| `db.js` | dove si salvano i progressi (`localStorage` del telefono) |
| `app.css` | l'aspetto; i colori sono tutti nella riga `:root` |
| `sw.js` | il funzionamento senza rete: prima la rete, poi la copia salvata |

## Aggiornare le carte

Sostituisci `decks.json` o `piano.json` nella radice della repo, con lo stesso nome. L'app prende la versione nuova al primo avvio con la rete. I progressi non cambiano, perché sono legati all'`id` di ogni carta: non cambiare gli `id` delle carte già studiate.

## Carte da non pubblicare

Questa repo è pubblica: tutto ciò che sta in `decks.json` lo può leggere chiunque. Le carte da tenere per sé vanno in un file a parte, `privato-qualcosa.json`, che si importa una volta sola dal telefono con «Importa i progressi»:

```json
{"decks": {
  "b7": {"aggiungi": true, "cards": [{"id": "b7-99", "q": "Domanda", "a": "Risposta", "k": "c"}]},
  "mio": {"titolo": "Mazzo solo mio", "ordine": 20, "target": "2027-02-19", "cards": []}
}}
```

Con `aggiungi` le carte si uniscono a un mazzo già pubblicato; senza, formano un mazzo nuovo. Un file privato importato dopo sostituisce quello di prima. Prima di caricare un `decks.json` nuovo, controlla che non contenga queste carte.

## I progressi

Stanno solo sul telefono e non passano da questa repo. In «Progressi» ci sono due pulsanti:

- **Esporta i progressi** crea un file `progressi-AAAA-MM-GG.json`. Sull'iPhone si apre il menu di condivisione: scegli «Salva su File».
- **Importa i progressi** legge un file esportato, chiede conferma e sostituisce i dati presenti.

Conviene esportare ogni tanto: se elimini l'app dalla schermata Home, i progressi spariscono con lei.

I file `progressi*.json` e `privato*.json` sono esclusi dalla repo con `.gitignore`.

## Installarla sull'iPhone

1. Apri l'indirizzo del sito in Safari.
2. Tocca Condividi, poi «Aggiungi alla schermata Home».
3. Apri l'app dalla nuova icona e importa i progressi da lì: quelli registrati in Safari non passano all'app installata.

## Licenze

Il carattere IBM Plex Sans è distribuito con la licenza in `plex-LICENSE.txt`.
