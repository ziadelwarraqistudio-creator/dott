import { products, type Configuration } from "./configuration";
import styles from "./terminal.module.css";
import { useI18n } from "../../i18n/language-provider";

const captions = [
  "diagram.initialized", "diagram.identity", "diagram.services",
  "diagram.specifications", "diagram.review", "diagram.execution",
] as const;

function Check({ x, y }: { x: number; y: number }) {
  return <path d={`M ${x-5} ${y} l 4 4 7 -8`} className={styles.check} />;
}

function Identity({ data }: { data: Configuration }) {
  return <g>
    <rect x="65" y="65" width="230" height="166" rx="10" className={styles.diagramCard} />
    <circle cx="112" cy="115" r="25" className={styles.diagramLine} />
    <circle cx="112" cy="108" r="7" className={styles.diagramLine} />
    <path d="M98 127 Q112 110 126 127" className={styles.diagramLine} />
    {[0, 1].map((i) => {
      const filled = Boolean((i === 0 ? data.name : data.phone).trim());
      const y = 94 + i * 48;
      return <g key={i}>
        <rect x="150" y={y} width="119" height="32" rx="4" className={filled ? styles.diagramFilled : styles.diagramLine} />
        <path d={`M162 ${y+16} h ${filled ? 65 : 23}`} className={styles.diagramLine} />
        {filled && <Check x={252} y={y+16} />}
      </g>;
    })}
    <path d="M88 180 H270 M88 195 H221" pathLength="1" className={styles.trace} />
  </g>;
}

function Services({ data }: { data: Configuration }) {
  return <g>
    <path d="M100 150 H260 M100 100 H260 M100 200 H260" className={styles.diagramGuide} />
    {products.map((product, i) => {
      const x = 74 + (i % 3) * 74;
      const y = 68 + Math.floor(i / 3) * 83;
      const selected = data.products.includes(product.id);
      return <g key={product.id}>
        <rect x={x} y={y} width="64" height="64" rx="7" className={selected ? styles.diagramFilled : styles.diagramCard} />
        {selected ? <g className={styles.diagramPop}><Check x={x+32} y={y+32} /></g> :
          <g className={styles.diagramLine}>
            <rect x={x+21} y={y+21} width="22" height="22" rx="4" />
            <path d={`M${x+27} ${y+32} h10`} />
          </g>}
      </g>;
    })}
  </g>;
}

function Idea({ data }: { data: Configuration }) {
  const lines = Math.min(5, Math.ceil(data.description.trim().length / 35));
  return <g>
    <path d="M105 54 H218 L251 87 V240 H105 Z M218 54 V87 H251" className={styles.diagramCard} />
    <path d="M126 85 H188" pathLength="1" className={styles.trace} />
    {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M126 ${114+i*22} h ${i % 2 ? 79 : 103}`}
      className={i < lines ? styles.check : styles.diagramGuide} />)}
    <rect x="230" y="202" width="3" height="16" className={styles.diagramCursor} />
  </g>;
}

function Review() {
  return <g>
    <rect x="84" y="52" width="192" height="190" rx="9" className={styles.diagramCard} />
    {[0, 1, 2].map((i) => <g key={i}>
      <rect x="105" y={77+i*49} width="27" height="27" rx="4" className={styles.diagramFilled} />
      <Check x={118} y={90+i*49} />
      <path d={`M146 ${86+i*49} H250 M146 ${96+i*49} H211`} pathLength="1" className={styles.trace} />
    </g>)}
  </g>;
}

function Submission({ status }: { status: "sending" | "success" | "error" }) {
  return <g className={status === "error" ? styles.diagramError : ""}>
    <circle cx="180" cy="146" r="62" className={styles.diagramLine} />
    {status === "sending" ? <>
      <circle cx="180" cy="146" r="44" className={styles.sendingRing} />
      <path d="M157 148 L180 124 203 148 M180 125 V171" className={styles.check} />
    </> : status === "success" ? <path d="M153 147 l19 19 37 -41" pathLength="1" className={styles.trace} /> :
      <path d="M163 129 l34 34 M197 129 l-34 34" className={styles.check} />}
  </g>;
}

export function TerminalAnimation({ step, status, data }: {
  step: number; status: "sending" | "success" | "error"; data: Configuration;
}) {
  const { t } = useI18n();
  const caption = step === 5
    ? status === "success" ? t("diagram.complete") : status === "error" ? t("diagram.unconfirmed") : t("diagram.processing")
    : t(captions[step]);
  return <div className={styles.visual} aria-hidden="true">
    <div className={styles.visualGrid} />
    <svg className={styles.diagram} viewBox="0 0 360 300" fill="none">
      <g className={styles.diagramGuide}>
        <circle cx="180" cy="150" r="133" strokeDasharray="2 7" />
        <path d="M180 10 v10 M180 280 v10 M40 150 h10 M310 150 h10" />
      </g>
      <g key={`${step}-${step === 5 ? status : ""}`} className={styles.diagramScene}>
        {step === 0 && <>
          {[0, 1, 2].map((i) => <g key={i} transform={`rotate(${i*55-25} 180 150)`}>
            <ellipse cx="180" cy="150" rx="110" ry={48+i*9} className={styles.diagramLine} />
            <g className={styles.orbitDot} style={{ animationDuration: `${12+i*4}s` }}>
              <circle cx="180" cy={102-i*9} r="3" fill="currentColor" />
            </g>
          </g>)}
          <image href="/dott-symbol.png" x="148" y="117" width="64" height="66" className={styles.diagramLogo} />
        </>}
        {step === 1 && <Identity data={data} />}
        {step === 2 && <Services data={data} />}
        {step === 3 && <Idea data={data} />}
        {step === 4 && <Review />}
        {step === 5 && <Submission status={status} />}
      </g>
    </svg>
    <div className={styles.visualCaption}><span /> {caption}</div>
  </div>;
}
