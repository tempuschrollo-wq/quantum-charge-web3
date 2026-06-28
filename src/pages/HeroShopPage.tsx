import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import { PixelButton } from '@/components/ui/PixelButton';
import { useHeroShop } from '@/hooks/useHeroShop';
import { useUsdcBalance } from '@/hooks/useUsdcBalance';
import {
  PREMIUM_HERO_USDC_COST,
  skinMatchesPlayer,
} from '@/lib/characters/heroSkins';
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
      <div className="raven-page raven-page--empty">
        <p>Create your character first to unlock premium heroes.</p>
      </div>
    );
  }

  const playerArch = getArchetype(player.archetype);

  return (
    <div className="hero-shop-page">
      <div className="hero-shop-page__intro raven-panel">
        <div>
          <h2 className="hero-shop-page__heading">Premium Hero Gallery</h2>
          <p className="hero-shop-page__desc">
            Premium heroes are permanent. Owning any premium hero unlocks free archetype swapping.
            Your class: {playerArch?.icon} {playerArch?.name} ({player.gender}).
            {!paymentsLive && !isOfflineMode && ' Pre-live: unlock free until merchant wallet is set.'}
          </p>
        </div>
        {paymentsLive && (
          <p className="hero-shop-page__balance">
            Wallet USDC: {walletConnected ? usdcBalance.toFixed(2) : 'connect wallet'}
          </p>
        )}
      </div>

      <div className="hero-shop-grid">
        {availableSkins.map((skin) => {
          const owned = (player.ownedPremiumSkins ?? []).includes(skin.id);
          const equipped = equippedSkinId === skin.id;
          const compatible = skinMatchesPlayer(skin, player.archetype!, player.gender!);
          const locked =
            !owned && compatible && paymentsLive && (!walletConnected || !canAffordPremium) && !equipped;
          const arch = getArchetype(skin.archetype);

          return (
            <article
              key={skin.id}
              className={`hero-shop-card hero-shop-card--premium ${equipped ? 'hero-shop-card--equipped' : ''} ${owned ? 'hero-shop-card--owned' : ''} ${!compatible ? 'hero-shop-card--incompatible' : ''}`}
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
                  {owned ? 'OWNED · Permanent' : `$${PREMIUM_HERO_USDC_COST} USDC`}
                </p>
                <PixelButton
                  variant={equipped ? 'default' : 'primary'}
                  className="hero-shop-card__btn"
                  disabled={isProcessing || equipped || locked || (!compatible && !owned)}
                  onClick={() => purchaseAndEquip(skin.id)}
                >
                  {!compatible && !owned
                    ? 'WRONG CLASS'
                    : equipped
                      ? 'EQUIPPED'
                      : owned
                        ? 'EQUIP'
                        : 'UNLOCK & EQUIP'}
                </PixelButton>
              </div>
            </article>
          );
        })}
      </div>

      {message && (
        <p
          className={`hero-shop-page__feedback ${message.includes('equipped') || message.includes('demo') || message.includes('Switched') ? 'hero-shop-page__feedback--ok' : 'hero-shop-page__feedback--err'}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
