# Mini CRM 001 — návod pro uživatele

**Produkční aplikace:** https://mini-crm-001.vercel.app/  
**Správce:** Lukáš Huk · huklukas@seznam.cz

## 1. Přihlášení

1. Otevřete produkční adresu a přejděte do přihlašovací části administrace.
2. Přihlaste se vlastním e-mailem a heslem.
3. Každý pracovník má používat vlastní účet. Hesla nesdílejte.
4. Pokud se nemůžete přihlásit, kontaktujte správce. Nikdy neposílejte heslo e-mailem ani do chatu.

## 2. Základní práce s poptávkami

- V administraci zobrazte evidované poptávky a zákazníky.
- U každé poptávky kontrolujte jméno, e-mail, službu, popis a aktuální stav.
- Stav poptávky vybírejte podle skutečného průběhu: Nová poptávka, Kontaktován, Nabídka odeslána, Přijato, Dokončeno nebo Zamítnuto.
- Změny ukládejte a po úpravách ověřte, že se zobrazily správně.
- Při zamítnutí zaznamenejte důvod, pokud je znám.

## 3. Obchodní údaje zakázky

V modulu **Zakázky** vyberte poptávku a doplňte podle potřeby:
- odhadovanou hodnotu a měnu (CZK, EUR, USD nebo GBP),
- očekávané datum uzavření,
- termín dalšího kontaktu,
- zdroj poptávky a štítky,
- důvod zamítnutí.

Součty v různých měnách se nesčítají do jedné částky.

## 4. Úkoly a připomínky

V modulu **Úkoly** může manažer nebo administrátor založit úkol, navázat jej na poptávku, určit termín a prioritu a případně jej přiřadit uživateli. Stav úkolu lze měnit na Otevřeno, Probíhá, Hotovo nebo Zrušeno. U úkolu s termínem lze stáhnout soubor kalendáře (.ics).

## 5. Historie komunikace

V modulu **Komunikace** vyberte poptávku, typ komunikace (poznámka, telefonát, e-mail, schůzka, SMS nebo jiné), směr a zapište obsah. Záznam ukládejte věcně a bez zbytečných citlivých údajů.

## 6. Cenové nabídky

V modulu **Nabídky** založte nabídku k vybrané poptávce, zadejte cenu, měnu, platnost a poznámku. Nabídku lze vytisknout nebo uložit jako PDF. Její stav udržujte aktuální (Koncept, Odesláno, Přijato, Zamítnuto nebo Vypršelo). Vygenerovaný dokument je podklad; konečné obchodní podmínky potvrďte samostatnou dohodou.

## 7. Přílohy

Manažeři a administrátoři mohou v modulu **Přílohy** přidávat soubory k vybrané zakázce. Limit jednoho souboru je 10 MB. Úložiště je neveřejné; odkaz pro otevření souboru je časově omezený. Nahrávejte pouze dokumenty potřebné pro danou zakázku.

## 8. Import a export dat

- CSV import je dostupný manažerům a administrátorům. Povinné sloupce jsou Jméno, E-mail, Služba a Popis. Podporován je oddělovač čárka nebo středník a maximálně 500 řádků na jeden import.
- Po výběru souboru nejprve zkontrolujte náhled a případná upozornění na duplicitní e-maily. Data se uloží až po potvrzení importu.
- Před hromadným importem si připravte kopii zdrojového souboru a ověřte správnost údajů.
- CSV export používejte pro pracovní přehled nebo zálohu dat podle interních pravidel. Exportované soubory mohou obsahovat osobní údaje; uchovávejte je zabezpečeně a neposílejte nepovolaným osobám.

## 9. Přehledy, tým a historie změn

- **Přehledy** zobrazují počty poptávek podle stavu, zdroje, úspěšnost uzavření, termíny kontaktů a úkoly po termínu.
- **Tým a role** může spravovat pouze administrátor. Nový účet se nejprve vytvoří v Supabase Auth a následně mu administrátor nastaví odpovídající roli.
- **Historie změn** zobrazuje zaznamenané události v CRM; nejde o úplný audit všech činností poskytovatelů infrastruktury.

## 10. Role a oprávnění

- Administrátor: správa CRM, uživatelů a rolí.
- Manažer: obchodní moduly, nabídky, import a přílohy; bez správy rolí.
- Pracovník: omezený přístup podle přidělených oprávnění.
- Uživatel bez přístupu: nemá mít přístup do CRM.

Skutečný rozsah přístupu vždy určuje databázové zabezpečení (RLS), nikoli pouze skrytí položek v rozhraní.

## 11. Bezpečnostní pravidla

- Používejte vlastní účet a silné jedinečné heslo.
- Zapněte MFA, jakmile bude bezpečně nastaveno pro administrátorské účty.
- Po práci se odhlaste na sdíleném zařízení.
- Nesdílejte hesla, API klíče, databázové connection stringy ani exporty se zákaznickými údaji.
- Při podezření na neoprávněný přístup ihned kontaktujte správce a postupujte podle dokumentu PROVOZNI-POSTUPY.md.

## 12. Známá provozní omezení

- Automatické e-mailové notifikace a AI odpovědi nejsou součástí aktuální verze.
- Plná automatizovaná E2E testovací sada není k dispozici.
- Skutečné lidské odeslání veřejné poptávky přes Turnstile je nutné ještě ověřit na běžném zařízení.
- Databázové zálohování není aktivně potvrzené, dokud správce nenastaví GitHub secret `SUPABASE_DB_URL`, neproběhne export a neověří se artifact.
- Produkční historie obsahuje 15 migrací, ale repozitář zatím neobsahuje kompletní 1:1 migrační ledger. Na produkci proto nespouštějte `supabase db push` ani automatické přehrání migrací, dokud nebude historie sjednocena.
- Tento návod popisuje ovládání aplikace; není právním stanoviskem ani potvrzením souladu s GDPR.
