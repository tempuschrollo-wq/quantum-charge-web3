/*
 * Quantum Charge Web3 — Shattered Pixel Dungeon integration (GPLv3).
 * Copyright (C) 2026 Quantum Charge contributors.
 */

package com.shatteredpixel.shatteredpixeldungeon.quantumcharge;

import com.shatteredpixel.shatteredpixeldungeon.Dungeon;
import com.shatteredpixel.shatteredpixeldungeon.Statistics;
import com.shatteredpixel.shatteredpixeldungeon.actors.hero.Hero;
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

	public static void applyRunBonuses(Hero hero) {
		if (!embedded() || hero == null) {
			return;
		}
		QuantumChargeSession s = QuantumChargeSession.get();
		hero.HTBoost += s.hpBonus;
		hero.STR += s.strBonus;
		hero.updateHT(true);
	}
}
