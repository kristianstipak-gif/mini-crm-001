import Link from "next/link";
export const metadata = { title: "Podmínky používání | Mini CRM 001", description: "Podmínky používání webu a odeslání poptávky." };
export default function TermsPage() {
return <main className="legalShell">
<Link className="legalBack" href="/">← Zpět na Mini CRM 001</Link><p className="eyebrow">PRÁVNÍ INFORMACE / PODMÍNKY</p><h1>Podmínky používání</h1>
<p className="legalLead">Základní pravidla pro používání webu a poptávkového formuláře Mini CRM 001.</p>
<div className="legalNotice"><strong>INFORMACE K PROVOZOVATELI</strong><br/>Adresa je uvedena podle potvrzení zadavatele. Veřejné rejstříkové zdroje zobrazují rozdílné adresní údaje, proto je nutné ověřit aktuální zápis před ostrým právním použitím.</div>
<h2>1. Provozovatel</h2><p>Provozovatelem webu je Lukáš Huk (OSVČ), IČO 74978578, Teplická 28/35, 405 02 Děčín. Veřejný kontaktní e-mail nebyl spolehlivě dohledán; písemný kontakt je možný na uvedené adrese.</p>
<h2>2. Účel webu</h2><p>Web slouží k předání nezávazné poptávky a k následné komunikaci mezi návštěvníkem a provozovatelem. Odesláním formuláře nevzniká smlouva, objednávka ani povinnost provozovatele poptávku přijmout nebo nabídku vypracovat, pokud se strany výslovně nedohodnou jinak.</p>
<h2>3. Povinnosti návštěvníka</h2><ul><li>Uvádět pravdivé, aktuální a vlastní kontaktní údaje nebo údaje, k jejichž předání je oprávněn.</li><li>Nevkládat do formuláře nezákonný, škodlivý, klamavý nebo cizí důvěrný obsah bez oprávnění.</li><li>Nepokoušet se narušit dostupnost, bezpečnost nebo provoz webu a jeho administrace.</li><li>Nevkládat hesla, platební údaje, kopie dokladů ani zvláštní kategorie osobních údajů.</li></ul>
<h2>4. Vyřízení poptávky</h2><p>Provozovatel se bude snažit na poptávku reagovat v přiměřené době. Uvedení kontaktních údajů ani potvrzení o přijetí formuláře nezaručuje dostupnost služby, cenu, termín realizace ani uzavření smlouvy. Konkrétní podmínky zakázky budou sjednány samostatně.</p>
<h2>5. Dostupnost a technické omezení</h2><p>Provozovatel může web dočasně omezit kvůli údržbě, bezpečnostní aktualizaci nebo technickému problému. Přestože jsou přijímána přiměřená bezpečnostní opatření, nelze zaručit nepřetržitou dostupnost ani absolutní bezchybnost.</p>
<h2>6. Duševní vlastnictví</h2><p>Texty, grafické prvky, rozvržení a software webu jsou chráněny příslušnými právními předpisy. Bez souhlasu oprávněné osoby je nelze kopírovat nebo využívat nad rámec zákonných oprávnění. Tím nejsou dotčena práva návštěvníka k obsahu, který sám oprávněně vloží do formuláře.</p>
<h2>7. Ochrana osobních údajů</h2><p>Informace o zpracování údajů jsou uvedeny v samostatných <Link href="/ochrana-osobnich-udaju">zásadách ochrany osobních údajů</Link>. Tyto podmínky nenahrazují informační povinnost podle GDPR.</p>
<h2>8. Závěrečná ustanovení</h2><p>Právní vztahy se řídí právním řádem České republiky. Tím nejsou omezena kogentní práva spotřebitele, pokud je návštěvník v konkrétním vztahu spotřebitelem. Případná neplatnost jednotlivého ustanovení nemá vliv na ostatní ustanovení.</p>
<p>Účinnost / poslední aktualizace: 26. 11. 2026.</p>
<div className="legalLinks"><Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link><Link href="/cookies">Cookies</Link><Link href="/">Zpět na formulář</Link></div>
</main>;
}