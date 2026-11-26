# Mini CRM 001 — stav databázových migrací

## Aktuální produkční historie Supabase

Projekt `mairndmehgjibxtfqweg` má tyto aplikované migrace:

| Verze | Název |
|---|---|
| 20261126055250 | initial_crm_schema |
| 20261126055520 | harden_public_inquiry_validation |
| 20261126062144 | tighten_function_execute_privileges |
| 20261126062636 | fix_submit_inquiry_email_validation |
| 20261126063133 | protect_existing_customer_data |
| 20261126125516 | turnstile_rate_limit_and_retention |
| 20261126133736 | restrict_direct_table_grants |
| 20261126133854 | move_admin_check_to_private_schema |
| 20261126134007 | keep_admin_rpc_compatibility_wrapper |
| 20261126210435 | reject_missing_turnstile_hostname |

## Stav souborů v GitHubu

Repozitář obsahuje bootstrap soubory `202611260001_initial_crm.sql`, `202611260002_protect_existing_customer_data.sql` a `202611260003_turnstile_rate_limit_and_retention.sql`, zatímco produkční databáze má pro první část historie jiné verze a několik mezilehlých migrací, které nejsou ve složce pod stejnými názvy/verzemi. Pozdější bezpečnostní migrace už mají shodné verze.

## Důležité upozornění

- Produkční databáze je funkční a její migrace byly aplikovány a ověřeny přímo v Supabase.
- **Nespouštěj `supabase db push` ani automatické přehrání migrací na produkci**, dokud nebude historie lokálních SQL souborů srovnána s historií vzdálené databáze. Jinak hrozí pokus o opětovné aplikování již provedených změn.
- Aktuální soubory jsou zachované jako vývojový/bootstrap podklad; nejde zatím o plně reprodukovatelný 1:1 migration ledger produkce.
- Před dalším vývojem databázového schématu je potřeba bezpečně doplnit chybějící historické SQL soubory nebo vytvořit ověřený baseline snapshot a zkontrolovat ho proti skutečnému schématu.
- Nepřepisovat ani nemaž produkční migrační historii pouze kvůli sjednocení názvů.

## Poslední změna

Migrace `20261126210435_reject_missing_turnstile_hostname` byla aplikována do produkční databáze a její SQL soubor je uložen v repozitáři. Ověření potvrdilo, že funkce odmítá odpověď Turnstile bez hostname.
