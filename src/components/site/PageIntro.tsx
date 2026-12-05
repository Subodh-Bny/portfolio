export default function PageIntro({ title, lead }: { title: string; lead: string }) {
  return (
    <header className="pb-12 pt-12 md:pb-16 md:pt-20">
      <h1 className="reveal-in text-5xl font-bold tracking-[-0.035em] md:text-7xl">{title}</h1>
      <p
        className="reveal-in mt-5 max-w-2xl text-lg leading-relaxed text-ink-muted md:text-xl"
        style={{ "--i": 1 } as React.CSSProperties}
      >
        {lead}
      </p>
    </header>
  );
}
