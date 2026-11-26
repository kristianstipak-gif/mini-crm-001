import Link from "next/link";
export const metadata = { title: "Cookies a podobné technologie | Mini CRM 001", description: "Informace o technickém úložišti, cookies a nastavení soukromí." };
export default function CookiesPage() {
return <main className="legalShell">
<Link className="legalBack" href="/">← Zpět na Mini CRM 001</Link><p className="eyebrow">PRÁVNÍ INFORMACE / COOKIES</p><h1>Cookies a podobné technologie</h1>
<p className="legalLead">Transparentně popisujeme, jaké technické úložiště tato verze aplikace používá.</p>
<div className="legalNotice"><strong>AKTUÁLNÍ NASTAVENÍ</strong><br/>V aplikaci nejsou záměrně zapojeny analytické ani marketingové nástroje. Formulář však načítá Cloudflare Turnstile pro ochranu proti automatizovanému spamu. Tato bezpečnostní technologie může zpracovávat technické signály prohlížeče a zařízení; její přesné úložiště je třeba ověřit při technickém auditu.</div>
<h2>1. Co jsou cookies</h2><p>Cookies jsou malé datové soubory ukládané do zařízení návštěvníka. Podobné účely mohou plnit i jiné technologie, například localStorage nebo sessionStorage. Pravidla pro přístup k informacím v koncovém zařízení se mohou vztahovat i na tyto podobné technologie.</p>
<h2>2. Co tato aplikace používá</h2>
<div className="legalTableWrap"><table className="legalTable"><thead><tr><th>Technologie</th><th>Účel</th><th>Kategorie</th><th>Doba</th></tr></thead><tbody>
<tr><td>Supabase Auth – localStorage prohlížeče</td><td>Udržení přihlášení administrátora po jeho přihlášení</td><td>Nezbytné</td><td>Do odhlášení, vypršení relace nebo vymazání úložiště; podle nastavení autentizace</td></tr>
<tr><td>mini-crm-cookie-notice-v1 – localStorage</td><td>Zapamatování zavření informačního oznámení o soukromí</td><td>Nezbytné nastavení</td><td>Do vymazání dat webu v prohlížeči</td></tr>
<tr><td>Cloudflare Turnstile</td><td>Ověření požadavku proti botům a automatizovanému spamu</td><td>Bezpečnostní / nezbytné</td><td>Doba zpracování a případného úložiště podle dokumentace Cloudflare</td></tr>
</tbody></table></div>
<p>Turnstile je načítán z domény Cloudflare a může při ověřování využívat technické signály prohlížeče. Přesné HTTP cookies a další úložiště je nutné ověřit v síťovém a úložném auditu po nasazení. Výše uvedené položky jsou záznamy v místním úložišti prohlížeče, nikoli nutně klasické HTTP cookies. Přesný seznam HTTP cookies, které se mohou objevit v konkrétní relaci, je nutné ověřit v prohlížeči po každé významné změně hostingu nebo autentizace.</p>
<h2>3. Analytické a marketingové technologie</h2><p>V současné verzi nejsou nasazeny Google Analytics, Meta Pixel, reklamní cookies ani jiné záměrně přidané analytické či marketingové trackery. Cloudflare Turnstile slouží pouze k bezpečnostnímu ověření formuláře. Proto zde není aktivní volba „Přijmout vše“ – žádné nepovinné kategorie se nyní nespouštějí.</p>
<p>Pokud správce později přidá analytiku, personalizaci nebo reklamu, musí před jejich aktivací získat předchozí, svobodný a prokazatelný souhlas. Odmítnutí musí být stejně snadné jako souhlas a web musí fungovat i bez něj.</p>
<h2>4. Jak změnit nebo vymazat úložiště</h2><p>Technické úložiště můžete vymazat v nastavení svého internetového prohlížeče. Vymazání autentizačního úložiště může způsobit odhlášení z administrace. Informační oznámení lze znovu zobrazit vymazáním dat webu v prohlížeči.</p>
<h2>5. Právní informace a kontakt</h2><p>Technologie nezbytné pro poskytnutí výslovně vyžádané služby mohou být používány bez souhlasu v rozsahu stanoveném § 89 odst. 3 zákona č. 127/2005 Sb. Jakékoli další zpracování osobních údajů musí mít samostatný právní základ podle GDPR. Více informací o správci a právech naleznete v <Link href="/ochrana-osobnich-udaju">zásadách ochrany osobních údajů</Link>.</p>
<p>Správce: Lukáš Huk (OSVČ), IČO 74978578, Teplická 27/29, 405 02 Děčín IV-Podmokly (Děčín 2). Kontaktní e-mail: <a href="mailto:kristianstipak@gmail.com">kristianstipak@gmail.com</a>. Písemné žádosti lze zaslat také na uvedenou adresu.</p>
<div className="legalLinks"><Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link><Link href="/podminky">Podmínky používání</Link><Link href="/">Zpět na formulář</Link></div>
</main>;
}