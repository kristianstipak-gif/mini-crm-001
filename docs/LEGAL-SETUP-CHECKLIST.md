# Mini CRM 001 — právní a GDPR checklist před ostrým provozem

Interní provozní dokument. Nezveřejňovat návštěvníkům webu. Nejde o právní stanovisko ani náhradu individuální kontroly advokátem nebo pověřencem.

## A. Identifikace správce — blokuje ostré spuštění
- [ ] Potvrzeno podle dodaného IČO: Lukáš Huk, OSVČ.
- [ ] IČO 74978578; sídlo / místo podnikání ještě ověřit a potvrdit (veřejné agregátory zobrazují rozdílné adresní údaje).
- [ ] Doplnit funkční e-mail pro GDPR žádosti a běžný kontakt.
- [ ] Potvrdit, zda je správcem firma, podnikatel nebo jiná osoba.
- [ ] Pokud aplikaci provozuje dodavatel pro jinou firmu, smluvně určit role správce a zpracovatele.

## B. Zpracování a retenční pravidla
- [ ] Potvrdit účely a právní základy pro B2C i B2B kontakty.
- [ ] Stanovit konkrétní retenční lhůtu pro neuzavřené poptávky.
- [ ] Stanovit pravidla pro zákaznická data po uzavření smlouvy a účetní doklady.
- [ ] Nastavit pravidelnou kontrolu a mazání/anonymizaci. Aplikace zatím nemá automatickou retenční úlohu.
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
- [ ] Zapnout MFA pro administrátorské účty a poskytovatele infrastruktury.
- [ ] Zapnout ochranu proti uniklým heslům v Supabase Auth, pokud je dostupná.
- [ ] Doplnit CAPTCHA / Turnstile nebo odpovídající ochranu proti spamu a rate limiting.
- [ ] Pravidelně kontrolovat Supabase Security Advisors a Vercel bezpečnostní logy.
- [ ] Zkontrolovat zálohy a prakticky otestovat obnovu.
- [ ] Zajistit zásadu nejnižších oprávnění a pravidelnou revizi přístupů.
- [ ] Nepoužívat reálné zákaznické údaje v testovacím prostředí bez odpovídajícího důvodu.

## E. Cookies a webové technologie
- [ ] Po nasazení provést audit cookies a localStorage/sessionStorage v anonymním okně i po přihlášení.
- [ ] Zkontrolovat síťové požadavky třetích stran a HTTP response cookies.
- [ ] Pokud se přidá analytika/reklama, zablokovat její načítání do udělení souhlasu.
- [ ] Zajistit stejně snadné odmítnutí jako přijetí a možnost odvolat souhlas.
- [ ] Udržovat seznam názvů, účelů, dodavatelů a životnosti všech cookies/technologií.
- [ ] Po přidání nového nástroje aktualizovat zásady a cookie dokument.

## F. Dokumenty na webu
- [ ] Doplnit a schválit /ochrana-osobnich-udaju.
- [ ] Ověřit /cookies proti skutečnému technickému auditu.
- [ ] Doplnit a schválit /podminky.
- [ ] Zkontrolovat, že odkazy jsou viditelné na všech veřejných stránkách.
- [ ] Zkontrolovat, že text u formuláře je informační sdělení, nikoli marketingový souhlas.

## Aktuální stav aplikace
- Veřejný formulář shromažďuje jméno, společnost, e-mail, telefon, typ služby a popis.
- Admin přístup je chráněn Supabase Auth a RLS.
- Supabase projekt je v regionu EU West (Irsko).
- Hosting je na Vercel; konkrétní datové lokace je nutné ověřit podle aktuální konfigurace.
- Analytické a marketingové integrace nejsou v kódu aplikace záměrně zapojeny.
- CAPTCHA/rate limiting a automatické retenční mazání zatím nejsou implementovány.
- Právní stránky obsahují označená pole [DOPLNIT], dokud správce nepotvrdí skutečné údaje.
