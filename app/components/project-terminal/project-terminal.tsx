"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../graphics";
import { TerminalAnimation } from "./terminal-animation";
import { normalizePhone, products, validateConfiguration, type Configuration, type ProductId } from "./configuration";
import { createRequestKey } from "./submission";
import styles from "./terminal.module.css";
import { useI18n } from "../../i18n/language-provider";
import { en } from "../../i18n/en";
import { ar } from "../../i18n/ar";

const steps = ["contact.welcome", "contact.details", "contact.services", "contact.idea", "contact.review", "contact.submission"] as const;
const suggestions = ["contact.suggestion1", "contact.suggestion2", "contact.suggestion3", "contact.suggestion4"] as const;
const empty: Configuration = { name: "", phone: "", products: [], description: "" };
type Errors = ReturnType<typeof validateConfiguration>;

export function ProjectTerminal({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Configuration>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [returnToReview, setReturnToReview] = useState(false);
  const [status, setStatus] = useState<"sending" | "success">("sending");
  const [line, setLine] = useState(0);
  const [reference, setReference] = useState("");
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(0);
  const description = data.description.split("\n").map((line) => {
    const key = suggestions.find((item) => line === en[item] || line === ar[item]);
    return key ? t(key) : line;
  }).join("\n");

  useEffect(() => {
    if (previousStep.current !== step) {
      previousStep.current = step;
      heading.current?.focus({ preventScroll: true });
      const rect = heading.current?.getBoundingClientRect();
      if (rect && (rect.top < 90 || rect.top > window.innerHeight - 100)) {
        heading.current?.scrollIntoView({ block: "center", behavior: "instant" });
      }
    }
  }, [step]);

  function update<K extends keyof Configuration>(key: K, value: Configuration[K]) {
    setData((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }
  function go(next: number) { setErrors({}); setStep(next); }
  function edit(target: number) { setReturnToReview(true); go(target); }
  function next() {
    const all = validateConfiguration(data);
    const relevant: Errors = step === 1 ? { name: all.name, phone: all.phone }
      : step === 2 ? { products: all.products } : step === 3 ? { description: all.description } : {};
    if (Object.values(relevant).some(Boolean)) { setErrors(relevant); return; }
    if (returnToReview) { setReturnToReview(false); go(4); }
    else go(step + 1);
  }
  function back() {
    if (returnToReview) { setReturnToReview(false); go(4); }
    else go(Math.max(0,step-1));
  }
  function toggleProduct(id: ProductId) {
    update("products", data.products.includes(id) ? data.products.filter((item) => item !== id) : [...data.products,id]);
  }
  function suggest(text: string) {
    if (description.includes(text)) return;
    const value = description.trim();
    if ((value.length ? value.length + 1 : 0) + text.length <= 3000) update("description", value ? `${value}\n${text}` : text);
  }
  async function execute() {
    if (submitting.current) return;
    const validation = validateConfiguration(data);
    if (Object.values(validation).some(Boolean)) {
      setReturnToReview(true);
      go(validation.name || validation.phone ? 1 : validation.products ? 2 : 3);
      setErrors(validation);
      return;
    }
    submitting.current = true;
    setStatus("sending"); setLine(0); go(5);
    const timers = [
      window.setTimeout(() => setLine(1), 300),
      window.setTimeout(() => setLine(2), 650),
    ];
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 950));
      setReference(`DEMO-${createRequestKey().slice(0, 8).toUpperCase()}`);
      setStatus("success");
    } finally {
      timers.forEach(window.clearTimeout);
      submitting.current = false;
    }
  }
  function reset() {
    setData(empty); setReference("");
    setReturnToReview(false); setStatus("sending"); go(0);
  }
  const fieldError = (key: keyof Configuration) => errors[key] &&
    <span id={`error-${key}`} className={styles.error} role="alert">{t(`validation.${key}`)}</span>;
  const statusText = step === 5 && status === "sending" ? t("contact.processing") : t("contact.online");

  return <section id="contact" className={styles.section} aria-labelledby="contact-heading">
    <div className={`shell ${styles.inner}`}>
      <header className={styles.intro}>
        <div>
          <div className={styles.sectionLabel}><span /> {t("contact.label")}</div>
          <h2 id="contact-heading">{t("contact.title")}<span>.</span></h2>
        </div>
        <p>{t("contact.description")}</p>
      </header>
      <div className={styles.terminal}>
        <div className={styles.terminalHeader}>
          <div className={styles.brand}>
            <span className={styles.mark} aria-hidden="true">&gt;_</span>
            <div><strong>{t("contact.terminal")}</strong><span>{t("contact.configuration")}</span></div>
          </div>
          <div className={styles.online}><span />{statusText}</div>
        </div>
        <div className={styles.progress} role="progressbar" aria-label={t("contact.progress")} aria-valuemin={1} aria-valuemax={6} aria-valuenow={step+1}>
          <span style={{ width: `${((step+1)/6)*100}%` }} />
        </div>
        <div className={styles.workspace}>
          <TerminalAnimation step={step} status={status} data={data} />
          <div className={styles.panel}>
            <div className={styles.panelContent} key={step}>
              <div className={styles.stepIndicator}><span aria-hidden="true">&gt;</span> {t("contact.step")} <bdi>{String(step+1).padStart(2,"0")} / 06</bdi> · {t(steps[step])}</div>
              {step === 0 && <>
                <h3 ref={heading} tabIndex={-1}>{t("contact.welcomeTitle")}</h3>
                <p className={styles.lead}>{t("contact.welcomeDescription")}</p>
                <button type="button" className={styles.primary} onClick={() => go(1)}>{t("contact.initialize")} <Icon name="arrow-right" /></button>
              </>}
              {step === 1 && <>
                <h3 ref={heading} tabIndex={-1}>{t("contact.detailsTitle")}</h3>
                <form onSubmit={(event) => { event.preventDefault(); next(); }} noValidate>
                  <div className={styles.fields}>
                    <label>{t("contact.nameQuestion")}
                      <input autoComplete="name" dir="auto" value={data.name} maxLength={100} placeholder={t("contact.namePlaceholder")} onChange={(event) => update("name",event.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? "error-name" : undefined} />
                      {fieldError("name")}
                    </label>
                    <label>{t("contact.phoneQuestion")}
                      <input type="tel" inputMode="tel" autoComplete="tel" dir="ltr" maxLength={25} value={data.phone} placeholder="010 1234 5678" onChange={(event) => update("phone",event.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "error-phone" : "phone-hint"} />
                      <small id="phone-hint">{t("contact.phoneHint")}</small>
                      {fieldError("phone")}
                    </label>
                  </div>
                  <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={back}>{t("contact.back")}</button><button className={styles.primary} type="submit">{returnToReview ? t("contact.save") : t("contact.continue")} <Icon name="arrow-right" /></button></div>
                </form>
              </>}
              {step === 2 && <>
                <h3 ref={heading} tabIndex={-1}>{t("contact.servicesTitle")}</h3>
                <p className={styles.lead}>{t("contact.servicesDescription")}</p>
                <div className={styles.options} role="group" aria-label={t("contact.selectServices")} aria-describedby={errors.products ? "error-products" : undefined}>
                  {products.map((product) => <button key={product.id} type="button" aria-pressed={data.products.includes(product.id)}
                    className={data.products.includes(product.id) ? styles.selected : ""} onClick={() => toggleProduct(product.id)}>
                    <Icon name={product.icon} /><span><strong>{t(`product.${product.id}`)}</strong><small>{t(`product.${product.id}Description`)}</small></span><i aria-hidden="true">{data.products.includes(product.id) ? "✓" : "+"}</i>
                  </button>)}
                </div>
                {fieldError("products")}
                <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={back}>{t("contact.back")}</button><button type="button" className={styles.primary} onClick={next}>{returnToReview ? t("contact.save") : t("contact.continue")} <Icon name="arrow-right" /></button></div>
              </>}
              {step === 3 && <>
                <h3 ref={heading} tabIndex={-1}>{t("contact.ideaTitle")}</h3>
                <p className={styles.lead}>{t("contact.ideaDescription")}</p>
                <label className={styles.description}>{t("contact.descriptionLabel")}
                  <textarea dir="auto" value={description} maxLength={3000} rows={4} placeholder={t("contact.descriptionPlaceholder")} onChange={(event) => update("description",event.target.value)} />
                </label>
                <div className={styles.suggestions}>
                  {suggestions.map((key) => <button type="button" key={key} aria-pressed={description.includes(t(key))} onClick={() => suggest(t(key))}>{t(key)}</button>)}
                </div>
                <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={back}>{t("contact.back")}</button><button type="button" className={styles.primary} onClick={next}>{returnToReview ? t("contact.save") : t("contact.continue")} <Icon name="arrow-right" /></button></div>
              </>}
              {step === 4 && <>
                <h3 ref={heading} tabIndex={-1}>{t("contact.reviewTitle")}</h3>
                <p className={styles.lead}>{t("contact.reviewDescription")}</p>
                <dl className={styles.summary}>
                  {([
                    ["contact.clientName",data.name,1], ["contact.phone",normalizePhone(data.phone) || data.phone,1],
                    ["contact.product",products.filter((product) => data.products.includes(product.id)).map((product) => t(`product.${product.id}`)).join(", "),2],
                    ["contact.projectDescription",description || t("contact.notProvided"),3],
                  ] as const).map(([label,value,target]) => <div key={label}>
                    <dt>{t(label)}</dt><dd dir="auto">{value}</dd><button type="button" onClick={() => edit(target)} aria-label={`${t("contact.edit")} · ${t(label)}`}>{t("contact.edit")}</button>
                  </div>)}
                </dl>
                <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={() => edit(1)}>{t("contact.editConfiguration")}</button><button type="button" className={styles.primary} onClick={execute}>{t("contact.execute")} <Icon name="arrow-right" /></button></div>
              </>}
              {step === 5 && <>
                <h3 ref={heading} tabIndex={-1}>{status === "success" ? t("contact.completeTitle") : t("contact.processingTitle")}</h3>
                <div className={styles.execution} role="status" aria-live="polite">
                  <div>&gt; {t("contact.validating")}</div>
                  {(line >= 1 || status !== "sending") && <div>&gt; {t("contact.preparing")}</div>}
                  {(line >= 2 || status !== "sending") && <div>&gt; {t("contact.finalizing")}</div>}
                  {status === "success" && <div className={styles.success}>&gt; {t("contact.complete")}</div>}
                </div>
                {status === "success" && <>
                  <p className={styles.lead}>{t("contact.completeDescription")}</p>
                  <p className={styles.reference}>{t("contact.reference")} / <bdi>{reference}</bdi></p>
                  <button type="button" className={styles.primary} onClick={reset}>{t("contact.restart")} <Icon name="arrow-right" /></button>
                </>}
              </>}
            </div>
          </div>
        </div>
        <div className={styles.terminalFooter}><span>{t("contact.workflow")}</span><span>{t("contact.step")} <bdi>{String(step+1).padStart(2,"0")} / 06</bdi></span></div>
      </div>
      <p className={styles.privacy}>{t("contact.privacy")}</p>
    </div>
    {children}
  </section>;
}
