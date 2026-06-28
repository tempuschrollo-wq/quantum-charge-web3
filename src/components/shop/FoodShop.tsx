import { useState } from 'react';
import { PixelButton } from '@/components/ui/PixelButton';
import { useFood } from '@/hooks/useFood';
import { formatFoodEffects } from '@/utils/buffs';
import { formatNumber } from '@/utils/gear';
import { getFoodById } from '@/data/foods';

export function FoodShop() {
  const { foods, gold, activeFoodBuff, isBuying, buyFood } = useFood();
  const [message, setMessage] = useState<string | null>(null);

  const activeFood = activeFoodBuff ? getFoodById(activeFoodBuff.foodId) : null;

  const handleBuy = async (foodId: string) => {
    setMessage(null);
    const result = await buyFood(foodId);
    setMessage(result.message);
  };

  return (
    <div className="food-shop">
      <p className="food-shop__intro">
        Food buffs apply to your next dungeon or field run. Tradeoffs can be powerful.
      </p>

      {activeFood && activeFoodBuff && (
        <p className="food-shop__active">
          Active: {activeFood.emoji} {activeFood.name} — {activeFoodBuff.runsLeft} run(s) left
        </p>
      )}

      <div className="food-shop__grid">
        {foods.map((food) => (
          <article key={food.id} className="food-shop__card">
            <div className="food-shop__card-head">
              <span className="food-shop__emoji">{food.emoji}</span>
              <div>
                <p className="food-shop__name">{food.name}</p>
                <p className="food-shop__price">{formatNumber(food.price)} Gold</p>
              </div>
            </div>
            <p className="food-shop__desc">{food.description}</p>
            <p className="food-shop__fx">{formatFoodEffects(food)}</p>
            <p className="food-shop__dur">{food.durationRuns} run(s)</p>
            <PixelButton
              variant="primary"
              className="food-shop__btn"
              disabled={isBuying || gold < food.price}
              onClick={() => handleBuy(food.id)}
            >
              {gold < food.price ? 'NOT ENOUGH GOLD' : 'BUY & EAT'}
            </PixelButton>
          </article>
        ))}
      </div>

      {message && (
        <p
          className={`food-shop__msg ${
            message.includes('ready') || message.includes('buff') ? 'food-shop__msg--ok' : 'food-shop__msg--err'
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
