/*
 * Quantum Charge Web3 — Shattered Pixel Dungeon integration (GPLv3).
 * Copyright (C) 2026 Quantum Charge contributors.
 */

package com.shatteredpixel.shatteredpixeldungeon.quantumcharge;

import com.shatteredpixel.shatteredpixeldungeon.Dungeon;
import com.shatteredpixel.shatteredpixeldungeon.Statistics;
import com.shatteredpixel.shatteredpixeldungeon.actors.hero.Hero;
import com.shatteredpixel.shatteredpixeldungeon.actors.hero.HeroClass;
import com.shatteredpixel.shatteredpixeldungeon.items.potions.PotionOfHealing;
import com.shatteredpixel.shatteredpixeldungeon.items.potions.PotionOfMindVision;
import com.shatteredpixel.shatteredpixeldungeon.sprites.HeroSprite;
import com.watabou.noosa.Game;

public final class QuantumCharge {

	private QuantumCharge() {
	}

	public static boolean embedded() {
		return Game.platform != null && Game.platform.quantumChargeEmbedded();
	}

	public static void notifyRunEnd(boolean cleared) {
		if (!embedded()) {
			return;
		}
		Game.platform.notifyQuantumChargeRunEnd(
				cleared,
				Statistics.enemiesSlain,
				Dungeon.depth,
				Statistics.goldCollected
		);
	}

	public static void notifyStats() {
		if (!embedded()) {
			return;
		}
		Game.platform.notifyQuantumChargeStats(
				Statistics.enemiesSlain,
				Dungeon.depth,
				Statistics.goldCollected
		);
	}

	/** Called after each floor load in embed mode — syncs stats and ends run at gate depth. */
	public static void onFloorEntered() {
		if (!embedded()) {
			return;
		}
		notifyStats();
		QuantumChargeSession s = QuantumChargeSession.get();
		if (s.gateRunEnded || Dungeon.depth < s.targetDepth) {
			return;
		}
		s.gateRunEnded = true;
		notifyRunEnd(false);
	}

	public static void applyRunBonuses(Hero hero) {
		if (!embedded() || hero == null) {
			return;
		}
		QuantumChargeSession s = QuantumChargeSession.get();
		hero.HTBoost += s.hpBonus;
		hero.STR += s.strBonus;
		hero.updateHT(true);
		grantStartingPotions(hero, s);
	}

	/** Apply gender / skin appearance without changing gameplay class */
	public static void applyHeroAppearance(HeroSprite sprite) {
		if (!embedded() || sprite == null || Dungeon.hero == null) {
			return;
		}
		QuantumChargeSession s = QuantumChargeSession.get();
		HeroClass display = s.spdDisplayClass != null ? s.spdDisplayClass : s.spdClass;
		if (display != Dungeon.hero.heroClass) {
			sprite.disguise(display);
		}
	}

	private static void grantStartingPotions(Hero hero, QuantumChargeSession s) {
		for (int i = 0; i < s.healthPotions; i++) {
			PotionOfHealing potion = new PotionOfHealing();
			if (!potion.collect(hero.belongings.backpack)) {
				break;
			}
		}
		for (int i = 0; i < s.manaPotions; i++) {
			PotionOfMindVision potion = new PotionOfMindVision();
			if (!potion.collect(hero.belongings.backpack)) {
				break;
			}
		}
	}
}
