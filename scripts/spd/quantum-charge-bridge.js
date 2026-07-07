/**
 * Quantum Charge ↔ Shattered Pixel Dungeon embed bridge.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
(function () {
    const QC_SOURCE = 'quantum-charge-spd';
    const QC_TARGET = 'quantum-charge-spd';

    const params = new URLSearchParams(window.location.search);
    const embedded =
        params.get('embed') === 'quantum-charge' ||
        (typeof window !== 'undefined' && window.self !== window.top);

    function postToParent(type, payload) {
        if (!embedded || !window.parent || window.parent === window) {
            return;
        }
        window.parent.postMessage({ source: QC_SOURCE, type, payload }, '*');
    }

    function flattenInit(payload) {
        if (!payload || typeof payload !== 'object') {
            return null;
        }
        const power = payload.power || {};
        const gate = payload.dungeonLevel | 0;
        const gateLevel = gate > 0 ? gate : Math.max(1, parseInt(params.get('gate') || '1', 10) || 1);
        const targetDepth = (payload.targetDepth | 0) || 4 + gateLevel * 2;
        return {
            sessionId: payload.sessionId || null,
            dungeonLevel: gateLevel,
            targetDepth: targetDepth,
            archetype: payload.archetype || 'fighter',
            spdClass: payload.spdClass || 'WARRIOR',
            spdDisplayClass: payload.spdDisplayClass || payload.spdClass || 'WARRIOR',
            heroGender: payload.heroGender || 'male',
            ownedPremiumSkins: payload.ownedPremiumSkins || [],
            premiumUnlocked: payload.premiumUnlocked === true,
            premiumSkinId: payload.premiumSkinId || null,
            heroSkinId: payload.heroSkinId || payload.runHeroSkinId || null,
            runHeroSkinId: payload.runHeroSkinId || payload.heroSkinId || null,
            usePremium: payload.usePremium === true,
            hpBonus: power.hpBonus | 0,
            strBonus: power.strBonus | 0,
            defBonus: power.defBonus | 0,
            healthPotions: (payload.healthPotions | 0) || 0,
            manaPotions: (payload.manaPotions | 0) || 0,
            foodBuffId: payload.foodBuffId || null,
        };
    }

    function seedSessionFromQuery() {
        const gate = Math.max(1, parseInt(params.get('gate') || '1', 10) || 1);
        return {
            sessionId: null,
            dungeonLevel: gate,
            targetDepth: 4 + gate * 2,
            archetype: 'fighter',
            spdClass: 'WARRIOR',
            spdDisplayClass: 'WARRIOR',
            heroGender: 'male',
            ownedPremiumSkins: [],
            premiumUnlocked: false,
            premiumSkinId: null,
            heroSkinId: null,
            usePremium: false,
            hpBonus: 0,
            strBonus: 0,
            defBonus: 0,
            healthPotions: 0,
            manaPotions: 0,
            foodBuffId: null,
        };
    }

    window.__shpdQuantumCharge = {
        embedded: embedded,
        session: embedded ? seedSessionFromQuery() : null,
        notifyRunEnd: function (cleared, kills, depth, gold) {
            postToParent('run-end', {
                cleared: cleared === true,
                kills: kills | 0,
                depth: depth | 0,
                gold: gold | 0,
            });
        },
        notifyStats: function (kills, depth, gold) {
            postToParent('stats', {
                kills: kills | 0,
                depth: depth | 0,
                gold: gold | 0,
            });
        },
        notifyReady: function () {
            postToParent('ready', { version: 'quantum-charge-spd' });
        },
    };

    window.addEventListener('message', function (event) {
        const data = event.data;
        if (!data || data.target !== QC_TARGET) {
            return;
        }
        if (data.type === 'init') {
            window.__shpdQuantumCharge.session = flattenInit(data.payload);
        }
    });

    if (embedded) {
        window.addEventListener('load', function () {
            window.__shpdQuantumCharge.notifyReady();
        });
    }
})();
