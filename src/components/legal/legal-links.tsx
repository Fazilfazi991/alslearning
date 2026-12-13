import styles from "./legal.module.css";

export const policies = [
  { href: "/privacy-policy", title: "Privacy Policy" },
  { href: "/terms-of-use", title: "Terms of Use" },
  { href: "/disclaimer", title: "Disclaimer" },
] as const;

export function LegalNav({ current }: { current?: string }) {
  return <nav className={styles.links} aria-label="Legal information">
    {policies.map(({ href, title }) =>
      <a key={href} href={href} aria-current={current === href ? "page" : undefined}>{title}</a>
    )}
  </nav>;
}

export function FormNotice({ registration = false }: { registration?: boolean }) {
  return <div className={styles.notice}>
    {registration
      ? "ALS uses your details to review your application, contact you and manage admission if approved."
      : "ALS uses your details to answer your enquiry and follow up about the program you select."}
    {" "}This does not sign you up for marketing.{" "}
    <span>Read the <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> and{" "}
    <a href="/terms-of-use" target="_blank" rel="noopener noreferrer">Terms of Use</a> (open in new tabs).</span>
  </div>;
}
