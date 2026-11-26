# Mini CRM 001 — právní a GDPR checklist před ostrým provozem

Interní provozní dokument. Nezveřejňovat návštěvníkům webu. Nejde o právní stanovisko ani náhradu individuální kontroly advokátem nebo pověřencem.

## A. Identifikace správce — blokuje ostré spuštění
- [x] Potvrzeno podle dodaného IČO: Lukáš Huk, OSVČ, IČO 74978578.
- [x] Aktuální adresa potvrzena správcem: Teplická 27/29, 405 02 Děčín IV-Podmokly (Děčín 2).
- [x] Kontaktní e-mail správce doplněn podle potvrzení zadavatele: kristianstipak@gmail.com. Před zveřejněním ověřit, že schránku skutečně spravuje správce a že je vhodná pro žádosti subjektů údajů.
- [ ] Potvrdit, zda je správcem firma, podnikatel nebo jiná osoba.
- [ ] Pokud aplikaci provozuje dodavatel pro jinou firmu, smluvně určit role správce a zpracovatele.

## B. Zpracování a retenční pravidla
- [ ] Potvrdit účely a právní základy pro B2C i B2B kontakty.
- [x] Potvrzeno: 12 měsíců od poslední komunikace; bez zaznamenané komunikace běží lhůta od vytvoření poptávky.
- [x] Denní automatická retenční úloha nasazena přes Supabase Cron; maže neuzavřené stavy po 12 měsících a osiřelé zákaznické záznamy.
- [ ] Stanovit pravidla pro zákaznická data po uzavření smlouvy a účetní doklady.
- [ ] Pravidelně ověřovat historii běhů retenční úlohy a soulad skutečné praxe s retenčním plánem.
- [ ] Vytvořit proces pro žádosti subjektů údajů; odpověď standardně do 1 měsíce.
- [ ] Vytvořit postup pro incidenty a posouzení oznamovací povinnosti; případné oznámení dozorovému úřadu do 72 hodin, pokud jsou splněny podmínky GDPR.
- [ ] Vést záznamy o činnostech zpracování, pokud se na správce vztahuje povinnost podle čl. 30 GDPR.

## C. Dodavatelé a předávání údajů
- [ ] Zkontrolovat a archivovat DPA / zpracovatelské podmínky Supabase.
- [ ] Zkontrolovat a archivovat DPA / zpracovatelské podmínky Vercel.
- [ ] Zkontrolovat subdodavatele, regiony, zálohy, logy a retenční dobu.
- [ ] Posoudit případné předávání mimo EHP a odpovídající záruky.
- [ ] Zkontrolovat, kdo má přístup k administraci a databázi; odebrat nepotřebné účty.

## D. Bezpečnost
- [ ] Ochrana proti uniklým heslům v Supabase Auth zůstává vypnutá. Aktuální dokumentace Supabase uvádí tuto funkci pouze pro Pro a vyšší tarify; po případném upgradu ji zapnout v Auth settings.
- [ ] Zapnout MFA pro administrátorský účet a účty poskytovatelů infrastruktury; vyžaduje osobní dokončení registrace druhého faktoru.
- [x] Cloudflare Turnstile integrován do veřejného formuláře; token se ověřuje serverově v Supabase přes Siteverify, nikoli pouze v prohlížeči.
- [x] Rate limit: maximálně 3 odeslání po úspěšném ověření Turnstile na jednu normalizovanou e-mailovou adresu během 15 minut; ukládá se pouze SHA-256 hash e-mailu.
- [x] Po změnách spuštěn Supabase Security Advisor. Zbývá záměrné upozornění na veřejný SECURITY DEFINER RPC submit_inquiry (veřejný formulář; serverově ověřuje Turnstile, validuje vstupy a omezuje frekvenci). Kontrola role administrátora byla přesunuta do neveřejného schématu private a ověřena přes RLS.
- [x] Supabase Security Advisor znovu spuštěn po změnách: bez upozornění na RLS/granty, výkon ani health; zůstává pouze záměrný public submit_inquiry SECURITY DEFINER a plan-limited leaked-password protection.
- [ ] Pravidelně kontrolovat Supabase Security Advisors a Vercel bezpečnostní logy.
- [ ] Zkontrolovat zálohy a prakticky otestovat obnovu.
- [x] Přímá oprávnění tabulek zúžena: anonymní role nemá přímý přístup; authenticated má pouze oprávnění potřebná pro CRM UI a RLS.
- [ ] Pravidelně revidovat přístupy a zásadu nejnižších oprávnění.
- [ ] Nepoužívat reálné zákaznické údaje v testovacím prostředí bez odpovídajícího důvodu.

## E. Cookies a webové technologie
- [ ] Po nasazení provést audit cookies a localStorage/sessionStorage v anonymním okně, při Turnstile ověření i po přihlášení.
- [ ] Zkontrolovat síťové požadavky třetích stran a HTTP response cookies.
- [ ] Pokud se přidá analytika/reklama, zablokovat její načítání do udělení souhlasu.
- [ ] Zajistit stejně snadné odmítnutí jako přijetí a možnost odvolat souhlas.
- [ ] Udržovat seznam názvů, účelů, dodavatelů a životnosti všech cookies/technologií.
- [ ] Po přidání nového nástroje aktualizovat zásady a cookie dokument.

## F. Dokumenty na webu
- [x] /ochrana-osobnich-udaju doplněna a živá stránka ověřena; právní obsah musí ještě schválit správce.
- [ ] Ověřit /cookies proti skutečnému technickému auditu (cookies/HTTP storage nebyly fyzicky auditovány v anonymním prohlížeči).
- [x] /podminky doplněny a živá stránka ověřena; právní obsah musí ještě schválit správce.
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
- Kontaktní e-mail kristianstipak@gmail.com je zveřejněn na právních stránkách a v patičce; zadavatel potvrdil jeho použití. Správce musí potvrdit, že je to jeho schválený kontaktní kanál a že je schopen žádosti vyřizovat.
- Veřejné právní stránky byly živě načteny a obsahují správný e-mail.
- Vercel API přístup pro čtení deployment metadata vrací 403; produkční obsah je proto ověřen přímým načtením webových stránek, nikoli stavovým záznamem deploymentu.
- Zbývá ruční test skutečným uživatelem: dokončit Turnstile a odeslat jednu testovací poptávku; následně ji smazat z administrace.
- Zbývá ruční ověření administrátorského přihlášení a MFA; přístupové údaje ani druhý faktor nebyly v této relaci použity.
- Nový frontend s přímým ověřením admin profilu a kontaktním e-mailem v patičce je uložen v GitHubu. GitHub hlásí Vercel check jako pending; aktuální Vercel připojení nemá k projektu mini-crm-001 přístup (v seznamu týmových projektů je pouze jarvis-ai-factory, původní ID projektu vrací 404 a pokus o deployment 403). Produkční nasazení proto nelze z tohoto připojení potvrdit ani ručně spustit.
