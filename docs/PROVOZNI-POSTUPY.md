# Mini CRM 001 — provozní postupy pro správce

**Stav:** pracovní provozní šablona k potvrzení Lukášem Hukem.  
**Účel:** sjednotit postup při žádostech osob, bezpečnostních incidentech, přístupech a pravidelných kontrolách.  
**Upozornění:** tento dokument není právní stanovisko. Správce musí ověřit, že postup odpovídá jeho skutečnému zpracování a právním povinnostem.

## 1. Žádost osoby o její údaje

**Kontaktní kanál:** kristianstipak@gmail.com nebo písemně na adresu správce uvedenou v zásadách ochrany osobních údajů.

1. Zaznamenat datum přijetí žádosti, požadovaný úkon a osobu, která žádost vyřizuje.
2. Přiměřeně ověřit totožnost žadatele. Nevyžadovat více údajů, než je nutné; neposílat kopie osobních dokladů, pokud to není nezbytné.
3. Určit, zda jde o přístup, opravu, výmaz, omezení, přenositelnost nebo námitku.
4. Vyhledat relevantní údaje v CRM a souvisejících systémech. Před výmazem posoudit, zda některé údaje musí být uchovány podle smluvních, účetních, daňových nebo jiných zákonných povinností.
5. Odpovědět bez zbytečného odkladu, zpravidla do jednoho měsíce od obdržení žádosti. Je-li žádost složitá nebo je jich více, lze za podmínek GDPR lhůtu prodloužit až o další dva měsíce; žadatele je nutné informovat v první měsíční lhůtě a sdělit důvod.
6. Zaznamenat výsledek, datum odpovědi a případné důvody, proč nebylo možné žádosti zcela vyhovět.

**Evidence žádostí:** uchovávat jen minimum údajů potřebných k doložení vyřízení; nepřidávat citlivé údaje do běžných poznámek CRM.

## 2. Bezpečnostní incident a porušení zabezpečení osobních údajů

1. Každý pracovník ihned informuje Lukáše Huka jako správce. Nepokouší se incident skrývat ani mazat stopy.
2. Zajistit účet nebo zařízení, změnit kompromitované přihlašovací údaje a odebrat podezřelé relace, pokud je to bezpečné a možné.
3. Zachovat relevantní logy, časové údaje a popis události. Zaznamenat, co se stalo, kdy, jaké systémy a kategorie údajů mohly být dotčeny a jaká opatření byla přijata.
4. Správce posoudí, zda jde o porušení zabezpečení osobních údajů, jaká je pravděpodobnost a závažnost rizika pro osoby a zda je nutné oznámení dozorovému úřadu nebo informování dotčených osob.
5. Pokud GDPR vyžaduje oznámení dozorovému úřadu, standardní lhůta je bez zbytečného odkladu a pokud možno do 72 hodin od okamžiku, kdy se správce o porušení dozvěděl. Při vysokém riziku se bez zbytečného odkladu informují také dotčené osoby, pokud neplatí zákonná výjimka.
6. Každý incident a rozhodnutí (včetně rozhodnutí nic neoznamovat) zaznamenat.

**Nouzové minimum:** okamžitě zabezpečit přístup, zachovat důkazy a kontaktovat správce. Právní posouzení a oznamovací povinnosti rozhoduje správce.

## 3. Přístupy a účty

- Každá osoba používá vlastní účet; nesdílet administrátorské heslo.
- Zapnout MFA na Supabase, GitHubu, Vercelu a Cloudflare, pokud je dostupné.
- Přístup k produkční databázi a administraci udělit pouze osobám, které jej potřebují.
- Při ukončení spolupráce odebrat přístup a zneplatnit relace/klíče, které osoba znala.
- Přístupová práva zkontrolovat nejméně jednou za čtvrtletí a po každé změně týmu.
- Nikdy neposílat databázové connection stringy, service-role klíče, tokeny ani hesla e-mailem nebo do chatu.

## 4. Zálohy a obnova

- GitHub Actions workflow `.github/workflows/supabase-backup.yml` je připravené; automatické zálohy nejsou potvrzené, dokud není nastaven secret `SUPABASE_DB_URL` a alespoň jeden běh úspěšný.
- Po úspěšném běhu ověřit, že artifact obsahuje `roles.sql`, `schema.sql` a `data.sql`.
- Artifact v GitHubu má retenci 30 dní. Jednu kopii stáhnout do nezávislého šifrovaného úložiště s omezeným přístupem.
- Nejméně jednou za čtvrtletí provést test obnovy do oddělené databáze. Nikdy netestovat destruktivní obnovu na produkci.
- Obnova produkce vyžaduje předchozí export aktuálního stavu, souhlas správce a ověření dat po obnově.

## 5. Retence a testovací poptávka

- Neuzavřené poptávky ve stavech `new`, `contacted`, `offer_sent` a `rejected` se mažou po 12 měsících od poslední zaznamenané komunikace; bez zaznamenaného kontaktu od vytvoření poptávky.
- Přijaté/dokončené zakázky, smluvní a účetní dokumenty se automaticky nemažou. Správce musí určit retenční lhůtu podle kategorie dokumentu a příslušných právních povinností.
- Po prvním úspěšném lidském ověření Turnstile odeslat jednu testovací poptávku, ověřit ji v administraci a následně ji odstranit. Nepoužívat skutečné údaje zákazníka.

## 6. Pravidelná kontrola (měsíčně / čtvrtletně)

- Měsíčně: zkontrolovat běhy retenční úlohy Supabase Cron a stav GitHub Actions záloh.
- Čtvrtletně: zkontrolovat přístupy a MFA, ověřit kopii zálohy a provést test obnovy do odděleného prostředí.
- Při změně dodavatele nebo nastavení: znovu prověřit DPA, subdodavatele, datové lokace a případné předávání mimo EHP.
- Po změně webu: znovu zkontrolovat cookies, localStorage, sessionStorage, HTTP cookies a síťové požadavky třetích stran.

## 7. Potvrzení správce

Lukáš Huk by měl potvrdit, že:
- kontaktní kanál pro žádosti osob je funkční a pravidelně kontrolovaný;
- je určena osoba odpovědná za žádosti a incidenty;
- postupy odpovídají skutečnému provozu CRM;
- retenční lhůty pro uzavřené zakázky a dokumenty jsou určeny samostatně.

**Schválení:** ____________________  
**Datum:** ____________________
