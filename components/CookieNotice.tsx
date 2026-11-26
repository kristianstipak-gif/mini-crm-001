"use client";
import { useEffect, useState } from "react";
const STORAGE_KEY = "mini-crm-cookie-notice-v1";
export default function CookieNotice() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try { setVisible(window.localStorage.getItem(STORAGE_KEY) !== "acknowledged"); }
    catch { setVisible(true); }
    const reopen = () => setVisible(true);
    window.addEventListener("mini-crm-open-cookie-notice", reopen);
    return () => window.removeEventListener("mini-crm-open-cookie-notice", reopen);
  }, []);
  function acknowledge() {
    try { window.localStorage.setItem(STORAGE_KEY, "acknowledged"); } catch {}
    setVisible(false);
  }
  if (!visible) return null;
  return <aside className="cookieNotice" role="region" aria-label="Informace o cookies a úložišti">
    <div className="cookieNoticeCopy"><strong>Soukromí a cookies</strong><p>
      Používáme nezbytné úložiště pro přihlášení do administrace a zapamatování tohoto oznámení. Formulář navíc používá Cloudflare Turnstile k ochraně proti automatizovanému spamu. Analytické ani marketingové cookies nejsou aktivní.
      Více v <a href="/cookies">informacích o cookies</a> a
      <a href="/ochrana-osobnich-udaju"> zásadách ochrany osobních údajů</a>.
    </p></div>
    <button type="button" className="cookieNoticeButton" onClick={acknowledge}>Rozumím</button>
  </aside>;
}