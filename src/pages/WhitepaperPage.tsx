const WHITEPAPER_URL = '/Quantum_Charge_Whitepaper.pdf';

export function WhitepaperPage() {
  return (
    <div className="whitepaper-page">
      <header className="whitepaper-page__header">
        <div className="whitepaper-page__brand">
          <a href="/" className="whitepaper-page__logo">
            Quantum Charge
          </a>
          <p className="whitepaper-page__subtitle">Official White Paper · July 2026</p>
        </div>
        <div className="whitepaper-page__actions">
          <a className="whitepaper-page__btn whitepaper-page__btn--ghost" href={WHITEPAPER_URL} download>
            Download PDF
          </a>
          <a className="whitepaper-page__btn whitepaper-page__btn--primary" href="/">
            Play Game
          </a>
        </div>
      </header>

      <main className="whitepaper-page__main">
        <object
          className="whitepaper-page__viewer"
          data={WHITEPAPER_URL}
          type="application/pdf"
          title="Quantum Charge White Paper"
        >
          <div className="whitepaper-page__fallback">
            <p>Your browser can&apos;t display PDFs inline.</p>
            <a className="whitepaper-page__btn whitepaper-page__btn--primary" href={WHITEPAPER_URL} download>
              Download White Paper
            </a>
          </div>
        </object>
      </main>
    </div>
  );
}
