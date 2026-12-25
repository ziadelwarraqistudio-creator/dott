"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../graphics";
import { normalizePhone, productNames, products, validateConfiguration, type Configuration, type ProductId } from "./configuration";
import { createRequestKey, submitProject } from "./submission";
import styles from "./terminal.module.css";

const steps = ["Welcome", "Your details", "Services", "Your idea", "Review", "Submission"];
const commands = ["SYSTEM INITIALIZED", "IDENTITY CONFIGURATION", "PRODUCT CONFIGURATION", "PROJECT SPECIFICATIONS", "CONFIGURATION COMPLETED", "PROJECT EXECUTION"];
const suggestions = [
  "I have a new business idea.",
  "I want to improve an existing website.",
  "I need a system for my company.",
  "I want to build an online store.",
];
const empty: Configuration = { name: "", phone: "", products: [], description: "" };
type Errors = ReturnType<typeof validateConfiguration>;

function SystemLine({ text }: { text: string }) {
  return <div className={styles.systemLine}>
    <span aria-hidden="true" className={styles.prompt}>&gt;</span>
    <span className={styles.typed} aria-hidden="true">{text}</span>
    <span className={styles.srOnly}>{text}</span>
    <span className={styles.cursor} aria-hidden="true" />
  </div>;
}

export function ProjectTerminal({ email, children }: { email: string; children: ReactNode }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Configuration>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [returnToReview, setReturnToReview] = useState(false);
  const [status, setStatus] = useState<"sending" | "success" | "error">("sending");
  const [line, setLine] = useState(0);
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const submitting = useRef(false);
  const requestKey = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(0);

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
    requestKey.current = "";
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
    if (data.description.includes(text)) return;
    const value = data.description.trim();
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
    setStatus("sending"); setLine(0); setMessage(""); go(5);
    if (!requestKey.current) requestKey.current = createRequestKey();
    const timers = [
      window.setTimeout(() => setLine(1), 300),
      window.setTimeout(() => setLine(2), 650),
    ];
    try {
      const [result] = await Promise.all([
        submitProject({ ...data, name: data.name.trim(), phone: normalizePhone(data.phone)!, description: data.description.trim() }, requestKey.current),
        new Promise<void>((resolve) => window.setTimeout(resolve, 950)),
      ]);
      if (result.ok) { setReference(result.reference); setStatus("success"); }
      else { setMessage(result.message); setStatus("error"); }
    } finally {
      timers.forEach(window.clearTimeout);
      submitting.current = false;
    }
  }
  function reset() {
    setData(empty); requestKey.current = ""; setReference(""); setMessage("");
    setReturnToReview(false); setStatus("sending"); go(0);
  }
  function emailDraft() {
    const body = `Name: ${data.name}\nPhone: ${data.phone}\nServices: ${productNames(data.products).join(", ")}\n\n${data.description || "No description provided."}`;
    return `mailto:${email}?subject=${encodeURIComponent("Dott project inquiry")}&body=${encodeURIComponent(body)}`;
  }
  const fieldError = (key: keyof Configuration) => errors[key] &&
    <span id={`error-${key}`} className={styles.error} role="alert">{errors[key]}</span>;
  const statusText = step === 5 && status === "sending" ? "CONNECTING" : step === 5 && status === "error" ? "REQUEST UNCONFIRMED" : "SYSTEM ONLINE";

  return <section id="contact" className={styles.section} aria-labelledby="contact-heading">
    <div className={`shell ${styles.inner}`}>
      <header className={styles.intro}>
        <div>
          <div className={styles.sectionLabel}><span /> 04 / CONTACT</div>
          <h2 id="contact-heading">Start a project<span>.</span></h2>
        </div>
        <p>Configure your idea in a few simple steps.</p>
      </header>
      <div className={styles.terminal}>
        <div className={styles.terminalHeader}>
          <div className={styles.brand}>
            <span className={styles.mark} aria-hidden="true">&gt;_</span>
            <div><strong>DOTT TERMINAL</strong><span>PROJECT CONFIGURATION</span></div>
          </div>
          <div className={styles.online}><span />{statusText}</div>
        </div>
        <div className={styles.progress} role="progressbar" aria-label="Project configuration progress" aria-valuemin={1} aria-valuemax={6} aria-valuenow={step+1}>
          <span style={{ width: `${((step+1)/6)*100}%` }} />
        </div>
        <div className={styles.workspace}>
          <aside className={styles.rail} aria-label="Configuration steps">
            <div className={styles.railLabel}>WORKFLOW</div>
            <ol>
              {steps.map((label,index) => <li key={label} className={index === step ? styles.railActive : index < step ? styles.railDone : ""} aria-current={index === step ? "step" : undefined}>
                <span className={styles.stepNumber}>{index < step ? "✓" : String(index+1).padStart(2,"0")}</span>
                <span>{label}</span>
              </li>)}
            </ol>
          </aside>
          <div className={styles.panel}>
            <div className={styles.panelContent} key={step}>
              <div className={styles.mobileStep}>STEP {String(step+1).padStart(2,"0")} / 06 · {steps[step]}</div>
              <SystemLine text={step === 5 && status === "success" ? "REQUEST COMPLETED" : commands[step]} />
              {step === 0 && <>
                <h3 ref={heading} tabIndex={-1}>Welcome to Dott Terminal.</h3>
                <p className={styles.lead}>Let’s turn your idea into a digital product.</p>
                <button type="button" className={styles.primary} onClick={() => go(1)}>Initialize Project <Icon name="arrow-right" /></button>
              </>}
              {step === 1 && <>
                <h3 ref={heading} tabIndex={-1}>Let’s start with a few details.</h3>
                <form onSubmit={(event) => { event.preventDefault(); next(); }} noValidate>
                  <div className={styles.fields}>
                    <label>What’s your name?
                      <input autoComplete="name" value={data.name} maxLength={100} placeholder="Enter your full name" onChange={(event) => update("name",event.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? "error-name" : undefined} />
                      {fieldError("name")}
                    </label>
                    <label>What’s your phone number?
                      <input type="tel" inputMode="tel" autoComplete="tel" dir="ltr" maxLength={25} value={data.phone} placeholder="010 1234 5678" onChange={(event) => update("phone",event.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "error-phone" : "phone-hint"} />
                      <small id="phone-hint">Egyptian mobile numbers, including +20, are accepted.</small>
                      {fieldError("phone")}
                    </label>
                  </div>
                  <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={back}>Back</button><button className={styles.primary} type="submit">{returnToReview ? "Save & review" : "Continue"} <Icon name="arrow-right" /></button></div>
                </form>
              </>}
              {step === 2 && <>
                <h3 ref={heading} tabIndex={-1}>What would you like us to build?</h3>
                <p className={styles.lead}>Choose one or more services.</p>
                <div className={styles.options} role="group" aria-label="Select services" aria-describedby={errors.products ? "error-products" : undefined}>
                  {products.map((product) => <button key={product.id} type="button" aria-pressed={data.products.includes(product.id)}
                    className={data.products.includes(product.id) ? styles.selected : ""} onClick={() => toggleProduct(product.id)}>
                    <Icon name={product.icon} /><span><strong>{product.title}</strong><small>{product.description}</small></span><i aria-hidden="true">{data.products.includes(product.id) ? "✓" : "+"}</i>
                  </button>)}
                </div>
                {fieldError("products")}
                <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={back}>Back</button><button type="button" className={styles.primary} onClick={next}>{returnToReview ? "Save & review" : "Continue"} <Icon name="arrow-right" /></button></div>
              </>}
              {step === 3 && <>
                <h3 ref={heading} tabIndex={-1}>Tell us a little about your idea.</h3>
                <p className={styles.lead}>Optional. Add a few details or choose a starting point.</p>
                <label className={styles.description}>Project description
                  <textarea value={data.description} maxLength={3000} rows={4} placeholder="Describe what you have in mind..." onChange={(event) => update("description",event.target.value)} />
                </label>
                <div className={styles.suggestions}>
                  {suggestions.map((text) => <button type="button" key={text} aria-pressed={data.description.includes(text)} onClick={() => suggest(text)}>{text}</button>)}
                </div>
                <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={back}>Back</button><button type="button" className={styles.primary} onClick={next}>{returnToReview ? "Save & review" : "Continue"} <Icon name="arrow-right" /></button></div>
              </>}
              {step === 4 && <>
                <h3 ref={heading} tabIndex={-1}>Review your configuration.</h3>
                <p className={styles.lead}>Check your details before sending.</p>
                <dl className={styles.summary}>
                  {[
                    ["CLIENT_NAME",data.name,1], ["PHONE_NUMBER",normalizePhone(data.phone) || data.phone,1],
                    ["SELECTED_PRODUCT",productNames(data.products).join(", "),2], ["PROJECT_DESCRIPTION",data.description || "Not provided",3],
                  ].map(([label,value,target]) => <div key={label}>
                    <dt>{label}</dt><dd>{value}</dd><button type="button" onClick={() => edit(Number(target))} aria-label={`Edit ${String(label).toLowerCase().replaceAll("_"," ")}`}>Edit</button>
                  </div>)}
                </dl>
                <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={() => edit(1)}>Edit Configuration</button><button type="button" className={styles.primary} onClick={execute}>Execute Project Request <Icon name="arrow-right" /></button></div>
              </>}
              {step === 5 && <>
                <h3 ref={heading} tabIndex={-1}>{status === "success" ? "Request completed." : status === "error" ? "Request not confirmed." : "Submitting your request."}</h3>
                <div className={styles.execution} role="status" aria-live="polite">
                  <div>&gt; Validating project configuration...</div>
                  {(line >= 1 || status !== "sending") && <div>&gt; Preparing request...</div>}
                  {(line >= 2 || status !== "sending") && <div>&gt; Connecting to submission service...</div>}
                  {status === "success" && <div className={styles.success}>&gt; Request accepted.</div>}
                </div>
                {status === "success" && <>
                  <p className={styles.lead}>Your project request has been received. Our team will contact you soon.</p>
                  <p className={styles.reference}>REFERENCE / {reference}</p>
                  <button type="button" className={styles.primary} onClick={reset}>Start another project <Icon name="arrow-right" /></button>
                </>}
                {status === "error" && <>
                  <p className={styles.failure} role="alert">{message} Your answers are still here.</p>
                  <div className={styles.navigation}><button type="button" className={styles.secondary} onClick={() => go(4)}>Back to review</button><button type="button" className={styles.primary} onClick={execute}>Try again <Icon name="arrow-right" /></button></div>
                  <a className={styles.emailFallback} href={emailDraft()}>Open an email draft instead</a>
                </>}
              </>}
            </div>
          </div>
        </div>
        <div className={styles.terminalFooter}><span>GUIDED PROJECT SETUP</span><span>STEP {String(step+1).padStart(2,"0")} / 06</span></div>
      </div>
      <p className={styles.privacy}>Your details stay in this session until you choose to submit.</p>
    </div>
    {children}
  </section>;
}
