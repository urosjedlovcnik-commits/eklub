---
name: pisanje-treningov
description: Navodila, kako sestaviti ali popraviti plavalni trening za eKlub (nivoji A, B, C), in dnevnik trenerjevih odzivov po izvedenih treningih. Uporabi pri sestavljanju treninga ali serije, pri spreminjanju generatorja (treningi-core.js) in ko trener pove, kaj mu je bilo na treningu všeč ali ne.
---

# Pisanje treningov

Trener plava po teh treningih z ekipo, zato mora biti vsak trening smiseln kot celota, ne le seštevek pravih metrov.
Pravila spodaj je potrdil trener. Kjer je navedena številka iz zvezka, je to navada iz 171 pregledanih treningov.

## Kako to datoteko vzdrževati

1. Po odzivu na trening ga dodaj v **Dnevnik odzivov** (datum, nivo, kaj je bilo, kaj iz tega sledi).
2. Če iz odziva sledi splošno pravilo, ga dodaj v ustrezno poglavje. Če ni jasno, ali velja vedno, vprašaj.
3. Pravilo, ki ga je mogoče preveriti, naj upošteva tudi generator v `treningi-core.js`. V tabeli na koncu označi, kaj je v kodi.
4. Pred vpisom v bazo in pred vsakim pushom počakaj na trenerjevo izrecno potrditev.
5. Brez imen plavalcev in brez osebnih podatkov (datoteka je v repozitoriju).

## Zgradba treninga

Vrstni red: razplavanje → ogrevalna → vaje → 50 RAZP → glavna → (zaključek) → zaključno razplavanje.
Različica »glavna takoj« (ogrevalna → glavna → 50 RAZP → vaje) je mogoča ob ponedeljkih.

| | A in B | C |
|---|---|---|
| Skupaj | 2200–2500 m (skupni A+B: 2000–2200 m) | 1400–1700 m |
| Razplavanje | 300 | 200 |
| Serije vaj | praviloma 2, tri le občasno | 3–5, pred glavno skoraj vedno vsaj 3 |
| Metri vaj | okrog 500 | okrog 650 |
| Glavna | okrog 900, večinoma do 1100 (vsaj ~30 % treninga, več kot vse vaje) | okrog 300, največ ~350 |

- Ponedeljek in četrtek: A+B skupaj. Sreda: A in C ločeno. B dobi v glavni za 1 ponovitev krajšo različico.
- Privzeti štarti glavne: 50 @1', 75 @1'30", 100 @2', 200 @3'30". Drugih štartov si ne izmišljaj.
- Ciljni časi samo za A: 50 T 38-42, hitro 33-38; 100 T 1:18-1:30, hitro 1:15-1:25. B in C jih nimata.

## Vaje

- **V seriji ↑/↓ ali 1x/1x ne mešaj vaj dveh tehnik, če ima ena od njiju v treningu še svojo serijo.** Deluje čudno zastavljeno. Napačno: `↑HN ROTACIJA ↓K 6-3-6`, nato `HV HITLER`. Pravilno: `↑HN ROTACIJA ↓H CT`, nato `HV HITLER`.
- Cela serija druge tehnike med dvema serijama iste tehnike **je dovoljena** (npr. kravl, delfin, kravl). Raje pa naj bodo iste tehnike skupaj.
- Znotraj tehnike: najprej noge, nato vaje, nato cela tehnika.
- Nivo C: če so noge neke tehnike, morajo biti tudi vaje za isto tehniko.
- Ista vaja se ne ponovi **28 dni (4 tedne)**, ne glede na število ponovitev. Velja za vse termine nivoja (pon, sre, čet), ker plavalci hodijo na različne termine ali nadomeščajo.
- **Posamezna vaja znotraj serije se ne ponovi vsaj 21 dni (3 tedne)**, v nobeni fazi (vaje, ogrevalna, glavna, zaključek) in v nobenem terminu nivoja. Primeri: `KBD` (tudi kot vrstica `4x25 1x KBD 1x MAX` v glavni ali `6x25 KBD` v zaključku), `SHARK 1`, `H RRU 90°`, `KN BOK`. Ista vaja tudi ne dvakrat v istem treningu, **niti v drugi obliki** (`SHARK 1` in `SHARK 3` v istem treningu ne). Pri pravilu 21 dni sta različni obliki različni vaji (trener, 11. 12. 2026). Cela tehnika (`K CT`), same noge (`KN`) in razplavanje niso vaje.
- **Prsne vaje z razmerjem zaveslajev in udarcev (`1-2`, `1-3`, `2-1`, `1-1-1`) so vaje, ne stopnjevanje.** `PV 1-2` in `P 1-2` sta ista vaja, tudi kadar je tehnika napisana pred puščico (`8x25 P ↑1-2 ↓KRAJŠANJE`) ali je vaja v ogrevalni (`4x50 ↑PV 1-2 ↓K`).
- Če je serija vaj blokirana (cela serija 28 dni ali posamezna vaja 21 dni), se lahko v njej blokirana vaja zamenja z **drugo vajo iste tehnike, ki je bila že uporabljena na enakem mestu v podobni seriji**: enaka dolžina kosa (25 ali 50), noge ali vaja, enaki rekviziti (PL), apneistična samo z apneistično. Npr. `8x25 PL SHARK 1` -> `8x25 PL VATERPOLO` (kot v `8x25 PL ↑VATERPOLO ↓K CT`). Takšna serija je ★ in čaka na pregled.
- **A in B: če je ena serija vaj po 25, je naslednja po 50** (in obratno). Po 25 so tehnično zahtevnejše vaje, po 50 lažje. Dolžine 75 in 100 štejejo k daljšim. Pri C to ne velja.
- 6x50, 8x50 in 10x50 vaj so redkost; raje 10x25, 12x25, 8x25, 6x25, 4x50.
- Vaje po strani (BOK, SUPERMAN, RV 90°) potrebujejo sodo število dolžin.
- **Apneistične vaje** (plavanje pod vodo: `10m PV`, `DN PV`, `POD VODO`, `ČIM DLJE POD VODO`, `PPV`, `NPV`, `DN 360`, `ZADNJIH 7 DN`, in brez dihanja `BD`, `KBD`): v istem tednu **ne ob ponedeljku in četrtku hkrati**, le na enega od teh dni (večina plavalcev hodi samo ta dva dneva).
- V enem treningu se ista apneistična vaja ne ponovi, razen če obstaja enak primer iz preteklosti (obe seriji že skupaj v istem treningu).
- **Salto in preval največ enkrat v tednu** za isti nivo.
- ORKA in BIONDI nikoli v istem treningu in vsaj 28 dni narazen.
- `H 90°` samo po sebi ni vaja: ali `HN 90°` ali `HV RRU 90°`. Na trebuhu so roke spredaj `RS`, na hrbtu `RZ` ali `OT`.
- `VATERPOLO ŠPRICANJE` ni vaja: ali `VATERPOLO` ali `VATERPOLO STEGR` (stegnjene roke). `ŠPRICANJE` je RRU vaja.
- **Serija vaj mora imeti zapisano tehniko:** `4x50 PL KV 1x 6-3-6 1x SHARK 1`, ne `4x50 PL 1x 6-3-6 1x SHARK 1` (6-3-6 je lahko kravl ali hrbtno). Tehnika pred `1x` ali puščico velja za vse dele za njo.
- **Hrbtni RRU vedno s položajem roke:** `HV RRU Z` (čaka zgoraj na gladini), `HV RRU OT` (ob telesu), `HV RRU 90°` ali `HV RRU ROTACIJA ZAPESTJA`. Samo `HV RRU` ne.
- **Noge in RRU ne gresta skupaj:** `HN RRU 90°` ni vaja; ali `HV RRU 90°` ali `HN RZ` / `HN 90°`.
- **Deska največ v eni seriji vaj v treningu.** Po `4x50 PL N DESKA` ne še `4x50 PL KZ Z DESKO`. Deska je `DESKA`, `Z DESKO`, `ZD` ali `DE`.
- `V ML PR` je vedno z malimi lopatkami. `PL` se piše pred HN/HV/KN.
- **Vaje se skoraj vedno (~100 %) plavajo s plavutkami: zapiši `PL`.** Izjeme: prsne vaje in noge (P, PN, PD, PPV, GERMANJA), sculling/POPAJ, male lopatke (`V ML PR`) in kadar je izrecno napisano `BREZ`.
- Pri novih vajah iz šifranta upoštevaj razdaljo in plavutke (oprema PL / BREZ PL).

## Ogrevalna serija

- Ista ogrevalna serija se ne ponovi **28 dni (4 tedne)**, v nobenem terminu nivoja. **Skoraj enaka velja za isto:** drugo število ponovitev ali drug vrstni red delov (`6x75 MBK CT/N/V` = `6x75 MBK N/V/CT`).
- **75 po 25 (`N/V/CT`): vsak del samo enkrat**, praviloma v vrstnem redu noge → vaje → cela tehnika. `CT/N/CT` ne (dvakrat cela tehnika).
- **`M VB1T` (vsakič brez ene tehnike) ima 4 kombinacije, zato je število ponovitev deljivo s 4:** `4x75 M VB1T` ali `8x75 M VB1T`, nikoli `6x75`. Velja v vseh fazah (tudi kot vrstica v glavni).
- **`MBK`, `MBD`, `MBP` (mešano brez ene tehnike) imajo tri tehnike.** Če je vsaka ponovitev ena tehnika (po 50 ali 100), je število ponovitev deljivo s 3: `3x50`, `6x50 MBK`, nikoli `4x50 MBK`. Pri puščici ali `1x` velja za vsako stran (`6x50 ↑MBP ↓P`). Ponovitve po 75 ali 150 že vsebujejo vse tri tehnike. Velja v vseh fazah.

## Razplavanje

- Razplavanja so vedno samo `N RAZP` (300/200 na začetku, 50 vmes, 50–100 na koncu). Brez različic in brez ★.

## Glavna serija

- Ista glavna se ne ponovi 60 dni (zgodovina A velja za A in B, C posebej).
- Šprinterski trening: več kot 150 m max v celem treningu (štejejo tudi noge; MAX OBRAT, MAX FREK in stopnjevano ne). Med šprinterskima vsaj 14 dni, najpozneje na 21 dni.
- Posamezna razdalja max je največ 100 m v kosu. Serija jih ima lahko več (`6x50 MAX NOGE`); nikoli »300 m MAX«.
- `1-4 4-1` pomeni stopnjuj do četrtega in nazaj; 4 in 5 sta hitro ali max.
- Nove serije so označene ★ in čakajo na pregled; naj bodo ustvarjalne, a v trenerjevem slogu.

## Nivo C

- Otroci se še učijo: več vaj in kratkih serij (6x25, 8x25, 4x50), manj celega stila v enem kosu.
- **Pred glavno vsaj 3 serije vaj.** Če sta ogrevalna in glavna obe cela tehnika, dodaj serijo vaj.
- Obratov še ne znajo dobro; PODVODNI (prsni) se učijo.

## Dolžina pri zamenjavi

- Ko trener zamenja glavno serijo (↻ ali ★), mora biti nova serija primerne dolžine, da je trening v ciljnih metrih in glavna še vedno nosi trening.
- **Prvi pristop:** če v knjižnici ni glavne primerne dolžine, predlagaj novo, inovativno glavno serijo (★) točno potrebne dolžine. Pri A in B največ okrog 1250 m, pri C največ okrog 350 m.
- Šele če tudi to ne gre (npr. bi morala biti glavna predolga), se trening samodejno dopolni: zaključno razplavanje 50/100, zaključek iz knjižnice ali ena do dve seriji vaj (po pravilih zgoraj). Kaj je bilo dodano, pove sporočilo na vrhu strani.

## Zamenjava serije (↻)

- **↻ ponudi podobno serijo**, ne čisto drugačne: isto tehniko, podobno dolžino in obliko (npr. `8x25` → `8x25`), pri vajah s plavutkami. Lahko je ista serija z eno drugo vajo na istem mestu (★) ali malo preoblikovana. Ne šprint namesto vaj, ne druga tehnika, ne bistveno daljša ali krajša.
- Primerja se s prvotno serijo v vrstici (pred prvim ↻), da se predlogi po več klikih ne oddaljijo.
- Že zamenjane serije in njihove vaje v drugi obliki (npr. `KBD`) se na isti kartici ne vrnejo. Ko primernih v knjižnici zmanjka, ↻ predlaga novo ★ namesto ponavljanja.
- Glavna ostane iste vrste (šprint ali ne). Šprint ne bliže kot 14 dni drugemu šprinterskemu treningu nivoja, tudi naprej v istem tednu. Dolžina tako, da je trening v ciljnih metrih.
- Zamenjava nobene serije ne sme podaljšati treninga čez zgornjo mejo.

## Skupni trening A+B

Enkrat v koledarskem mesecu ob četrtku, vsaj 3 tedne po prejšnjem. A in B plavata isto, glavna je samo iz 50 m dolžin, brez ciljnih časov. **Trening je malo krajši: 2000–2200 m**, zato je glavna največ okrog 1000 m.

## Pregled pred oddajo

1. Metri v razponu, razmerje vaje : glavna ustreza nivoju. A praviloma dve seriji vaj.
2. V vaje ene tehnike se v isti seriji ne vriva vaja druge tehnike.
3. C: vsaj 3 serije vaj pred glavno; noge imajo vaje iste tehnike.
4. Ponovitve: glavna 60 dni, vaja 28 dni, ogrevalna 28 dni, ORKA/BIONDI 28 dni, posamezna vaja 21 dni (v vseh fazah).
5. A in B: serije vaj se menjajo po 25 in po 50.
6. Max: skupaj do 150 m, razen če je šprinterski; v kosu do 100 m.
7. Sodo število dolžin pri vajah po strani; `VB1T` samo 4x, 8x …

## Ocene in zgledi

Trener izvedeni trening oceni od 1 do 10 (v koledarju ali v Treningih) in označi, kaj mu je bilo najbolj všeč: ogrevalna, vaje, glavna, zaključek.
Ocena **8 ali več = zgled**. Če je označen vidik, je zgled samo ta del, sicer cel trening.

- Pred sestavljanjem novega treninga preberi zglede za isti nivo in opombe: `select date, levels, rating, liked_phases, rating_note from trainings where rating >= 8 order by rating desc, date desc`, serije so v `training_items`.
- Glavna za A naj bo v večini primerov do 1100 m, občasno (približno vsaka deseta) je lahko tudi daljša. Daljše zglede po zgradbi posnemaj le redko.
- Zgled posnemaj po zgradbi, ne prepisuj ga: pravila 60 in 28 dni veljajo tudi zanj.
- Nizke ocene z opombo preberi kot odziv in jih po pogovoru s trenerjem vpiši v dnevnik.
- **↻ vpraša, zakaj menjaš:** »Ni mi všeč« se shrani (`training_set_feedback`) in generator ter ↻ to serijo 6 mesecev predlagata redkeje (×0,35 na oceno); »Danes ne paše« samo zamenja. Zamenjane serije se na isti kartici ne vrnejo. Pred sestavljanjem preberi tudi te ocene: `select phase, text, created_at from training_set_feedback where kind = 'ni_vsec' order by created_at desc`.

## Dnevnik odzivov

| Datum | Nivo | Odziv trenerja | Sledi |
|---|---|---|---|
| 25. 11. 2026 | A | Hrbtni vaji sta bili ločeni (`↑HN ROTACIJA ↓K 6-3-6`, nato `HV HITLER 1x 2-2-2`), vmes neumestno kravl. Pojasnilo: druga tehnika je lahko vmes, tu pa je bila kravl vaja v isti seriji s hrbtno. | Brez vaje druge tehnike v isti seriji; cela serija vmes je v redu. |
| 25. 11. 2026 | C | Preveč plavanja celega stila (samo `8x25 HN` in `4x50 HV RRU`, nato `16x25`); pred glavno bi potrebovali še kakšno serijo. | C: vsaj 3 serije vaj, krajša glavna. |
| 25. 11. 2026 | A | Glavna mu je bila zelo všeč: `6x50 KVL @1'` / `6x50 PL NOGE 1x MAX 1x EASY @1'10"` / `6x50 @50"` / `6x50 KVL @1'`. Opomba: malenkost predolga (1200 m), verjetno bi bilo boljše 4x 5x50. | Zgradba, ki naj se pojavlja: pripomoček → noge → kratek štart → pripomoček, 4x 5x50 (1000 m). |
| 25. in 26. 11. 2026 | A, A+B | V obeh treningih so tri serije vaj; v večini primerov naj bosta dve. | A: praviloma 2 seriji vaj. |
| 26. 11. 2026 | A+B | `↑VATERPOLO ŠPRICANJE` ne more biti vaja. | Samo `VATERPOLO` ali `VATERPOLO STEGR`. |
| 28. 11. 2026 | vsi | Pri razplavanju ★ ni potrebna. Pri vajah skoraj 100 % uporabljajo plavutke. | Razplavanje samo `N RAZP`; vaje s `PL` razen prsnih in sculling. |
| 28. 11. 2026 | teden 30. 11.–3. 12. | Dvakrat v tednu salto; skoraj vsak dan plavanje pod vodo. Pod vodo so apneistične vaje: ne oba dneva pon in čet v istem tednu (popravek: lahko na enega), v treningu ne dvakrat ista (razen zgled iz preteklosti). | Pravila v poglavju Vaje. |
| 28. 11. 2026 | A+B skupni | Skupni trening A in B je malo krajši. | 2000–2200 m. |
| 6. 12. 2026 | A, B | Če je ena serija vaj po 25, naj bo druga po 50. Po 50 lažje vaje, po 25 tehnično zahtevnejše. | Menjava 25/50 v generatorju; težavnost vaj trener še označi (seznam `Vaje_tezavnost.xlsx`). |
| 6. 12. 2026 | vsi | Po zamenjavi glavne serije je bil trening prekratek (1650 m namesto 2200–2500 m). | Pri zamenjavi primerna dolžina in samodejna dopolnitev. |
| 6. 12. 2026 | vsi | Če glavna iz knjižnice ne pride na dolžino, naj bo prvi pristop nova inovativna glavna serija, šele nato ostalo. | ★ glavna potrebne dolžine pred dopolnjevanjem. |
| 6. 12. 2026 | vsi | Vaje in ogrevalne naj se ne ponovijo vsaj 4 tedne, v vseh terminih (plavalci nadomeščajo in hodijo na različne termine). | Vaja in ogrevalna 28 dni. |
| 6. 12. 2026 | A, B | `6x75 M VB1T` ni mogoča, mora biti 4x ali 8x. | VB1T: ponovitve deljive s 4 (`badCycle`). |
| 6. 12. 2026 | vsi | Tudi posamezna vaja v sklopu serije se ne sme ponoviti vsaj 3 tedne (npr. KBD, SHARK 1, H RRU 90°). | Posamezna vaja 21 dni, v vseh fazah in terminih (`drillParts`, `recentParts`). |
| 11. 12. 2026 | C | V sredo 9. 12. je bila prsna vaja 1-2 dvakrat: `4x50 ↑PV 1-2 ↓K` (ogrevalna) in `8x25 P ↑1-2 ↓KRAJŠANJE` (vaje). PV in P je enako. | `P 1-2`, `P 1-3` … so vaje (21 dni, ne dvakrat v treningu); `PV` = `P`; tehnika pred puščico velja za vse dele. |
| 11. 12. 2026 | A, B | V ponedeljek in četrtek skoraj enaka ogrevalna (`6x75 MBK CT/N/V`, `6x75 MBK N/V/CT`). Prvotna `6x75 MBK CT/N/CT` mu ni bila všeč (dvakrat CT). | Skoraj enaka ogrevalna = ista (28 dni); 75 po 25 brez ponovljenega dela. |
| 11. 12. 2026 | A | V sredo 9. 12. je bil SHARK dvakrat (`4x K SHARK 3` in `1x SHARK 1`); druga oblika, a vseeno moti. | Različice iste vaje (SHARK 1/2/3) v enem treningu štejejo za isto. |
| 11. 12. 2026 | A | Pri `4x50 PL 1x 6-3-6 1x SHARK 1` ni pisalo KV. | KV dodan v 8 kravl serij v knjižnici, podvojena `8x25 PACMAN` izklopljena; generator jih veže na staro zgodovino (`drillKey`). |
| 12. 12. 2026 | A | Nova ★ serija `8x25 PL 4x HV RRU 90° 4x HV RRU`: pri drugem HV RRU manjka, ali so roke ob telesu ali na gladini. | HV RRU vedno z Z, OT ali 90° (`badCycle`, `NEW_PARTS`). |
| 12. 12. 2026 | A | `↓HN RRU 90°` ne more biti skupaj. | Ali `HV RRU 90°` ali `HN RZ`/`HN 90°`; noge + RRU zavrne `badCycle`. |
| 12. 12. 2026 | vsi | Ko osvežim (↻), mi večkrat vrne serijo, ki sem jo že zamenjal. Naj ↻ vpraša, ali mi serija ni všeč, da jo predlaga manjkrat. | Izbirnik ob ↻ (Ni mi všeč / Danes ne paše), zamenjane serije se na kartici ne vrnejo. |
| 14. 12. 2026 | A+B | Ogrevalno piramido (`100 K + 75 P + 50 H + 25 D + 25 D + 50 H + 75 P + 100 K`) je spremenil: ista piramida, izmenično cela tehnika in vaje. Glavno (šprinterska, 1000 m) je zamenjal z `2x( 2x100 @2' / 4x50 @1' ) NEGATIVE SPLIT 1x VL 1x NORMALNO` (druga polovica vsake ponovitve hitreje), B enako kot A. | Trening v bazi popravljen na izvedeno (2150 m), obe seriji v knjižnici (`rocno`). Piramida z izmenično CT/VAJE je dobra različica ogrevalne. |
| 16. 12. 2026 | A | Trening A za sredo ni bil shranjen (shranjen je bil samo C), zato ga ni bilo. Želi varovalko, ko je v terminu shranjen le en trening. | Opozorilo v tednu, oznaka »ni shranjen« na kartici, opozorilo brskalnika pred zaprtjem strani z nepotrjenimi predlogi. |
| 16. 12. 2026 | A | ↻ je večkrat vrnil isto serijo, predlagal šprinte in serije napačne dolžine. Naj da podobno serijo: malo spremenjene vaje, malo preoblikovano; pri vajah skoraj vedno plavutke. | Pravila v poglavju Zamenjava serije (↻), `swapCandidates`. |
| 16. 12. 2026 | A | Vaja `25 DV 3xsculling 1x D CELI ZAVESLAJ 25 2x DELFIN 2XPRSNO` sta dve potrjeni vaji iz videov. | Plavali so vsakih 50 m eno vajo: `4x50 PL 1x D 3SCULL 1x 2D-2P` (trening in knjižnica); kratice iz šifranta, tudi večbesedne s številko (`D 3Scull`). |
| 20. 12. 2026 | A | Nova ★ glavna `8x50 ↑K! ↓RAZP` / `4x50 MBK @1'` / `8x50 ↑STIL! ↓RAZP`: `4x50 MBK` ne more biti, ker so tri tehnike. | MBK, MBD, MBP po 50/100: ponovitve deljive s 3 (`badCycle`). |
| 20. 12. 2026 | A | ↻ je po `4x50 PL N DESKA` ponudil še `4x50 PL KZ Z DESKO`: če so bile noge z desko, ne še ena serija z desko. | Deska največ v eni seriji vaj (`boardTwice`; generator, ↻, ★, opozorilo). |

## Kaj upošteva generator

| Pravilo | V kodi |
|---|---|
| Metri, razmerja, ponovitve, šprint, max, ORKA/BIONDI, sode dolžine | da |
| Brez mešanja vaj dveh tehnik v seriji (`splitStrokes`); iste tehnike raje skupaj, noge pred vajami (`orderDrills`) | da |
| C: vsaj 3 serije vaj, okrog 600 m, glavna do ~350 m | da |
| C: noge imajo vaje iste tehnike | da |
| Apneistične vaje (ne pon in čet v istem tednu, ne dvakrat ista), salto enkrat na teden | da |
| Skupni trening, plavutke novih vaj; vaje s PL (nove dobijo PL, brez PL v knjižnici redko) | da |
| Zgradba glavne, ki je bila všeč (`EXAMPLE_MAINS`, `likeMain`), in zgledi z oceno 8+ (`exampleSets`) | da |
| A in B: menjava serij vaj po 25 in po 50 (`drillDistance`, `sameDistancePairs`; tudi pri ↻ in ★) | da |
| Težje vaje po 25, lažje po 50 | ne (čaka na trenerjevo oznako težavnosti) |
| Vaja in ogrevalna 28 dni (`vaje_repeat_days`, `ogrevalna_repeat_days`); skoraj enaka ogrevalna šteje za isto (`warmKey`) | da |
| 75 po 25 brez ponovljenega dela, nove ★ ogrevalne samo `N/V/CT` (`badCycle`, `newWarmup`) | da |
| HV RRU s položajem roke, noge + RRU ne (`badCycle`; knjižnica, ↻, ★, opozorilo) | da |
| »Ni mi všeč« zmanjša težo serije (`dislikeFactor`, `feedbackKey`); ↻ ne vrne že zamenjanih (`card.rejected`) | da |
| ↻: podobna serija (tehnika, oblika, dolžina, PL, različica z eno drugo vajo), glavna iste vrste in brez šprinta v 14 dneh, v ciljnih metrih, ko zmanjka nova ★ (`swapCandidates`) | da |
| Varovalka: v dnevu shranjen le del treningov, kartica »ni shranjen«, opozorilo pred zaprtjem strani | da |
| Deska največ v eni seriji vaj (`boardTwice`; generator, ↻, ★, opozorilo) | da |
| Zamenjava glavne: primerna dolžina, nato nova ★ glavna potrebne dolžine (`mainNeed`, `suggestNewSet` z `meters`), šele nato samodejna dopolnitev (`fitLength`) | da |
| VB1T samo 4x, 8x …; MBK/MBD/MBP po 50/100 samo 3x, 6x … (`badCycle`; knjižnica, zamenjava, nove ★, opozorilo pri seriji) | da |
| Posamezna vaja 21 dni in ne dvakrat v treningu (`drillParts`, `recentParts`, `sharedParts`; generator, ↻, ★, opozorilo); prsne `1-2`, `1-3` … in `PV` = `P`; različice (SHARK 1/2/3) v istem treningu kot ista vaja | da |
| Zamenjava blokirane vaje z vajo iste tehnike z enakega mesta (`swapVariants`; generator ~25 % izbire, ↻, izbirnik) | da |
