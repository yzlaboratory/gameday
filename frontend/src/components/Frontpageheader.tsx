interface Props {
  text: string;
  padded?: boolean;
}

export default function Frontpageheader({ text, padded = true }: Readonly<Props>) {
  return (
    <div
      className={`mb-5 flex w-full flex-col md:mb-8 ${padded ? "px-6 md:px-20" : ""}`}
    >
      <h2
        className="section-eyebrow text-[12px] md:text-[13px]"
        style={{ color: "var(--ink-2)" }}
      >
        {text}
      </h2>
    </div>
  );
}
