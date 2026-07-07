#!/usr/bin/env python3
"""Generate Quantum Charge community whitepaper PDF."""

from __future__ import annotations

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    HRFlowable,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "Quantum_Charge_Whitepaper.pdf"

# Clean print palette
INK = colors.HexColor("#111827")
BODY = colors.HexColor("#374151")
MUTED = colors.HexColor("#6b7280")
ACCENT = colors.HexColor("#0f766e")
RULE = colors.HexColor("#d1d5db")
TABLE_HEAD = colors.HexColor("#f3f4f6")
TABLE_ALT = colors.HexColor("#fafafa")
WHITE = colors.white


def draw_page_footer(canv: canvas.Canvas, doc) -> None:
    w, _ = A4
    canv.saveState()
    canv.setStrokeColor(RULE)
    canv.setLineWidth(0.5)
    canv.line(2 * cm, 1.8 * cm, w - 2 * cm, 1.8 * cm)
    canv.setFillColor(MUTED)
    canv.setFont("Helvetica", 8)
    canv.drawString(2 * cm, 1.2 * cm, "Quantum Charge  ·  quantumcharge.fun")
    canv.drawRightString(w - 2 * cm, 1.2 * cm, f"Page {canv.getPageNumber()}")
    canv.restoreState()


def cover_page(canv: canvas.Canvas, doc) -> None:
    w, h = A4
    canv.saveState()

    canv.setFillColor(INK)
    canv.setFont("Helvetica-Bold", 32)
    canv.drawCentredString(w / 2, h - 8 * cm, "Quantum Charge")

    canv.setFont("Helvetica-Bold", 22)
    canv.setFillColor(ACCENT)
    canv.drawCentredString(w / 2, h - 9.2 * cm, "White Paper")

    canv.setStrokeColor(RULE)
    canv.setLineWidth(1)
    canv.line(5 * cm, h - 10 * cm, w - 5 * cm, h - 10 * cm)

    canv.setFillColor(BODY)
    canv.setFont("Helvetica", 13)
    canv.drawCentredString(w / 2, h - 11.2 * cm, "Semi-Idle Pixel RPG on Solana")

    canv.setFillColor(MUTED)
    canv.setFont("Helvetica", 11)
    canv.drawCentredString(w / 2, h - 12.4 * cm, "Version 1.0  ·  July 2026")

    canv.setFont("Helvetica", 10)
    canv.drawCentredString(w / 2, 4.5 * cm, "quantumcharge.fun")

    canv.setFont("Helvetica-Oblique", 9)
    canv.drawCentredString(
        w / 2,
        3.5 * cm,
        "Reflects the live game build — not speculative tokenomics.",
    )
    canv.restoreState()
    canv.showPage()


def styles() -> dict:
    base = getSampleStyleSheet()
    return {
        "h1": ParagraphStyle(
            "h1",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=18,
            textColor=INK,
            spaceAfter=10,
            spaceBefore=4,
        ),
        "h2": ParagraphStyle(
            "h2",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            textColor=ACCENT,
            spaceAfter=8,
            spaceBefore=14,
        ),
        "body": ParagraphStyle(
            "body",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=10.5,
            leading=15,
            textColor=BODY,
            alignment=TA_JUSTIFY,
            spaceAfter=8,
        ),
        "bullet": ParagraphStyle(
            "bullet",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=10.5,
            leading=14,
            textColor=BODY,
            leftIndent=14,
            bulletIndent=0,
            spaceAfter=4,
        ),
        "muted": ParagraphStyle(
            "muted",
            parent=base["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=9,
            textColor=MUTED,
            spaceAfter=10,
        ),
        "cover_sub": ParagraphStyle(
            "cover_sub",
            fontName="Helvetica",
            fontSize=11,
            textColor=MUTED,
            alignment=TA_CENTER,
        ),
    }


def bullet(text: str, st: dict) -> Paragraph:
    return Paragraph(f"• {text}", st["bullet"])


def table(data: list[list[str]], col_widths: list[float]) -> Table:
    t = Table(data, colWidths=col_widths, hAlign="LEFT")
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), TABLE_HEAD),
                ("TEXTCOLOR", (0, 0), (-1, 0), INK),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("TEXTCOLOR", (0, 1), (-1, -1), BODY),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, TABLE_ALT]),
                ("GRID", (0, 0), (-1, -1), 0.4, RULE),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    return t


def build_story(st: dict) -> list:
    s: list = []

    s.append(Paragraph("Executive Summary", st["h1"]))
    s.append(
        Paragraph(
            "<b>Quantum Charge</b> is a semi-idle pixel-art RPG on Solana powered by the "
            "<b>$QUC</b> utility token. Players connect a wallet, choose an archetype, upgrade "
            "gear, hunt monsters for Gold and EXP, and descend through <b>Dungeon Gates</b> — "
            "full roguelike runs built on <i>Shattered Pixel Dungeon</i> — to earn $QUC. "
            "Progression is designed around meaningful gear burns, energy-limited dungeon runs, "
            "and transparent on-chain deposits and withdrawals.",
            st["body"],
        )
    )
    s.append(
        Paragraph(
            "Unlike generic idle token games, $QUC is <b>not</b> farmed from casual monster "
            "kills. Dungeon clears are the primary token source. Gold funds the in-game merchant; "
            "premium heroes and the Battle Pass are purchased with <b>USDC</b> via Phantom.",
            st["body"],
        )
    )

    s.append(Paragraph("What’s Live Today", st["h2"]))
    for item in [
        "Phantom / Solflare wallet connect (mobile + desktop)",
        "Three playable archetypes: Fighter, Archer, Mage",
        "Four-slot gear upgrades with permanent $QUC burns",
        "Monster Fields — semi-idle hunting for Gold &amp; EXP",
        "10 Dungeon Gates — Shattered Pixel Dungeon roguelike embed",
        "Hero Gallery — premium skins ($5 USDC each)",
        "Battle Pass ($10 USDC) — Julio hero + bonus max energy",
        "Merchant — potions, food buffs, supplies for dungeon runs",
        "Leaderboards — seasonal $QUC prize pools",
        "$QUC deposit from Phantom → in-game balance; withdraw to wallet",
    ]:
        s.append(bullet(item, st))

    s.append(Paragraph("Core Gameplay Loop", st["h2"]))
    s.append(
        Paragraph(
            "<b>Connect → Create Character → Hunt &amp; Upgrade → Enter Dungeon Gate → "
            "Earn $QUC → Burn on Gear → Repeat</b>",
            st["body"],
        )
    )
    s.append(
        Paragraph(
            "Monster Fields provide always-on progression (Gold, EXP, player level). "
            "Dungeon Gates are the high-stakes layer: each run costs <b>7 Energy</b>, triggers a "
            "<b>30-minute cooldown</b> after exit, and pays $QUC when you reach the gate depth "
            "or claim victory inside the roguelike.",
            st["body"],
        )
    )

    s.append(Paragraph("Characters &amp; Archetypes", st["h2"]))
    s.append(
        table(
            [
                ["Archetype", "Weapon", "SPD Class", "Identity"],
                ["Fighter", "Sword", "Warrior", "Frontline melee"],
                ["Archer", "Bow", "Huntress", "Ranged precision"],
                ["Mage", "Staff", "Mage", "Arcane damage"],
            ],
            [3.2 * cm, 2.5 * cm, 3 * cm, 6.5 * cm],
        )
    )
    s.append(Spacer(1, 10))
    s.append(
        Paragraph(
            "At the Dungeon Gate, players pick any <b>owned hero</b> (base or premium) for that "
            "run — Maria, Andre, Julio, Gremory, Roxxy, and more. Class and gender match in-game: "
            "female heroes render with female sprites; mage picks play as Mage, archer as Huntress, "
            "etc. Changing archetype later costs a <b>$QUC burn</b> (~$5 USD equivalent).",
            st["body"],
        )
    )

    s.append(Paragraph("Gear System", st["h2"]))
    s.append(
        Paragraph(
            "Four equipment slots: <b>Weapon, Helmet, Armor, Boots</b> (levels 1–10). "
            "All slots share the same upgrade cost curve per level — there is no separate "
            "4× sword multiplier. Higher gear unlocks deeper Dungeon Gates.",
            st["body"],
        )
    )
    s.append(
        table(
            [
                ["Upgrade", "Est. USD", "Purpose"],
                ["Lv 1 → 2", "~$0.15", "Entry burn"],
                ["Lv 2 → 3", "~$0.45", "Early progression"],
                ["Lv 3 → 4", "~$1.10", "Unlock Gate 3+"],
                ["Lv 4 → 5", "~$2.40", "Mid-game sink"],
                ["Lv 5 → 6", "~$5.00", "Serious investment"],
                ["Lv 6+", "Scales up", "End-game gates"],
            ],
            [3.5 * cm, 3 * cm, 8.7 * cm],
        )
    )
    s.append(Spacer(1, 8))
    s.append(
        Paragraph(
            "Every upgrade permanently <b>burns $QUC</b>. Global and personal burn totals are "
            "visible in-game for transparency.",
            st["body"],
        )
    )

    s.append(PageBreak())
    s.append(Paragraph("Dungeon Gates", st["h1"]))
    s.append(
        Paragraph(
            "The dungeon is the real <i>Shattered Pixel Dungeon</i> — procedural floors, fog of war, "
            "and permadeath runs — embedded in Quantum Charge via TeaVM. Ten gates scale difficulty, "
            "gear requirements, and $QUC payouts.",
            st["body"],
        )
    )
    s.append(
        table(
            [
                ["Gate", "Zone", "Gear Req.", "$QUC Clear Range"],
                ["D1", "Crystal Cavern", "Lv 1+", "50 – 100"],
                ["D2", "Shadow Depths", "Lv 2+", "120 – 200"],
                ["D3", "Quantum Rift", "Lv 3+", "300 – 500"],
                ["D5", "Abyss Core", "Lv 5+", "1,000 – 1,500"],
                ["D10", "Quantum Throne", "Lv 10", "8,000 – 12,000"],
            ],
            [1.5 * cm, 4.5 * cm, 2.5 * cm, 5.7 * cm],
        )
    )
    s.append(Spacer(1, 10))
    for item in [
        "Select gate level and hero side-by-side before entering",
        "Up to 15 health + 15 mana potions transfer from merchant stock into the SPD backpack",
        "One active food buff applies per run (no stacking; buying new food replaces the old buff)",
        "Premium hero stats boost combat power inside the dungeon",
        "Reach target depth or find the amulet for maximum $QUC payout",
    ]:
        s.append(bullet(item, st))

    s.append(Paragraph("Energy System", st["h2"]))
    s.append(
        Paragraph(
            "Base players hold <b>10 max Energy</b>; Battle Pass owners get <b>20</b>. "
            "Each dungeon run costs <b>7 Energy</b>. Energy regenerates from EXP "
            "(300 EXP = 1 Energy). This limits bot farming and gives value to the Battle Pass.",
            st["body"],
        )
    )

    s.append(Paragraph("Merchant &amp; Gold Economy", st["h2"]))
    s.append(
        Paragraph(
            "<b>Gold</b> comes from Monster Fields and dungeon runs. Spend it at the Merchant on:",
            st["body"],
        )
    )
    for item in [
        "Health &amp; Mana potion packs — carried into dungeon runs",
        "Food buffs — +stats for 1–3 runs (one buff active at a time)",
        "Future consumables as the economy expands",
    ]:
        s.append(bullet(item, st))

    s.append(Paragraph("Hero Gallery &amp; Battle Pass", st["h2"]))
    s.append(
        table(
            [
                ["Item", "Price", "Benefit"],
                ["Premium Hero", "$5 USDC", "Permanent skin + stat bonus + SPD appearance"],
                ["Battle Pass", "$10 USDC", "Julio (fighter premium) + 10 bonus max Energy"],
            ],
            [4 * cm, 3 * cm, 8.2 * cm],
        )
    )
    s.append(Spacer(1, 8))
    s.append(
        Paragraph(
            "USDC payments go to the merchant wallet on-chain via Phantom. "
            "These purchases do <b>not</b> burn $QUC — they fund development and live ops.",
            st["body"],
        )
    )

    s.append(Paragraph("Leaderboards", st["h2"]))
    s.append(
        Paragraph(
            "Seasonal leaderboards track <b>Dungeon $QUC earned</b> and <b>Player Level</b>. "
            "Top 3 in each category receive in-game $QUC prizes (10,000 / 5,000 / 3,000 per category). "
            "Battle Pass ownership may be required for leaderboard entry during competitive seasons.",
            st["body"],
        )
    )

    s.append(PageBreak())
    s.append(Paragraph("$QUC Token", st["h1"]))
    s.append(
        Paragraph(
            "<b>Ticker:</b> QUC &nbsp;·&nbsp; <b>Chain:</b> Solana (SPL) &nbsp;·&nbsp; "
            "<b>Type:</b> In-game utility token",
            st["body"],
        )
    )

    s.append(Paragraph("How You Earn $QUC", st["h2"]))
    for item in [
        "Clearing Dungeon Gates (primary source)",
        "Leaderboard season rewards",
        "Promotional events (limited)",
    ]:
        s.append(bullet(item, st))
    s.append(
        Paragraph(
            "<b>Monster Fields do not mint $QUC.</b> Idle hunting is for Gold, EXP, and levels only.",
            st["body"],
        )
    )

    s.append(Paragraph("How $QUC Is Spent (Burns)", st["h2"]))
    for item in [
        "Gear upgrades — permanent burn, tracked on-chain in database",
        "Archetype change — ~$5 USD equivalent burn",
    ]:
        s.append(bullet(item, st))

    s.append(Paragraph("Deposits &amp; Withdrawals", st["h2"]))
    s.append(
        Paragraph(
            "Players hold $QUC in Phantom (e.g. from Pump.fun or DEX). To use it in-game, "
            "deposit to your Quantum Charge balance via an on-chain transfer to the game treasury. "
            "Withdrawals return $QUC to your connected Phantom wallet.",
            st["body"],
        )
    )
    for item in [
        "Minimum withdrawal: <b>$20 USD</b> equivalent in $QUC (not Level 10)",
        "Deposit requires SOL for network fees",
        "In-game balance and Phantom wallet are separate — deposit bridges them",
    ]:
        s.append(bullet(item, st))

    s.append(Paragraph("What This White Paper Is Not", st["h2"]))
    s.append(
        Paragraph(
            "Some early drafts described Quantum Charge as a pure idle clicker with five gear "
            "rarities, leggings slot, 1B fixed allocations, 4% withdrawal tax burns, and Level 10 "
            "unlock gates. <b>Those do not match the live build.</b> This document is aligned with "
            "the shipped game at quantumcharge.fun.",
            st["body"],
        )
    )

    s.append(Paragraph("Roadmap (Honest)", st["h2"]))
    s.append(
        table(
            [
                ["Status", "Feature"],
                ["✓ Live", "SPD dungeon embed, hero picker, mobile wallet, USDC shop"],
                ["✓ Live", "Energy system, leaderboards, merchant potions in dungeon"],
                ["In progress", "Anchor smart-contract hardening for treasury"],
                ["Planned", "Additional archetypes (Assassin, Guardian, …)"],
                ["Planned", "Marketplace, guilds, seasonal events"],
            ],
            [2.5 * cm, 12.7 * cm],
        )
    )

    s.append(Spacer(1, 16))
    s.append(HRFlowable(width="100%", color=RULE, thickness=0.5))
    s.append(Spacer(1, 8))
    s.append(
        Paragraph(
            "<b>Disclaimer:</b> $QUC is a utility token for Quantum Charge gameplay. "
            "This is not financial advice. Crypto assets are volatile. "
            "Always verify contract addresses and play at quantumcharge.fun.",
            st["muted"],
        )
    )
    s.append(
        Paragraph(
            "Shattered Pixel Dungeon © Evan Debenham — GPL-3.0 embed. "
            "Quantum Charge is an independent adaptation.",
            st["muted"],
        )
    )

    return s


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    st = styles()

    doc = SimpleDocTemplate(
        str(OUT),
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2.2 * cm,
        bottomMargin=2 * cm,
        title="Quantum Charge White Paper",
        author="Quantum Charge",
    )

    def on_page(canv, doc):
        if canv.getPageNumber() == 1:
            return
        draw_page_footer(canv, doc)

    doc.build(build_story(st), onFirstPage=cover_page, onLaterPages=on_page)
    public_copy = ROOT / "public" / "Quantum_Charge_Whitepaper.pdf"
    if OUT.exists():
        public_copy.write_bytes(OUT.read_bytes())
        print(f"Copied to {public_copy}")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
