/**
 * Quantum Charge ↔ Shattered Pixel Dungeon embed bridge.
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Shattered Pixel Dungeon
 * Copyright (C) 2014-2026 Evan Debenham
 * Based on Pixel Dungeon by Watabou (GPLv3)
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

    function injectBrandBadge() {
        if (!embedded || document.getElementById('qc-brand-badge')) {
            return;
        }

        const style = document.createElement('style');
        style.textContent = `
            #qc-brand-badge {
                position: absolute;
                top: 8px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 20;
                pointer-events: none;
                padding: 6px 14px;
                border: 2px solid rgba(94, 234, 212, 0.85);
                background: rgba(10, 10, 18, 0.82);
                color: #5eead4;
                font-family: "Press Start 2P", "Courier New", monospace;
                font-size: 10px;
                letter-spacing: 0.08em;
                text-shadow: 0 0 8px rgba(94, 234, 212, 0.45);
                box-shadow: 0 0 0 1px rgba(167, 139, 250, 0.35), 0 8px 24px rgba(0, 0, 0, 0.55);
            }
            #qc-brand-sub {
                display: block;
                margin-top: 4px;
                font-size: 7px;
                color: rgba(232, 224, 240, 0.72);
                letter-spacing: 0.04em;
            }
        `;
        document.head.appendChild(style);

        const badge = document.createElement('div');
        badge.id = 'qc-brand-badge';
        badge.innerHTML = 'QUANTUM CHARGE<span id="qc-brand-sub">Shattered Pixel Dungeon</span>';

        const mount = function () {
            const shell = document.getElementById('game-container');
            if (!shell) {
                window.requestAnimationFrame(mount);
                return;
            }
            shell.appendChild(badge);
        };
        mount();
    }

    window.__shpdQuantumCharge = {
        embedded: embedded,
        session: null,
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
            window.__shpdQuantumCharge.session = data.payload || null;
        }
    });

    if (embedded) {
        window.addEventListener('load', function () {
            window.__shpdQuantumCharge.notifyReady();
        });
    }
})();
