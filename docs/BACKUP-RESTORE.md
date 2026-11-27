# Mini CRM 001 — zálohování databáze

## Automatická záloha

Repozitář obsahuje workflow `.github/workflows/supabase-backup.yml`.

- Spouštění: každý den v 03:30 UTC a ručně přes GitHub Actions → **Supabase database backup** → **Run workflow**.
- Exportuje role, schéma a data do tří SQL souborů.
- Výstup ukládá jako GitHub Actions artifact na 30 dní.
- Nezálohuje soubory v Supabase Storage. Aktuální CRM formulář soubory nepřijímá; pokud se Storage začne používat, je nutné doplnit samostatné zálohování objektů.
- Pokud secret `SUPABASE_DB_URL` chybí, workflow zálohu přeskočí s varováním (bez chybového běhu). Záloha není potvrzená, dokud secret není nastaven, export skutečně neproběhne a artifact není viditelný.

## Jednorázové nastavení (nutné pro spuštění)

1. Otevři GitHub repository **Settings → Secrets and variables → Actions**.
2. Vytvoř repository secret s názvem `SUPABASE_DB_URL`.
3. Hodnota musí být databázový connection string z Supabase Dashboard → **Connect**. Preferuj session pooler connection string, pokud přímé připojení není z runneru dostupné.
4. Nikdy nevkládej connection string do kódu, issue, chatu ani běžných repository variables.
5. Otevři **Actions → Supabase database backup → Run workflow**.
6. Po úspěchu otevři běh a stáhni artifact. Ověř, že obsahuje `roles.sql`, `schema.sql` a `data.sql`.
7. Ulož alespoň jednu staženou kopii mimo GitHub do šifrovaného úložiště, ke kterému má přístup pouze správce.

## Obnova — pouze při havárii

Obnovu neprováděj na produkční databázi bez předchozího exportu aktuálního stavu a jasného schválení správce. Obnova může přepsat novější data.

1. Připrav samostatný Supabase projekt / databázi pro obnovu.
2. Použij odpovídající verzi PostgreSQL a nejprve obnov role, poté schéma a data podle aktuální dokumentace Supabase.
3. Znovu nastav Auth, Vault secrets, rozšíření, Cron jobs, Edge Functions, Storage objekty a provider settings — nejsou všechny součástí SQL dumpu.
4. Ověř přítomnost tabulek, počty záznamů, RLS, administrátorské přihlášení a veřejný formulář.
5. Produkci přepni až po úspěšné kontrole a souhlasu správce.

Oficiální postup: https://supabase.com/docs/guides/platform/backups a https://supabase.com/docs/reference/cli/supabase-db-dump

## Provozní pravidla

- Po prvním úspěšném běhu ověřit, že záloha skutečně obsahuje aktuální CRM tabulky.
- Každý týden kontrolovat stav workflow; neúspěšné běhy řešit ihned.
- Jednou za čtvrtletí provést test obnovy do odděleného projektu.
- GitHub artifact má pouze 30denní retenci; důležitá záloha musí být stažena do nezávislého šifrovaného úložiště.
- Nepovažovat workflow za aktivní, dokud není nastaven secret a neproběhne úspěšný běh.
