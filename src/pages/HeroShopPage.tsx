import { PageLayout } from '@/components/ui/PageLayout';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { BattlePassPanel } from '@/components/wallet/BattlePassPanel';
import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import { useHeroShop } from '@/hooks/useHeroShop';
import { useUsdcBalance } from '@/hooks/useUsdcBalance';
import { PREMIUM_HERO_USDC_COST } from '@/lib/characters/heroSkins';
import { getArchetype } from '@/utils/archetype';
import { usePlayerStore } from '@/stores/playerStore';

export function HeroShopPage() {
  const player = usePlayerStore((s) => s.player);
  const {
    availableSkins,
    equippedSkinId,
    isProcessing,
    message,
    purchaseAndEquip,
    paymentsLive,
  } = useHeroShop();
  const { usdcBalance, canAffordPremium, walletConnected } = useUsdcBalance();

  if (!player?.archetype || !player.gender) {
    return (
      <PageLayout title="Hero Gallery" subtitle="Create your character first to unlock premium heroes.">
        <Panel>
          <p>Complete character creation from the home screen after connecting your wallet.</p>
        </Panel>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      subtitle="Unlock any hero — equipping switches class & look. Premium owners get free archetype swaps."
      className="hero-shop-page hero-shop-page--fit"
      actions={
        paymentsLive ? (
          <p className="hero-shop-page__balance">
            Wallet USDC: {walletConnected ? usdcBalance.toFixed(2) : 'connect wallet'}
            {!walletConnected && ' · tap Connect Wallet (top bar)'}
          </p>
        ) : (
          <p className="hero-shop-page__balance hero-shop-page__balance--warn">
            USDC shop not configured — rebuild with VITE_MERCHANT_WALLET_ADDRESS
          </p>
        )
      }
    >
      <BattlePassPanel />

      <div className="hero-shop-grid">
        {availableSkins.map((skin) => {
          const owned = (player.ownedPremiumSkins ?? []).includes(skin.id);
          const equipped = equippedSkinId === skin.id;
          const needsUsdc = !owned && paymentsLive && walletConnected && !canAffordPremium;
          const arch = getArchetype(skin.archetype);

          return (
            <article
              key={skin.id}
              className={`hero-shop-card qc-panel hero-shop-card--premium ${equipped ? 'hero-shop-card--equipped' : ''} ${owned ? 'hero-shop-card--owned' : ''}`}
            >
              <HeroPortraitImage skin={skin} variant="portrait" portraitFit="contain" />
              <div className="hero-shop-card__body">
                <p className="hero-shop-card__class">
                  {arch?.icon} {skin.archetype} · {skin.gender}
                </p>
                <h3 className="hero-shop-card__name">{skin.name}</h3>
                <p className="hero-shop-card__tagline">{skin.tagline}</p>
                <p className="hero-shop-card__stats">
                  ATK +{skin.statBonus.attack} · DEF +{skin.statBonus.defense} · INT +
                  {skin.statBonus.intelligence} · AGI +{skin.statBonus.agility}
                </p>
                <p className="hero-shop-card__price">
                  {owned ? 'Owned · permanent' : `$${PREMIUM_HERO_USDC_COST} USDC`}
                </p>
                {!owned && paymentsLive && !walletConnected && (
                  <p className="hero-shop-card__hint">Connect wallet to pay with USDC.</p>
                )}
                {needsUsdc && (
                  <p className="hero-shop-card__hint">
                    Need {PREMIUM_HERO_USDC_COST} USDC in wallet (have {usdcBalance.toFixed(2)}).
                  </p>
                )}
                <Button
                  variant={equipped ? 'default' : 'primary'}
                  className="hero-shop-card__btn"
                  disabled={isProcessing || equipped}
                  onClick={() => purchaseAndEquip(skin.id)}
                >
                  {equipped ? 'Equipped' : owned ? 'Equip' : 'Unlock & equip'}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {message && (
        <p
          className={`hero-shop-page__feedback ${message.includes('equipped') || message.includes('demo') || message.includes('unlocked') || message.includes('Switched') ? 'hero-shop-page__feedback--ok' : 'hero-shop-page__feedback--err'}`}
        >
          {message}
        </p>
      )}
    </PageLayout>
  );
}
