#!/usr/bin/env python3
"""Generate Quantum Charge Referral Program overview PDF."""

from __future__ import annotations

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "Quantum_Charge_Referral_Program.pdf"

INK = colors.HexColor("#111827")
BODY = colors.HexColor("#374151")
MUTED = colors.HexColor("#6b7280")
ACCENT = colors.HexColor("#0f766e")
RULE = colors.HexColor("#d1d5db")
TABLE_HEAD = colors.HexColor("#f3f4f6")
TABLE_ALT = colors.HexColor("#fafafa")
WHITE = colors.white

GALLERY_HEROES = [
    ["Andre", "Fighter", "Male", "$5 USDC"],
    ["Gremory", "Fighter", "Female", "$5 USDC"],
    ["Will", "Archer", "Male", "$5 USDC"],
    ["Maria", "Archer", "Female", "$5 USDC"],
    ["Loki", "Mage", "Male", "$5 USDC"],
    ["Roxxy", "Mage", "Female", "$5 USDC"],
]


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

    canv.setFont("Helvetica-Bold", 20)
    canv.setFillColor(ACCENT)
    canv.drawCentredString(w / 2, h - 9.2 * cm, "Referral Program")

    canv.setStrokeColor(RULE)
    canv.setLineWidth(1)
    canv.line(4.5 * cm, h - 10 * cm, w - 4.5 * cm, h - 10 * cm)

    canv.setFillColor(BODY)
    canv.setFont("Helvetica", 12)
    canv.drawCentredString(w / 2, h - 11.2 * cm, "Invite friends. Earn premium heroes.")

    canv.setFillColor(MUTED)
    canv.setFont("Helvetica", 11)
    canv.drawCentredString(w / 2, h - 12.5 * cm, "Program overview  ·  July 2026")

    canv.setFont("Helvetica-Oblique", 9)
    canv.drawCentredString(
        w / 2,
        3.8 * cm,
        "Design document — rollout pending in-game implementation.",
    )
    canv.drawCentredString(w / 2, 3.0 * cm, "quantumcharge.fun")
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
        "callout": ParagraphStyle(
            "callout",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=11,
            textColor=INK,
            spaceAfter=10,
            spaceBefore=6,
        ),
    }


def bullet(text: str, st: dict) -> Paragraph:
    return Paragraph(f"• {text}", st["bullet"])


def data_table(data: list[list[str]], col_widths: list[float]) -> Table:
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

    s.append(Paragraph("Program Summary", st["h1"]))
    s.append(
        Paragraph(
            "The <b>Quantum Charge Referral Program</b> rewards players who bring real "
            "adventurers into the game. Share your personal link; when friends join and "
            "prove they are active holders of <b>$QUC</b>, you unlock <b>free premium hero "
            "selections</b> from the Hero Gallery.",
            st["body"],
        )
    )
    s.append(
        Paragraph(
            "<b>Important:</b> Referral rewards do <b>not</b> include the Premium Battle Pass. "
            "Julio, leaderboard entry, and the +10 energy cap remain a separate <b>$10 USDC</b> "
            "purchase — so referrers still buy the pass to compete for seasonal prizes.",
            st["callout"],
        )
    )

    s.append(Paragraph("Reward — every 10 verified referrals", st["h2"]))
    s.append(
        Paragraph(
            "For each milestone of <b>10 qualified referrals</b>, the referrer may "
            "<b>choose any 2 premium heroes</b> from the Hero Gallery (normally <b>$5 USDC</b> "
            "each). Heroes are permanent account unlocks — same perks as a paid purchase, "
            "including free archetype swapping once any premium hero is owned.",
            st["body"],
        )
    )
    s.append(
        data_table(
            [["Milestone", "Reward", "Approx. value"]]
            + [
                ["10 verified invites", "Pick 2 gallery heroes", "~$10 USDC"],
                ["20 verified invites", "Pick 2 more gallery heroes", "~$10 USDC"],
                ["30 verified invites", "Pick 2 more gallery heroes", "~$10 USDC"],
            ],
            [4.5 * cm, 5.5 * cm, 3.2 * cm],
        )
    )
    s.append(Spacer(1, 8))
    s.append(
        Paragraph(
            "Heroes already owned are skipped — you pick from remaining gallery options. "
            "<b>Julio</b> (Battle Pass exclusive) is <b>not</b> part of referral rewards.",
            st["body"],
        )
    )

    s.append(Paragraph("Eligible gallery heroes", st["h2"]))
    s.append(
        data_table(
            [["Hero", "Class", "Gender", "Shop price"]] + GALLERY_HEROES,
            [3 * cm, 2.8 * cm, 2.5 * cm, 3.9 * cm],
        )
    )

    s.append(Paragraph("How it works", st["h2"]))
    for step in [
        "Connect your Solana wallet and create a character at quantumcharge.fun.",
        "Open the Referral panel and copy your unique link (e.g. quantumcharge.fun?ref=YOURCODE).",
        "Share with friends — they must use the link <b>before</b> creating their character.",
        "When an invitee becomes <b>verified</b>, they count toward your milestone progress.",
        "At 10 / 20 / 30 … verified referrals, claim your hero picks in-game (no USDC charge).",
    ]:
        s.append(bullet(step, st))

    s.append(Paragraph("What counts as a verified referral?", st["h2"]))
    s.append(
        Paragraph(
            "A referral is <b>verified</b> only when <b>all</b> conditions below are met:",
            st["body"],
        )
    )
    for item in [
        "New wallet — no existing Quantum Charge account before signup.",
        "Referral code applied at <b>character creation</b> (cannot be added later).",
        "In-game balance reached at least <b>1,000 $QUC</b> from gameplay and/or deposit.",
        "Proof of activity — at least <b>one completed dungeon run</b> or a confirmed on-chain deposit.",
        "Account aged at least <b>48 hours</b> from creation (anti-bot buffer).",
        "Different wallet from the referrer — no self-referrals.",
    ]:
        s.append(bullet(item, st))
    s.append(
        Paragraph(
            "Verification uses server-side balance and activity logs. Client-side edits do not count.",
            st["muted"],
        )
    )

    s.append(PageBreak())
    s.append(Paragraph("What referrals do not grant", st["h1"]))
    for item in [
        "<b>Premium Battle Pass</b> ($10 USDC) — Julio, +10 energy, Season 1 leaderboard entry.",
        "In-game $QUC balance (referrers earn heroes, not token airdrops).",
        "Julio or any Battle Pass–exclusive content.",
        "Retroactive credit for players who joined before the program launches.",
    ]:
        s.append(bullet(item, st))

    s.append(Paragraph("Why heroes instead of Battle Pass?", st["h2"]))
    s.append(
        Paragraph(
            "Premium heroes are a strong growth incentive (~$10 value per 10 invites) while "
            "keeping the Battle Pass as the gateway to <b>competitive seasons</b> and Julio. "
            "Referrers who want the <b>10M $QUC leaderboard</b> still purchase the pass — "
            "referrals grow the player base; the pass funds ranked competition.",
            st["body"],
        )
    )

    s.append(Paragraph("Anti-abuse &amp; fair play", st["h2"]))
    for item in [
        "One referrer per invitee — attribution is permanent.",
        "Sybil farms (many wallets, one person) may be disqualified after review.",
        "Deposit-and-withdraw cycling does not count unless peak balance rules are satisfied.",
        "Quantum Charge reserves the right to revoke rewards for fraud or ToS violations.",
        "Referral stats and milestone claims are auditable on the server.",
    ]:
        s.append(bullet(item, st))

    s.append(Paragraph("Battle Pass vs Referral — quick compare", st["h2"]))
    s.append(
        data_table(
            [
                ["", "Referral reward", "Battle Pass ($10 USDC)"],
                ["Cost to player", "Free (growth milestone)", "$10 USDC"],
                ["Premium heroes", "2 gallery picks / 10 verified", "Julio included"],
                ["Max energy +10", "No", "Yes"],
                ["Leaderboard entry", "No", "Yes"],
                ["Archetype swap perk", "Yes (via owned heroes)", "Yes"],
            ],
            [4.2 * cm, 5.3 * cm, 4.7 * cm],
        )
    )

    s.append(Spacer(1, 14))
    s.append(Paragraph("Rollout status", st["h2"]))
    s.append(
        Paragraph(
            "This document describes the <b>intended</b> referral program. In-game referral links, "
            "progress tracking, and hero claim flows will ship in a future update after database "
            "migrations and QA. Follow official Discord / X for the launch date.",
            st["body"],
        )
    )
    s.append(
        Paragraph(
            "<b>Disclaimer:</b> Program rules may be adjusted before launch. $QUC is a gameplay "
            "utility token. This is not financial advice. Play at quantumcharge.fun.",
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
        title="Quantum Charge Referral Program",
        author="Quantum Charge",
    )

    def on_page(canv, doc):
        if canv.getPageNumber() == 1:
            return
        draw_page_footer(canv, doc)

    doc.build(build_story(st), onFirstPage=cover_page, onLaterPages=on_page)

    public_copy = ROOT / "public" / "Quantum_Charge_Referral_Program.pdf"
    if OUT.exists():
        public_copy.write_bytes(OUT.read_bytes())
        print(f"Copied to {public_copy}")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
