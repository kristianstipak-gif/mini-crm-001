# Mini CRM 001 — automatizace

Tento dokument popisuje automatické úlohy v repozitáři. Stav je nutné ověřovat v GitHub → Actions; samotná existence workflow není důkazem úspěšného běhu.

## Aktivní automatizace po přidání na výchozí větev

| Automatizace | Spouštění | Co dělá | Co nedělá |
|---|---|---|---|
| Bootstrap npm lockfile | Při změně package.json nebo workflow souboru a ručně | Vygeneruje package-lock.json a připraví větev; existující PR aktualizuje. Pokud PR ještě neexistuje, je nutné jej vytvořit ručně, protože nastavení repozitáře blokuje tvorbu PR přes GitHub Actions token | PR je nutné zkontrolovat; GitHub tokenem vytvořený PR nemusí automaticky spustit další workflow |
| CI — lint and build | Každý push do main, PR do main a ručně | Nainstaluje závislosti, spustí ESLint a produkční build | Nenasazuje aplikaci a nepřepisuje produkční data |
| Production site monitor | Denně 05:17 UTC a ručně | Kontroluje HTTP 200 a neprázdnou odpověď homepage a tří právních stránek | Nekontroluje přihlášení, DB zápisy, Turnstile challenge ani doručení e-mailů |
| Automation failure alert | Po dokončení CI, monitoru nebo zálohy při výsledku failure | Vytvoří nebo aktualizuje GitHub issue s odkazem na chybný běh | Neopravuje chybu a neposílá samostatný e-mail/SMS |
| Dependabot npm | Každé pondělí 07:13 Europe/Prague | Navrhuje aktualizace npm závislostí přes pull requesty | Neinstaluje aktualizace přímo do produkce |
| Dependabot GitHub Actions | Každé pondělí 07:19 Europe/Prague | Navrhuje aktualizace verzí GitHub Actions | Neprovádí automatické sloučení |
| Supabase retention cleanup | Denně 02:15 UTC | Maže neuzavřené poptávky po nastavené retenční lhůtě | Neodstraňuje přijaté/dokončené zakázky |
| Supabase database backup | Každý den 03:30 UTC a ručně | Exportuje role, schéma a data jako artifact na 30 dní | Bez secretu SUPABASE_DB_URL se běh bezpečně přeskočí s varováním; dokud není secret nastaven a artifact ověřen, zálohování není potvrzené |

## Důležité provozní limity

- GitHub Actions schedule běží podle cron plánu; GitHub upozorňuje, že naplánované běhy mohou být při vysoké zátěži opožděné.
- CI používá placeholder veřejné proměnné pouze pro build. Nepřipojuje se k produkční databázi. Pokud existuje package-lock.json, použije npm ci; jinak npm install.
- Repozitář původně neměl package-lock.json; workflow Bootstrap npm lockfile připravuje jeho vznik jako samostatný PR, který se musí zkontrolovat a sloučit.
- Veřejný monitor kontroluje pouze dostupnost HTTP stránek; nenahrazuje skutečný test formuláře a administrace.
- Dependabot vytváří pull requesty pouze pro minor/patch aktualizace; major verze jsou v konfiguraci blokované. První inicializační běh už otevřel několik major PR (Next 16, TypeScript 7 a GitHub Actions v7); tyto stávající návrhy nejsou sloučené a musí být ručně posouzené nebo zavřené. Aktualizace je nutné zkontrolovat a projít CI před sloučením.
- Backup workflow čeká na repository secret SUPABASE_DB_URL. Tajný connection string nesmí být uložen do repozitáře ani poslán v chatu.

## Ruční kontrola

Otevři GitHub → Actions:
https://github.com/kristianstipak-gif/mini-crm-001/actions

- Zelená fajfka = běh skončil úspěšně.
- Červený křížek = otevři běh a zkontroluj první chybový krok.
- Čekající běh = ještě není potvrzen výsledek.

## Co zůstává ruční

1. Nastavit SUPABASE_DB_URL a ověřit první zálohu.
2. Zapnout MFA na administrátorském účtu a poskytovatelích.
3. Provést lidské Turnstile odeslání na běžném zařízení.
4. Archivovat a potvrdit DPA dodavatelů a dokončit audit cookies.
5. Sjednotit historii SQL migrací bez přehrávání existujících migrací na produkci.
6. Provést čtvrtletní test obnovy zálohy do oddělené databáze.
