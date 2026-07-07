/*
 * Quantum Charge Web3 — session payload from React parent (GPLv3).
 */

package com.shatteredpixel.shatteredpixeldungeon.quantumcharge;

import com.shatteredpixel.shatteredpixeldungeon.actors.hero.HeroClass;

public final class QuantumChargeSession {

	public String archetype = "fighter";
	public HeroClass spdClass = HeroClass.WARRIOR;
	public HeroClass spdDisplayClass = HeroClass.WARRIOR;
	public String heroGender = "male";
	public String runHeroSkinId;
	public boolean premiumUnlocked;
	public boolean usePremium;
	public String premiumSkinId;
	public int gateLevel = 1;
	public int targetDepth = 5;
	public boolean gateRunEnded;
	public int hpBonus;
	public int strBonus;
	public int defBonus;
	public int healthPotions;
	public int manaPotions;

	private static final QuantumChargeSession INSTANCE = new QuantumChargeSession();

	private QuantumChargeSession() {
	}

	public static QuantumChargeSession get() {
		return INSTANCE;
	}

	public static void applyInit(
			String archetype,
			String spdClassName,
			String spdDisplayClassName,
			String heroGender,
			String runHeroSkinId,
			boolean premiumUnlocked,
			boolean usePremium,
			String premiumSkinId,
			int gateLevel,
			int targetDepth,
			int hpBonus,
			int strBonus,
			int defBonus,
			int healthPotions,
			int manaPotions
	) {
		QuantumChargeSession s = get();
		s.archetype = archetype != null ? archetype : "fighter";
		s.spdClass = parseClass(spdClassName);
		s.spdDisplayClass = parseClass(spdDisplayClassName, s.spdClass);
		s.heroGender = heroGender != null ? heroGender : "male";
		s.runHeroSkinId = runHeroSkinId;
		s.premiumUnlocked = premiumUnlocked;
		s.usePremium = usePremium;
		s.premiumSkinId = premiumSkinId;
		s.gateLevel = Math.max(1, gateLevel);
		s.targetDepth = Math.max(4, targetDepth);
		s.gateRunEnded = false;
		s.hpBonus = Math.max(0, Math.min(15, hpBonus));
		s.strBonus = Math.max(0, Math.min(12, strBonus));
		s.defBonus = Math.max(0, Math.min(10, defBonus));
		s.healthPotions = Math.max(0, Math.min(15, healthPotions));
		s.manaPotions = Math.max(0, Math.min(15, manaPotions));
	}

	private static HeroClass parseClass(String name) {
		return parseClass(name, HeroClass.WARRIOR);
	}

	private static HeroClass parseClass(String name, HeroClass fallback) {
		if (name == null) {
			return fallback;
		}
		try {
			return HeroClass.valueOf(name);
		} catch (IllegalArgumentException e) {
			return fallback;
		}
	}

	public static boolean isHeroVisible(HeroClass cl) {
		if (!QuantumCharge.embedded()) {
			return true;
		}
		QuantumChargeSession s = get();
		return cl == s.spdClass;
	}

	public static boolean isHeroPlayable(HeroClass cl) {
		if (!QuantumCharge.embedded()) {
			return cl.isUnlocked();
		}
		return cl == get().spdClass;
	}

	public static boolean isPremiumHeroSlot(HeroClass cl) {
		return QuantumCharge.embedded() && cl == get().spdClass && get().usePremium;
	}

	public static boolean isPremiumLocked(HeroClass cl) {
		if (!QuantumCharge.embedded() || cl != get().spdClass) {
			return false;
		}
		return get().usePremium && !get().premiumUnlocked;
	}

	public static String premiumLockMessage() {
		return "Premium hero locked. Unlock heroes in Quantum Charge Hero Gallery.";
	}
}
