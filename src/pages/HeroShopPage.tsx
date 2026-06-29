import { PageLayout } from '@/components/ui/PageLayout';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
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
    isOfflineMode,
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
      title="Premium hero gallery"
      subtitle={`Unlock any hero — equipping switches your class & look. Owning any premium hero unlocks free archetype swapping.${
        !paymentsLive && !isOfflineMode ? ' Pre-live: unlock free until merchant wallet is set.' : ''
      }`}
      className="hero-shop-page"
      actions={
        paymentsLive ? (
          <p className="hero-shop-page__balance">
            Wallet USDC: {walletConnected ? usdcBalance.toFixed(2) : 'connect wallet'}
          </p>
        ) : undefined
      }
    >
      <div className="hero-shop-grid">
        {availableSkins.map((skin) => {
          const owned = (player.ownedPremiumSkins ?? []).includes(skin.id);
          const equipped = equippedSkinId === skin.id;
          const locked =
            !owned && paymentsLive && (!walletConnected || !canAffordPremium) && !equipped;
          const arch = getArchetype(skin.archetype);

          return (
            <article
              key={skin.id}
              className={`hero-shop-card qc-panel hero-shop-card--premium ${equipped ? 'hero-shop-card--equipped' : ''} ${owned ? 'hero-shop-card--owned' : ''}`}
            >
              <HeroPortraitImage skin={skin} variant="portrait" />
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
                <Button
                  variant={equipped ? 'default' : 'primary'}
                  className="hero-shop-card__btn"
                  disabled={isProcessing || equipped || locked}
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
