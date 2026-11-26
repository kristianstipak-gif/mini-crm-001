# Návrh záznamu o činnosti zpracování — Mini CRM 001

Vyplňte a potvrďte skutečným správcem. Jde o pracovní šablonu, nikoli automaticky hotový záznam podle čl. 30 GDPR.

| Pole | Návrh / hodnota k ověření |
|---|---|
| Správce | Lukáš Huk (OSVČ), IČO 74978578; Teplická 27/29, 405 02 Děčín IV-Podmokly (Děčín 2) (aktuální adresa potvrzena správcem). Kontakt: kristianstipak@gmail.com; písemně také na uvedenou adresu. |
| Název činnosti | Přijímání a správa obchodních poptávek |
| Účely | Přijetí a vyřízení poptávky, komunikace, příprava nabídky, navazující smluvní vztah |
| Kategorie subjektů | Zájemci o službu, zákazníci, kontaktní osoby firem |
| Kategorie údajů | Identifikační a kontaktní údaje, firma, popis poptávky, historie komunikace, technické logy a bezpečnostní signály Turnstile; v rate limit tabulce pouze hash e-mailu |
| Příjemci | Oprávnění pracovníci správce; Supabase (databáze/autentizace); Vercel (hosting); Cloudflare (Turnstile anti-bot ověření); orgány veřejné moci podle zákona |
| Předání mimo EHP | Nutno ověřit podle aktuálních DPA, subdodavatelů a konfigurace dodavatelů |
| Lhůty výmazu | Neuzavřené poptávky: 12 měsíců od poslední komunikace zaznamenané tlačítkem „Kontakt“; není-li komunikace zaznamenána, od vytvoření poptávky. Denní automatické mazání v Supabase Cron. Smluvní a účetní dokumenty dle příslušných zákonných lhůt. |
| Bezpečnostní opatření | Supabase Auth, RLS, omezení admin rolí, Cloudflare Turnstile se serverovým ověřením, limit 3 odeslání / 15 min / e-mail, řízení přístupů a incident response — ověřit aktuální stav |

## Kontrolní poznámky
1. Záznam musí odpovídat skutečné činnosti správce, ne pouze technickým možnostem aplikace.
2. Pokud se aplikace používá pro více klientů, zpracování a role se mohou lišit podle smluvního nastavení.
3. Správce musí určit, zda se na něj vztahuje výjimka pro organizace s méně než 250 zaměstnanci; výjimka se neuplatní automaticky ve všech případech.
4. Zpracovatelské smlouvy s dodavateli a evidence incidentů se vedou odděleně.


## Dodatek — provozní retenční stav (26. 11. 2026)

- Neuzavřené poptávky: databázová úloha maže záznamy po 12 měsících od poslední komunikace zaznamenané administrátorem; pokud komunikace zaznamenána není, počítá se lhůta od vytvoření poptávky.
- Přijaté a dokončené poptávky / zákazníci: automatické mazání není zapnuté. Správce musí určit a písemně schválit retenční dobu s ohledem na smluvní, reklamační, daňové a účetní povinnosti. Do té doby se tato data nemažou automaticky.
- Záznam kontaktu administrátorem aktualizuje datum, od kterého se počítá retenční lhůta u neuzavřených poptávek.
- Automatická záloha databáze: připravený GitHub Actions workflow čeká na bezpečné nastavení repository secret `SUPABASE_DB_URL` a první úspěšný běh. Do té doby není automatické zálohování potvrzeno.
- Přístup k administraci: vlastník aplikace potvrdil, že přihlášení i administrace fungují. MFA zatím není aktivní a musí být zapnuto samostatně v účtu Supabase.
- Veřejný formulář: server odmítl testovací neplatný Turnstile token. Kompletní odeslání s úspěšným lidským CAPTCHA ověřením ještě musí být provedeno kontrolovaným testem.
