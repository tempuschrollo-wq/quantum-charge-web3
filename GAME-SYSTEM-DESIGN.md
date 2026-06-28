# Quantum Charge - Game System Design

**Nama Game**: Quantum Charge  
**Token**: $QUC (Quantum Charge)  
**Tipe Game**: Semi-Idle RPG + Dungeon Progression  
**Tujuan Utama**: Pump.fun style game dengan tokenomic yang kuat dan anti-bot mechanism

---

## 1. Core Philosophy

- Token ($QUC) **hanya bisa didapat** dari menyelesaikan Dungeon.
- Upgrade Gear adalah **satu-satunya cara burn token** di fase awal.
- Sistem dirancang untuk menciptakan **effort** dan **value accrual** ke token.
- Player yang ingin withdraw dalam jumlah signifikan harus **burn token** untuk upgrade gear.
- Transparansi burn token menjadi bagian penting dari game.

---

## 2. Currency System

| Currency | Cara Mendapatkan              | Fungsi Utama                          | Bisa Withdraw? | Keterangan |
|----------|-------------------------------|---------------------------------------|----------------|----------|
| **Gold** | Kill mob + Clear Dungeon      | Beli item dasar, swap ke token        | Tidak          | In-game currency |
| **$QUC** | Clear Dungeon (reward)        | Upgrade Gear (burn)                   | Ya             | Token utama |
| **Exp**  | Kill mob + Clear Dungeon      | Naik level player                     | Tidak          | Progression |

**Catatan Penting**:
- Token **tidak** didapat dari idle biasa.
- Token generation dikontrol melalui Dungeon.

---

## 3. Dungeon System

Dungeon menjadi sumber utama token dan progression.

- Setiap Dungeon memiliki **Level**.
- Gear saat ini hanya cukup kuat sampai **Dungeon Level 2**.
- Untuk masuk Dungeon Level 3 ke atas, player **wajib upgrade gear** menggunakan $QUC.
- Dungeon dirancang scalable untuk konten masa depan.

**Contoh Dungeon Scaling**:

| Dungeon Level | Gear Requirement | Token Reward | Difficulty | Catatan |
|---------------|------------------|--------------|------------|--------|
| Level 1       | Gear Lv.1        | Rendah       | Mudah      | Entry point |
| Level 2       | Gear Lv.2        | Sedang       | Sedang     | - |
| Level 3       | Gear Lv.3+       | Tinggi       | Sulit      | Butuh upgrade |
| Level 4+      | Gear Lv.4+       | Sangat Tinggi| Sangat Sulit | Future content |

---

## 4. Gear & Upgrade System (Token Sink)

Player memiliki **4 slot gear**:
- Weapon
- Helmet
- Armor
- Boots

### Aturan Upgrade:
- Upgrade **hanya bisa dilakukan menggunakan $QUC**.
- Setiap upgrade meningkatkan stat gear.
- Harga upgrade dibuat **scalable** (semakin tinggi level, semakin mahal).

### Contoh Skala Harga Upgrade:

| Gear Level | Estimasi Biaya dalam USD | Keterangan |
|------------|---------------------------|----------|
| 1 → 2      | ~0.15$                    | Entry level |
| 2 → 3      | ~0.45$                    | - |
| 3 → 4      | ~1.10$                    | - |
| 4 → 5      | ~2.40$                    | Mulai terasa |
| 5 → 6      | ~5.00$                    | - |

**Tujuan Desain**:
- Player yang ingin withdraw ~20$ harus **burn kurang lebih 20$ dalam bentuk token** untuk upgrade gear.
- Secara tidak langsung, player harus earn **minimal ~40$ worth of token** sebelum bisa withdraw dengan nyaman.

---

## 5. Tokenomic & Burn Information

### Burn Mechanism:
- Setiap upgrade gear = **Token di-burn**.
- Burn bersifat **permanent** dan mengurangi supply token.

### Informasi yang Harus Ditampilkan di Game:

- **Total Token Burned (Global)**: Jumlah seluruh $QUC yang sudah di-burn oleh seluruh player.
- **Personal Burn**: Jumlah token yang sudah di-burn oleh player tersebut.
- Informasi ini harus **jelas dan mudah diakses** untuk membangun trust.

---

## 6. Withdraw System

- **Minimum Withdraw**: 20 USD (hard requirement sejak launch).
- Player bisa **withdraw** $QUC dari in-game balance ke wallet.
- Player juga bisa **top-up** $QUC dari wallet ke dalam game (transfer token ke in-game balance).

**Tujuan Minimum Withdraw**:
- Menciptakan effort yang lebih tinggi.
- Mengurangi botting dan transaksi kecil yang tidak berarti.

---

## 7. Player Journey (Flow)

1. **Login** menggunakan Solana Wallet.
2. **Mulai dengan Gear Level 1**.
3. **Farm Gold & Exp** di Dungeon Level 1.
4. **Kumpulkan $QUC** dari clear dungeon.
5. **Upgrade Gear** menggunakan $QUC (burn token).
6. Buka akses ke **Dungeon Level 2**.
7. Ulangi proses upgrade untuk membuka Dungeon Level 3+.
8. **Withdraw** token setelah mencapai minimum 20 USD.

---

## 8. Anti-Bot & Effort Mechanism

| Mekanisme              | Cara Kerja                              | Tingkat Efektivitas |
|------------------------|-----------------------------------------|---------------------|
| Dungeon Gate           | Gear hanya cukup sampai Level 2         | Tinggi |
| Upgrade Cost           | Harus burn token untuk naik gear level  | Tinggi |
| Minimum Withdraw       | 20 USD                                  | Sedang - Tinggi |
| No Idle Token          | Token hanya dari dungeon                | Tinggi |
| Server-side Calculation| Dungeon & reward dihitung di backend    | Sangat Tinggi |

---

## 9. Technical Architecture (Rekomendasi)

| Layer           | Teknologi              | Fungsi |
|-----------------|------------------------|--------|
| Frontend        | React + Vite + Tailwind| Game UI |
| Backend         | Supabase               | Player data, Gold, Exp, Dungeon progress |
| Token Balance   | Hybrid (Supabase + Smart Contract) | In-game balance + On-chain |
| Withdraw        | Smart Contract (Anchor) | On-chain claim |
| Dungeon Logic   | Backend (Supabase)     | Server-side calculation (anti-bot) |

---

## 10. Catatan Tambahan

- Sistem ini dirancang agar **supply token** tetap terjaga melalui burn mechanism.
- Fokus utama adalah menciptakan **utility** dan **effort** pada token.
- Desain ini bersifat scalable untuk penambahan fitur di masa depan (Dungeon Level lebih tinggi, gear tier baru, dll).
- Visual dan UI dapat di-improve secara bertahap setelah mekanik dasar berjalan.

---

**Status Dokumen**: Draft v1  
**Tanggal**: 27 Juni 2026