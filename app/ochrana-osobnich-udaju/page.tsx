import Link from "next/link";
export const metadata = { title: "Ochrana osobních údajů | Mini CRM 001", description: "Informace o zpracování osobních údajů podle GDPR." };
export default function PrivacyPage() {
return <main className="legalShell">
<Link className="legalBack" href="/">← Zpět na Mini CRM 001</Link>
<p className="eyebrow">PRÁVNÍ INFORMACE / GDPR</p><h1>Ochrana osobních údajů</h1>
<p className="legalLead">Informace o tom, kdo a proč zpracovává údaje odeslané prostřednictvím poptávkového formuláře.</p>
<div className="legalNotice"><strong>INFORMACE K DOKUMENTU</strong><br/>Identifikační údaje a retenční návrh byly doplněny podle potvrzení zadavatele. Ve veřejných registrech se však objevují rozdílné adresy; správce musí před ostrým použitím ověřit, že níže uvedená adresa odpovídá aktuálnímu místu podnikání. Kontaktní e-mail se nepodařilo ve veřejných zdrojích spolehlivě ověřit.</div>
<h2>1. Kdo je správcem osobních údajů</h2>
<p>Správcem je osoba nebo společnost, která rozhoduje o účelu a prostředcích zpracování poptávek:</p>
<ul><li><strong>Název / jméno:</strong> Lukáš Huk (OSVČ)</li><li><strong>IČO:</strong> 74978578</li><li><strong>Sídlo / místo podnikání (potvrzeno zadavatelem):</strong> Teplická 28/35, 405 02 Děčín</li><li><strong>Kontakt pro žádosti a uplatnění práv:</strong> písemně na výše uvedenou adresu správce. Veřejný kontaktní e-mail nebyl spolehlivě dohledán.</li></ul>
<p>Kontaktní údaje musí patřit skutečnému správci. Provozovatel technické platformy Mini CRM nemusí být správcem údajů zákazníků; rozhodující je, kdo určuje účely a prostředky zpracování.</p>
<h2>2. Jaké údaje zpracováváme</h2>
<p>Podle vyplněného formuláře můžeme zpracovávat jméno a příjmení, název společnosti, e-mail, telefon, typ požadované služby, text poptávky a navazující komunikaci. Při provozu webu mohou vznikat také technické a bezpečnostní záznamy, například informace o připojení, zařízení, čase požadavku a chybových stavech.</p>
<p>Do textu poptávky prosím nevkládejte zvláštní kategorie osobních údajů, údaje o zdravotním stavu, kopie dokladů, hesla ani jiné citlivé informace, pokud k tomu nedostanete samostatný bezpečný pokyn.</p>
<h2>3. Proč a na jakém právním základě údaje používáme</h2>
<ul><li><strong>Vyřízení poptávky, kontaktování a příprava nabídky:</strong> čl. 6 odst. 1 písm. b) GDPR – provedení opatření na žádost osoby před uzavřením smlouvy.</li><li><strong>Komunikace s kontaktní osobou společnosti a ochrana právních nároků:</strong> podle konkrétní situace čl. 6 odst. 1 písm. f) GDPR – oprávněný zájem správce; správce musí být schopen tento zájem a jeho nezbytnost doložit.</li><li><strong>Plnění právních povinností po uzavření smlouvy:</strong> čl. 6 odst. 1 písm. c) GDPR, pokud a v rozsahu, v jakém právní předpis ukládá uchování konkrétních dokladů.</li></ul>
<p>Údaje z formuláře nepoužíváme automaticky k zasílání reklamních sdělení ani newsletterů. Pro marketingové zasílání by musel být stanoven samostatný právní základ a splněny další právní požadavky.</p>
<h2>4. Komu mohou být údaje zpřístupněny</h2>
<p>Údaje jsou přístupné pouze oprávněným osobám správce a technickým dodavatelům v rozsahu nutném pro provoz služby. Technická infrastruktura této aplikace využívá zejména:</p>
<ul><li><strong>Supabase:</strong> databáze a autentizace; projekt je podle konfigurace umístěn v regionu EU West (Irsko).</li><li><strong>Vercel:</strong> hosting a doručování webové aplikace; konkrétní umístění a případné mezinárodní přístupy se řídí aktuální konfigurací a smluvní dokumentací poskytovatele.</li></ul>
<p>Před ostrým provozem musí správce ověřit a archivovat příslušné zpracovatelské smlouvy (DPA), seznam subdodavatelů, nastavení regionů, retenční pravidla a případné mechanismy předávání údajů mimo EHP. Údaje mohou být dále zpřístupněny orgánům veřejné moci, pokud to vyžaduje zákon.</p>
<h2>5. Jak dlouho údaje uchováváme</h2>
<p><strong>Neuzavřené poptávky:</strong> 12 měsíců od poslední komunikace; po uplynutí této doby mají být údaje vymazány nebo anonymizovány, pokud neexistuje jiný právní důvod pro jejich další uchování. Údaje související s uzavřenou smlouvou nebo účetními a daňovými doklady mohou být uchovávány po dobu vyžadovanou příslušnými právními předpisy. Po uplynutí příslušné lhůty mají být údaje bezpečně vymazány nebo anonymizovány.</p>
<p>Aplikace v současnosti neposkytuje automatické mazání podle retenční lhůty. Správce musí mazání provádět a kontrolovat podle vlastní retenční politiky.</p>
<h2>6. Vaše práva</h2>
<p>Za podmínek stanovených GDPR můžete požadovat přístup ke svým údajům, opravu nepřesných údajů, výmaz, omezení zpracování a přenositelnost údajů. Pokud je zpracování založeno na oprávněném zájmu, můžete vznést námitku. Pokud je zpracování založeno na souhlasu, můžete jej kdykoli odvolat; odvolání nemá vliv na zákonnost předchozího zpracování.</p>
<p>Žádost můžete poslat na kontaktní e-mail správce uvedený v části 1. Správce zpravidla odpoví do jednoho měsíce. V odůvodněných případech může být lhůta prodloužena v souladu s GDPR.</p>
<p>Máte také právo podat stížnost u <a href="https://uoou.gov.cz/" target="_blank" rel="noreferrer">Úřadu pro ochranu osobních údajů</a>, Pplk. Sochora 27, 170 00 Praha 7.</p>
<h2>7. Je poskytnutí údajů povinné?</h2><p>Údaje označené ve formuláři jako povinné jsou nezbytné k tomu, abychom mohli poptávku identifikovat a odpovědět na ni. Bez jejich poskytnutí nemusí být možné poptávku vyřídit. Ostatní údaje jsou dobrovolné.</p>
<h2>8. Automatizované rozhodování</h2><p>Na základě údajů z formuláře neprovádíme automatizované rozhodování ani profilování, které by vůči vám mělo právní účinky nebo se vás obdobně významně dotýkalo.</p>
<h2>9. Zabezpečení</h2><p>Přístup do administrace je chráněn přihlášením a databázovými pravidly omezujícími přístup na oprávněné administrátory. Správce musí navíc řídit přístupy pracovníků, používat jedinečná silná hesla a vícefaktorové ověření, pravidelně kontrolovat oprávnění a řešit bezpečnostní incidenty. Žádný způsob přenosu ani ukládání dat nelze označit za absolutně bezpečný.</p>
<h2>10. Změny dokumentu</h2><p>Dokument může být aktualizován, pokud se změní účely zpracování, dodavatelé, technologie nebo právní požadavky. Aktuální verze je zveřejněna na této stránce. Datum poslední aktualizace: 26. 11. 2026.</p>
<div className="legalLinks"><Link href="/cookies">Informace o cookies</Link><Link href="/podminky">Podmínky používání</Link><Link href="/">Zpět na formulář</Link></div>
</main>;
}