# Mini CRM 001 — předávací protokol

**Datum:** 26. 11. 2026  
**Provozovatel / správce:** Lukáš Huk, OSVČ, IČO 74978578  
**Adresa:** Teplická 27/29, 405 02 Děčín IV-Podmokly  
**Produkční web:** https://mini-crm-001.vercel.app/  
**Zdrojový repozitář:** https://github.com/kristianstipak-gif/mini-crm-001  
**Databáze:** Supabase `mairndmehgjibxtfqweg`, region EU West (Irsko)

## Potvrzený stav při předání

- Správce Lukáš Huk podle sdělení zadavatele schválil právní dokumenty, veřejný kontaktní e-mail a současný retenční režim.
- Vlastník projektu potvrdil funkčnost administrátorského přihlášení a administrace. Samostatný opakovaný CRUD test nebyl prováděn.
- Supabase projekt je ve stavu `ACTIVE_HEALTHY`.
- V produkční databázi je evidováno 10 aplikovaných migrací.
- RLS a přímá oprávnění tabulek byla zpřísněna; anonymní role nemá přímý přístup k CRM tabulkám.
- Veřejný formulář používá Cloudflare Turnstile ověřovaný server-to-server. Neplatný i chybějící token databázová funkce odmítá před uložením. Úspěšné skutečné odeslání člověkem ještě nebylo potvrzeno; vzdálený automatizovaný prohlížeč neviděl načtený SDK ani iframe, proto je potřeba ověřit widget na běžném zařízení.
- Omezení odesílání je 3 úspěšně ověřené poptávky na normalizovaný e-mail za 15 minut.
- Retenční cron úloha `mini-crm-retention-cleanup` je aktivní každý den v 02:15 UTC. První skutečný běh 27. 11. 2026 v 02:15 UTC byl ověřen v Supabase jako `succeeded`.
- Supabase Performance a Health Advisors jsou bez nálezů.
- Security Advisor hlásí veřejnou SECURITY DEFINER funkci `submit_inquiry` (záměrná pro veřejný formulář) a vypnutou ochranu proti uniklým heslům, která je na aktuálním Free tarifu nedostupná.

## Provozní úkoly po předání

- Pracovní provozní postupy pro žádosti osob, incidenty, přístupy, zálohy a pravidelné kontroly jsou připraveny v [docs/PROVOZNI-POSTUPY.md](https://github.com/kristianstipak-gif/mini-crm-001/blob/main/docs/PROVOZNI-POSTUPY.md); správce je musí potvrdit a doplnit odpovědnou osobu.

1. **Zálohy:** v GitHubu otevřít Settings → Secrets and variables → Actions a vytvořit secret `SUPABASE_DB_URL` z databázového connection stringu Supabase. Poté spustit Actions → Supabase database backup → Run workflow. Zkontrolovat úspěšný běh a artifact se soubory `roles.sql`, `schema.sql`, `data.sql`. Jednu kopii uložit mimo GitHub do šifrovaného úložiště. Nikdy nevkládat connection string do chatu ani do repozitáře.
2. **MFA:** správce má zapnout vícefaktorové ověření pro Supabase a účty poskytovatelů infrastruktury. Při poslední kontrole nebyl v Supabase Auth registrován žádný MFA faktor. MFA nezapínat způsobem, který by zablokoval jediný administrátorský účet.
3. **Veřejný formulář:** provést jedno skutečné testovací odeslání po úspěšném lidském Turnstile ověření; ověřit záznam v administraci a poté testovací poptávku odstranit.
4. **Dodavatelé:** správce musí ověřit a archivovat aktuální DPA a seznam subdodavatelů: [Supabase DPA](https://supabase.com/legal/customer-resources/data-processing-addendum), [Vercel DPA](https://vercel.com/legal/dpa), [Cloudflare DPA](https://www.cloudflare.com/cloudflare-customer-dpa/). U Vercel ověřit tarif a smlouvu: aktuální DPA uvádí Pro a Enterprise. Zkontrolovat subdodavatele a případné předávání dat mimo EHP. Závazné podmínky nesmí přijmout osoba bez oprávnění zastupovat správce.
5. **Cookies:** dokončit síťový audit cookies, localStorage, sessionStorage a HTTP response cookies. Při přidání analytiky nebo marketingu znovu posoudit souhlas a texty.
6. **Migrace:** sjednotit lokální SQL soubory s produkční historií migrací. Do té doby nespouštět `supabase db push` proti produkční databázi.
7. **Nasazení:** GitHub Vercel status check pro kódový commit `6dcee441951fd3b30c94967a24c4e0520ffc37c8` je `success`. Přímé Vercel API propojení nemá k projektu dostupná oprávnění pro načtení detailů deploymentu; při provozní kontrole lze stav ověřit ve Vercel dashboardu.

## Retence

Neuzavřené poptávky ve stavech new, contacted, offer_sent a rejected se mažou po 12 měsících od poslední zaznamenané komunikace; bez zaznamenaného kontaktu se lhůta počítá od vytvoření poptávky. Přijaté a dokončené zakázky, smluvní dokumentace a účetní doklady se automaticky nemažou. Jejich retenční doba se řídí druhem dokumentu a příslušnými zákonnými povinnostmi.

## Co není součástí aktuální verze

- E-mailová oznámení, automatické odpovědi a AI asistence.
- Automatické notifikace pro žádosti subjektů údajů.
- Plně automatizovaná E2E testovací sada.
- Ověřená obnova databáze ze zálohy.
- Aktivované MFA.

## Bezpečnostní pravidla

- Nikdy nesdílet Supabase service-role key, databázový connection string, Turnstile secret, Vercel token ani heslo.
- Veřejné klientské proměnné smějí obsahovat pouze veřejné klíče určené pro browser.
- Před jakoukoli změnou produkčního schématu ověřit migrační historii a připravit zálohu.
- Produkční zákaznická data nepoužívat pro testování, pokud to není nezbytné a schválené.

Tento protokol popisuje technický stav a provozní předání. Není právním stanoviskem ani certifikací souladu s GDPR.


## Automatizace a monitoring — doplnění 27. 11. 2026

V repozitáři jsou nyní připraveny:
- CI lint + production build při push/PR do `main` a ručně.
- Denní HTTP smoke test veřejné homepage a tří právních stránek.
- Týdenní Dependabot pull requesty pro npm a GitHub Actions.
- Přehled v [docs/AUTOMATIZACE.md](https://github.com/kristianstipak-gif/mini-crm-001/blob/main/docs/AUTOMATIZACE.md).

Tyto workflow jsou commitnuté do výchozí větve. Jejich skutečný provozní stav se potvrdí až po prvních bězích v GitHub Actions. CI záměrně používá pouze placeholder veřejných proměnných; produkční tajné údaje nepoužívá. Denní monitor kontroluje pouze HTTP dostupnost, nikoli úspěšné zápisy do DB nebo lidské Turnstile ověření.

- Při selhání CI, denního monitoru nebo zálohování automatizace vytvoří či aktualizuje GitHub issue s odkazem na běh; nejde o automatickou opravu ani e-mailovou/SMS notifikaci.

- Automatizace vytvořila pull request [#11 — přidání package-lock.json](https://github.com/kristianstipak-gif/mini-crm-001/pull/11). Před sloučením zkontrolovat změny a CI; nic se neslučuje automaticky.
