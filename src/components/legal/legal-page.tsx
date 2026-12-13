import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ALSLogo } from "@/components/shared/als-logo";
import { LegalNav, policies } from "./legal-links";
import styles from "./legal.module.css";

const email = "academyforlaboratoryscience@gmail.com";
type Page = typeof policies[number];

export function legalMetadata(page: Page, description: string): Metadata {
  const url = "https://alsacademy.net" + page.href;
  return {
    title: page.title, description, alternates: { canonical: url },
    openGraph: { type: "website", title: page.title + " | ALS Academy", description, url },
  };
}

export function LegalPage({ page, intro, sections }: {
  page: Page;
  intro: string;
  sections: { id: string; title: string; body: ReactNode }[];
}) {
  const topics = [...sections, {
    id: "contact",
    title: "Contact and grievances",
    body: <>
      <p>Email ALS Academy (Academy for Laboratory Science) at <a href={"mailto:" + email}>{email}</a> for questions, privacy requests or complaints about alsacademy.net.</p>
      <p>Use “Privacy request” or “Grievance” in the subject. Tell us what happened, when it happened, which program it concerns and what outcome you seek. Include a way to reply. If possible, write from the address you used with ALS.</p>
      <p>We may need to verify your identity before discussing a record. Never send passwords, one-time codes, patient information or full identity documents by email. If the response does not resolve your concern, reply in the same thread and request management review. This does not limit your right to use available legal remedies.</p>
    </>,
  }];
  return <div className={styles.page}>
    <a className={styles.skip} href="#main-content">Skip to policy</a>
    <header className={styles.top}><div className="container-page"><ALSLogo /><Link href="/" prefetch={false}>Back to home</Link></div></header>
    <main id="main-content">
      <div className={styles.mast}><div className="container-page">
        <div className={styles.date}>ALS Academy · Updated <time dateTime="2026-12-13">13 December 2026</time></div>
        <h1>{page.title}</h1><p>{intro}</p>
      </div></div>
      <div className={`container-page ${styles.layout}`}>
        <nav aria-label="On this page"><strong>On this page</strong>
          {topics.map(t => <a key={t.id} href={"#" + t.id}>{t.title}</a>)}
        </nav>
        <article>
          {topics.map(({ id, title, body }) => <section key={id} id={id} aria-labelledby={id + "-title"}>
            <h2 id={id + "-title"}>{title}</h2>{body}
          </section>)}
          <a href="#main-content">Back to top ↑</a>
        </article>
      </div>
    </main>
    <footer><div className="container-page"><LegalNav current={page.href} /></div></footer>
  </div>;
}
