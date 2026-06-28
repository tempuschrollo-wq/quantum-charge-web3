/*
 * Quantum Charge Web3 — title screen background (GPLv3 derivative of Shattered Pixel Dungeon).
 */

package com.shatteredpixel.shatteredpixeldungeon.ui;

import com.shatteredpixel.shatteredpixeldungeon.Assets;
import com.watabou.gltextures.TextureCache;
import com.watabou.noosa.Image;

public class QuantumChargeTitleBackground extends Image {

	public QuantumChargeTitleBackground(float viewWidth, float viewHeight) {
		super(TextureCache.get(Assets.Interfaces.QUANTUM_CHARGE_TITLE));
		float cover = Math.max(viewWidth / width, viewHeight / height);
		scale.set(cover, cover);
		x = (viewWidth - width * cover) / 2f;
		y = (viewHeight - height * cover) / 2f;
	}
}
