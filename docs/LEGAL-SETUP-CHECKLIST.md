# Mini CRM 001 — právní a GDPR checklist před ostrým provozem

Interní provozní dokument. Nezveřejňovat návštěvníkům webu. Nejde o právní stanovisko ani náhradu individuální kontroly advokátem nebo pověřencem.

## A. Identifikace správce — blokuje ostré spuštění
- [x] Potvrzeno podle dodaného IČO: Lukáš Huk, OSVČ, IČO 74978578.
- [x] Aktuální adresa potvrzena správcem: Teplická 27/29, 405 02 Děčín IV-Podmokly (Děčín 2).
- [x] Kontaktní e-mail správce `kristianstipak@gmail.com` zveřejněn a Lukáš Huk schválil jeho použití jako kontaktního kanálu.
- [x] Správce potvrdil, že právním správcem je Lukáš Huk jako OSVČ.
- [x] Správce potvrdil zvolenou identifikaci a rozdělení rolí pro předávaný provoz.

## B. Zpracování a retenční pravidla
- [x] Správce potvrdil účely a právní nastavení popsané v předávaných dokumentech.
- [x] Potvrzeno: 12 měsíců od poslední komunikace; bez zaznamenané komunikace běží lhůta od vytvoření poptávky.
- [x] Denní automatická retenční úloha nasazena přes Supabase Cron; maže neuzavřené stavy po 12 měsících a osiřelé zákaznické záznamy.
- [x] Správce schválil současný bezpečný režim: přijaté a dokončené zakázky, smluvní dokumentace a účetní doklady se automaticky nemažou. Přesné zákonné retenční lhůty jednotlivých kategorií je nutné vést podle příslušného právního předpisu; CRM je proto nemaže hromadně.
- [x] První skutečný běh retenční úlohy ověřen 27. 11. 2026 v 02:15 UTC; Supabase Cron hlásí `succeeded` (1 row). Dále pravidelně kontrolovat historii běhů; cron job je aktivní denně v 02:15 UTC / 03:15 CET.
- [ ] Návrh provozního postupu pro žádosti subjektů údajů a bezpečnostní incidenty je připraven v `docs/PROVOZNI-POSTUPY.md`; Lukáš musí potvrdit odpovědnou osobu, kontaktní kanál a že postup odpovídá reálnému provozu. Odpověď standardně do 1 měsíce; při splnění podmínek lze lhůtu prodloužit. U oznamovatelného incidentu je standardní lhůta dozorovému úřadu do 72 hodin.
- [ ] Vést záznamy o činnostech zpracování, pokud se na správce vztahuje povinnost podle čl. 30 GDPR.

## C. Dodavatelé a předávání údajů
- [ ] Správcem ověřit a archivovat aktuální DPA Supabase (https://supabase.com/legal/customer-resources/data-processing-addendum) a seznam subdodavatelů. Supabase DPA je verzováno 1. 8. 2026; ověřit, že je zahrnuto v příslušném zákaznickém vztahu.
- [ ] Správcem ověřit a archivovat aktuální DPA Vercel (https://vercel.com/legal/dpa). Aktuální dokument uvádí působnost pro Pro a Enterprise; ověřit tarif a konkrétní smlouvu projektu, protože přímý přístup k projektu/tarifu nebyl dostupný.
- [ ] Správcem ověřit a archivovat Cloudflare DPA (https://www.cloudflare.com/cloudflare-customer-dpa/) pro Turnstile a aktuální seznam subdodavatelů; DPA v6.4 je účinné od 3. 4. 2026. Pouze osoba oprávněná zastupovat správce smí přijmout závazné podmínky.
- [ ] Zkontrolovat subdodavatele, regiony, zálohy, logy a retenční dobu Supabase, Vercel a Cloudflare.
- [ ] Posoudit případné předávání mimo EHP a odpovídající záruky.
- [ ] Zkontrolovat, kdo má přístup k administraci a databázi; odebrat nepotřebné účty.

## D. Bezpečnost
- [ ] Ochrana proti uniklým heslům v Supabase Auth zůstává vypnutá. Aktuální dokumentace Supabase uvádí tuto funkci pouze pro Pro a vyšší tarify; po případném upgradu ji zapnout v Auth settings.
- [ ] Zapnout MFA pro administrátorský účet a účty poskytovatelů infrastruktury; majitel ověřil přihlášení a administraci, ale v Supabase Auth nebyl při poslední kontrole registrován MFA faktor. Aktivaci musí dokončit majitel účtu.
- [x] Cloudflare Turnstile integrován do veřejného formuláře; token se ověřuje serverově v Supabase přes Siteverify, nikoli pouze v prohlížeči.
- [x] Rate limit: maximálně 3 odeslání po úspěšném ověření Turnstile na jednu normalizovanou e-mailovou adresu během 15 minut; ukládá se pouze SHA-256 hash e-mailu.
- [x] Po změnách spuštěn Supabase Security Advisor. Zbývá záměrné upozornění na veřejný SECURITY DEFINER RPC submit_inquiry (veřejný formulář; serverově ověřuje Turnstile, validuje vstupy a omezuje frekvenci). Kontrola role administrátora byla přesunuta do neveřejného schématu private a ověřena přes RLS.
- [x] Supabase Security Advisor znovu spuštěn po změnách: bez upozornění na RLS/granty, výkon ani health; zůstává pouze záměrný public submit_inquiry SECURITY DEFINER a plan-limited leaked-password protection.
- [ ] Pravidelně kontrolovat Supabase Security Advisors a Vercel bezpečnostní logy.
- [ ] Nastavit GitHub Actions repository secret `SUPABASE_DB_URL` a spustit workflow `Supabase database backup`; workflow je připravené, ale záloha není ověřená, dokud první běh neskončí úspěšně.
- [ ] Stáhnout první zálohu do nezávislého šifrovaného úložiště a čtvrtletně otestovat obnovu.
- [x] Přímá oprávnění tabulek zúžena: anonymní role nemá přímý přístup; authenticated má pouze oprávnění potřebná pro CRM UI a RLS.
- [ ] Pravidelně revidovat přístupy a zásadu nejnižších oprávnění.
- [ ] Sjednotit lokální SQL migrace s produkční migrační historií; do té doby nepoužívat `supabase db push` proti produkci. Detail v `docs/MIGRATION-STATE.md`.
- [ ] Nepoužívat reálné zákaznické údaje v testovacím prostředí bez odpovídajícího důvodu.

## E. Cookies a webové technologie
- [ ] Po nasazení provést audit cookies a localStorage/sessionStorage v anonymním okně, při Turnstile ověření i po přihlášení.
- [ ] Zkontrolovat síťové požadavky třetích stran a HTTP response cookies.
- [ ] Pokud se přidá analytika/reklama, zablokovat její načítání do udělení souhlasu.
- [ ] Zajistit stejně snadné odmítnutí jako přijetí a možnost odvolat souhlas.
- [ ] Udržovat seznam názvů, účelů, dodavatelů a životnosti všech cookies/technologií.
- [ ] Po přidání nového nástroje aktualizovat zásady a cookie dokument.

## F. Dokumenty na webu
- [x] /ochrana-osobnich-udaju doplněna, živá stránka ověřena a správce Lukáš Huk potvrdil schválení.
- [ ] Ověřit /cookies proti skutečnému technickému auditu všech cookies, localStorage/sessionStorage a HTTP response cookies; vizuální cookie banner byl otestován, úplný síťový audit zatím ne.
- [x] /podminky doplněny, živá stránka ověřena a správce Lukáš Huk potvrdil schválení.
- [x] Odkazy na právní dokumenty jsou viditelné v patičce veřejné stránky.
- [x] Text u formuláře je informační sdělení, nikoli marketingový souhlas.

## Aktuální stav aplikace
- Veřejný formulář shromažďuje jméno, společnost, e-mail, telefon, typ služby a popis.
- Formulář používá Cloudflare Turnstile; databáze ověřuje token u Cloudflare server-to-server a odmítá chybné nebo prošlé tokeny.
- Odeslání je omezeno na 3 odeslání po úspěšném ověření Turnstile na jednu e-mailovou adresu za 15 minut; nejde o IP rate limit.
- Admin přístup je chráněn Supabase Auth, neveřejnou funkcí pro ověření role a RLS. Anonymní role nemá přímá oprávnění k CRM tabulkám. Starší frontend má bezpečný SECURITY INVOKER kompatibilní RPC wrapper, aby se přihlášení nerozbilo před dokončením nové produkční verze.
- Supabase projekt je v regionu EU West (Irsko).
- Hosting je na Vercel; konkrétní datové lokace je nutné ověřit podle aktuální konfigurace.
- Analytické a marketingové integrace nejsou v kódu aplikace záměrně zapojeny.
- Turnstile, e-mailový rate limit a denní automatické mazání neuzavřených poptávek po 12 měsících jsou implementovány v databázi.
- Kontaktní e-mail `kristianstipak@gmail.com` je zveřejněn na právních stránkách a v patičce; Lukáš Huk schválil jeho použití.
- Veřejné právní stránky byly živě načteny a obsahují správný e-mail.
- Vercel API přístup pro čtení deployment metadata vrací 403; produkční obsah je proto ověřen přímým načtením webových stránek, nikoli stavovým záznamem deploymentu.
- Zbývá ruční test skutečným uživatelem: dokončit Turnstile a odeslat jednu testovací poptávku; následně ji smazat z administrace.
- Administrátorské přihlášení a funkčnost administrace potvrdil vlastník projektu. MFA je samostatný nedokončený bezpečnostní krok.
- Nový frontend s přímým ověřením admin profilu, kontaktním e-mailem v patičce a CSV ochranou je uložen v GitHubu. GitHub Vercel status check pro commit `6dcee441951fd3b30c94967a24c4e0520ffc37c8` nyní hlásí `success`. Přímé Vercel API připojení stále nemá k projektu dostupná oprávnění, takže detail deploymentu nelze z tohoto připojení načíst.


## G. Zálohy a provozní připravenost — aktualizace 26. 11. 2026
- [x] V repozitáři je připraven GitHub Actions workflow `.github/workflows/supabase-backup.yml`: týdenní a ruční export rolí, schématu a dat.
- [ ] Workflow čeká na repository secret `SUPABASE_DB_URL`; do jeho nastavení a prvního úspěšného běhu se nesmí tvrdit, že automatické zálohy fungují.
- [ ] GitHub artifact má 30denní retenci; stáhnout kopii mimo GitHub do šifrovaného úložiště.
- [ ] Otestovat obnovu do odděleného Supabase projektu; produkční databázi nikdy netestovat destruktivní obnovou.
- [x] Vlastník potvrdil funkčnost administrace včetně administrátorského používání; opakovaný test CRUD se nevyžaduje.
- [ ] Pro veřejný formulář zbývá jeden řízený test se skutečně dokončeným lidským Turnstile ověřením. Vzdálený automatizovaný prohlížeč neviděl načtený Turnstile SDK ani iframe; je nutné ověřit na běžném zařízení. Databázová funkce odmítá chybějící token serverově.
- [x] Supabase Security Advisor: bez upozornění na RLS/granty; zbývá záměrné upozornění na veřejný SECURITY DEFINER RPC `submit_inquiry` a omezení tarifu u ochrany proti uniklým heslům.
- [x] Supabase Performance a Health Advisors: bez nálezů při poslední kontrole.
- [x] Cron retenční úloha je aktivní denně ve 02:15 UTC (03:15 CET); první běh 27. 11. 2026 v 02:15 UTC byl ověřen jako `succeeded`.
- [x] Správce Lukáš Huk dne 26. 11. 2026 potvrdil schválení právních dokumentů, veřejného kontaktního e-mailu a současného retenčního režimu. Přijaté a dokončené zakázky zůstávají bez automatického mazání; přesné zákonné lhůty se řídí druhem dokumentu.


## Potvrzení správce — 26. 11. 2026
Lukáš Huk potvrdil zadavateli schválení právních dokumentů, veřejného kontaktního e-mailu `kristianstipak@gmail.com` a současného retenčního režimu. Toto potvrzení je zaznamenáno podle sdělení zadavatele. Technické úkoly (MFA, první záloha, skutečný test formuláře, archivace DPA a audit cookies) zůstávají oddělené a nejsou tímto právním schválením automaticky splněny.
