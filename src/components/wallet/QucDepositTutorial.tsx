import { getQucPumpFunUrl } from '@/lib/solana/config';

const STEPS = [
  {
    id: 'understand',
    title: 'Understand the three balances',
    image: '/tutorials/quc-deposit/step-01-three-balances.png',
    body: [
      'When you buy $QUC on Pump.fun, the tokens usually sit in your Pump.fun wallet first — not automatically in Phantom, and not in the game.',
      'Quantum Charge only reads $QUC from the Phantom wallet you connect, and your in-game balance only updates after you deposit on-chain.',
      'Think of it as three separate piggy banks. You need to move coins between them yourself.',
    ],
  },
  {
    id: 'send',
    title: 'Send $QUC from Pump.fun to Phantom',
    image: '/tutorials/quc-deposit/step-02-send-to-phantom.png',
    body: [
      'Open Pump.fun and find your $QUC balance (portfolio or token page).',
      'Choose Send, Withdraw, or Transfer — wording may vary depending on whether you use the app or the website.',
      'Paste your Phantom wallet address as the destination. Double-check the first and last few characters before confirming.',
      'Wait until the transaction confirms on Solana. Your Phantom wallet should then show a $QUC balance greater than zero.',
    ],
    link: { href: getQucPumpFunUrl(), label: 'Open $QUC on Pump.fun' },
  },
  {
    id: 'connect',
    title: 'Connect the same Phantom wallet in the game',
    image: '/tutorials/quc-deposit/step-03-connect-phantom.png',
    body: [
      'Open Quantum Charge inside the Phantom app (tap Open in Phantom on the banner), then tap Connect Wallet.',
      'On desktop, use the Connect Wallet button and pick Phantom.',
      'Important: use the same wallet address you used when creating your character. A different wallet means a different game account.',
    ],
  },
  {
    id: 'deposit',
    title: 'Deposit into your in-game balance',
    image: '/tutorials/quc-deposit/step-04-deposit.png',
    body: [
      'Go to Wallet in Quantum Charge. You will see two numbers: Phantom wallet $QUC and In-game $QUC.',
      'If Phantom wallet $QUC is still 0, your tokens have not arrived yet — go back to Step 2.',
      'Enter an amount and tap Deposit $QUC, or use Deposit all in Phantom to move everything in one go.',
      'After the transaction confirms, your in-game balance updates and you can upgrade gear, swap archetypes, and more.',
    ],
  },
] as const;

const FAQ = [
  {
    q: 'Why does the game show 0 $QUC when I still have tokens on Pump.fun?',
    a: 'Pump.fun and Phantom are separate wallets. The game cannot pull tokens from Pump.fun automatically. You must send them to Phantom first, then deposit.',
  },
  {
    q: 'I connected Phantom but deposit says “No $QUC token account”.',
    a: 'Phantom does not hold $QUC yet. Complete the Pump.fun → Phantom transfer, then refresh the Wallet page.',
  },
  {
    q: 'Can I use a different wallet than the one I registered with?',
    a: 'No. Deposits must come from the same wallet linked to your character, or the game will reject the credit.',
  },
  {
    q: 'Do I need SOL in Phantom?',
    a: 'Yes — a small amount of SOL is required to pay network fees for the deposit transaction.',
  },
] as const;

type QucDepositTutorialProps = {
  walletAddress?: string | null;
  onCopyWallet?: () => void;
  copied?: boolean;
};

export function QucDepositTutorial({
  walletAddress,
  onCopyWallet,
  copied,
}: QucDepositTutorialProps) {
  return (
    <article className="quc-tutorial">
      <header className="quc-tutorial__header">
        <p className="quc-tutorial__eyebrow">Player guide</p>
        <h2 className="quc-tutorial__title">How to use your $QUC in Quantum Charge</h2>
        <p className="quc-tutorial__lead">
          Bought $QUC on Pump.fun? Here is the full path from Pump.fun → Phantom → in-game balance,
          in plain English.
        </p>
      </header>

      <ol className="quc-tutorial__steps">
        {STEPS.map((step, index) => (
          <li key={step.id} className="quc-tutorial__step">
            <div className="quc-tutorial__step-head">
              <span className="quc-tutorial__step-num">Step {index + 1}</span>
              <h3 className="quc-tutorial__step-title">{step.title}</h3>
            </div>
            <figure className="quc-tutorial__figure">
              <img
                src={step.image}
                alt={step.title}
                className="quc-tutorial__img"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <div className="quc-tutorial__step-body">
              {step.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {'link' in step && step.link && (
                <p>
                  <a href={step.link.href} target="_blank" rel="noopener noreferrer">
                    {step.link.label} →
                  </a>
                </p>
              )}
              {step.id === 'connect' && walletAddress && onCopyWallet && (
                <p className="quc-tutorial__wallet">
                  Your game wallet: <code>{walletAddress}</code>
                  <button type="button" className="quc-tutorial__copy" onClick={onCopyWallet}>
                    {copied ? 'Copied!' : 'Copy address'}
                  </button>
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <section className="quc-tutorial__faq">
        <h3 className="quc-tutorial__faq-title">Common questions</h3>
        <dl className="quc-tutorial__faq-list">
          {FAQ.map((item) => (
            <div key={item.q} className="quc-tutorial__faq-item">
              <dt>{item.q}</dt>
              <dd>{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}
