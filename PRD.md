# PRD: Quantum Charge

**Product Name**: Quantum Charge  
**Token Ticker**: $QUC  
**Document Version**: 1.0  
**Date**: 27 Juni 2026  
**Status**: Draft

---

## 1. Document Purpose & Instructions for AI (Cursor)

### 1.1 Role of Cursor
Cursor harus bertindak sebagai **Senior Game Systems Designer + Blockchain Engineer** yang berpengalaman dalam:
- Game design untuk Web3 / pump.fun projects
- Tokenomic design dengan mekanisme burn & utility
- Anti-bot & anti-cheat system
- Hybrid on-chain & off-chain architecture

### 1.2 Rules for Cursor
Sebelum melakukan perubahan kode atau menambahkan fitur, Cursor **WAJIB** melakukan hal berikut:

1. Baca ulang bagian terkait di PRD ini.
2. Pastikan perubahan sesuai dengan **Core Philosophy** dan **Tokenomic Goals**.
3. Cek apakah perubahan tersebut berpotensi membuka celah botting atau exploit.
4. Pertimbangkan dampak terhadap supply token dan burn mechanism.
5. Jika ada ketidakjelasan atau konflik, tanyakan kepada user terlebih dahulu sebelum mengimplementasikan.

**Jangan pernah** mengusulkan fitur yang melemahkan token sink atau mempermudah farming tanpa upgrade gear.

---

## 2. Vision & Goals

### 2.1 Vision
Membangun game Semi-Idle RPG berbasis Web3 yang memiliki **tokenomic kuat**, di mana token memiliki utility nyata melalui sistem upgrade gear, sekaligus menciptakan effort yang sehat bagi player untuk mendapatkan dan menggunakan token.

### 2.2 Goals
- Memberikan pengalaman bermain yang menyenangkan dengan sistem progression yang jelas.
- Menciptakan **token sink** yang efektif melalui sistem upgrade gear.
- Membangun kepercayaan player melalui transparansi (terutama informasi burn token).
- Meminimalisir botting dan farming berlebihan.
- Mendukung model pump.fun (bisa launch cepat dengan mekanik yang terasa).

### 2.3 Success Metrics (Launch Phase)
- Player melakukan upgrade gear minimal 1x dalam 48 jam pertama.
- Jumlah token yang di-burn mencapai minimal 15-20% dari total token yang di-claim dalam 7 hari pertama.
- Player merasa ada "effort" untuk bisa withdraw dalam jumlah signifikan.

---

## 3. Core Philosophy

- Token ($QUC) **hanya bisa diperoleh** dari menyelesaikan Dungeon.
- Upgrade Gear adalah **mekanisme utama burn token**.
- Sistem dirancang agar player yang ingin withdraw dalam jumlah besar harus **burn token** terlebih dahulu.
- Transparansi burn token menjadi bagian penting dari pengalaman bermain.
- Anti-bot menjadi prioritas tinggi sejak hari pertama.

---

## 4. Game Mechanics & Logic

### 4.1 Currency System

| Currency | Source                  | Utility                          | Withdraw | Notes |
|----------|-------------------------|----------------------------------|----------|-------|
| Gold     | Kill mobs + Dungeon     | Beli item dasar, Swap ke Token   | No       | In-game currency |
| $QUC     | Clear Dungeon           | Upgrade Gear (Burn)              | Yes      | Main Token |
| EXP      | Kill mobs + Dungeon     | Player Level                     | No       | Progression |

**Aturan Penting**:
- Token **tidak** bisa didapat dari sistem idle biasa.
- Token generation dikontrol ketat melalui Dungeon.

### 4.2 Dungeon System

Dungeon adalah sumber utama token dan progression.

- Dungeon memiliki beberapa Level.
- Gear saat ini hanya cukup kuat sampai **Dungeon Level 2**.
- Untuk mengakses Dungeon Level 3 dan seterusnya, player **wajib** meningkatkan level gear menggunakan $QUC.
- Dungeon dirancang scalable.

### 4.3 Gear & Upgrade System

Player memiliki 4 slot gear utama:
- Weapon
- Helmet
- Armor
- Boots

**Aturan Upgrade**:
- Hanya bisa di-upgrade menggunakan **$QUC**.
- Setiap upgrade meningkatkan stat gear secara signifikan.
- Harga upgrade bersifat **scalable** (semakin tinggi level, biaya semakin mahal).

**Contoh Skala Harga Upgrade** (akan disesuaikan saat balancing):

| From Level → To Level | Estimasi Biaya (USD) | Tujuan |
|-----------------------|----------------------|--------|
| 1 → 2                 | ~0.15$               | Entry |
| 2 → 3                 | ~0.45$               | - |
| 3 → 4                 | ~1.10$               | - |
| 4 → 5                 | ~2.40$               | Mulai terasa |
| 5 → 6                 | ~5.00$               | - |

**Tujuan Desain**:
Player yang ingin withdraw ~20$ harus menghabiskan kurang lebih 20$ dalam bentuk token untuk upgrade gear. Artinya player perlu earn minimal ~40$ worth of token sebelum bisa withdraw dengan nyaman.

### 4.4 Burn & Transparency

- Setiap upgrade gear = **Token di-burn secara permanen**.
- Game **wajib menampilkan** informasi berikut:
  - **Total Token Burned (Global)**: Jumlah seluruh $QUC yang sudah di-burn oleh semua player.
  - **Personal Burn**: Jumlah token yang sudah di-burn oleh player tersebut.
- Informasi ini harus mudah diakses dan jelas.

---

## 5. Tokenomic & Economic Design

### 5.1 Token Flow

1. Player menyelesaikan Dungeon → Mendapat $QUC.
2. Player menggunakan $QUC untuk upgrade gear → Token di-burn.
3. Player dapat menarik sisa $QUC ke wallet (minimum 20$).

### 5.2 Burn Philosophy

Burn token melalui upgrade gear bertujuan untuk:
- Mengurangi supply token secara organik.
- Memberikan utility nyata pada token.
- Menciptakan hubungan antara effort bermain dengan nilai token.

### 5.3 Withdraw Rule

- Minimum withdraw: **20 USD** (hard requirement).
- Tujuan: Meningkatkan effort dan mengurangi botting transaksi kecil.

---

## 6. Anti-Bot & Security

Sistem anti-bot dibangun dalam beberapa lapisan:

| Layer                    | Implementasi                              | Tujuan |
|--------------------------|-------------------------------------------|--------|
| Dungeon Gate             | Gear hanya cukup sampai Level 2           | Membatasi akses cepat |
| Upgrade Requirement      | Harus burn token untuk naik level gear    | Meningkatkan cost bot |
| Minimum Withdraw         | 20 USD                                    | Mengurangi bot kecil |
| No Passive Token         | Token hanya dari dungeon                  | Mencegah auto farm |
| Server-side Validation   | Perhitungan dungeon & reward di backend   | Mencegah client-side cheat |

---

## 7. Player Journey

1. Player login menggunakan Solana Wallet.
2. Memulai dengan Gear Level 1.
3. Bermain di Dungeon Level 1 untuk mendapatkan Gold & Exp.
4. Mendapatkan $QUC dari clear dungeon.
5. Melakukan upgrade gear menggunakan $QUC.
6. Membuka akses ke Dungeon Level 2.
7. Mengulangi proses upgrade untuk membuka dungeon level lebih tinggi.
8. Melakukan Withdraw setelah memenuhi syarat minimum.

---

## 8. Technical Requirements

### 8.1 Recommended Tech Stack

| Layer           | Technology                    | Reason |
|-----------------|-------------------------------|--------|
| Frontend        | React + Vite + TypeScript     | Performa & Developer Experience |
| Styling         | Tailwind CSS                  | Cepat & konsisten |
| Backend         | Supabase                      | Real-time database + Auth |
| Smart Contract  | Anchor (Solana)               | Withdraw & On-chain interaction |
| Hosting         | Vercel                        | Frontend deployment |

### 8.2 Architecture Approach
- **Hybrid Architecture** (Off-chain + On-chain)
  - Player progress, Gold, Exp, dan balance $QUC disimpan di Supabase.
  - Withdraw dilakukan melalui Smart Contract.
  - Transfer token dari wallet ke game juga didukung.

---

## 9. Out of Scope (Phase 1)

- Multiplayer / Co-op
- Crafting system kompleks
- Pet / Mount system
- Leaderboard kompetitif yang rumit
- End-game content yang dalam

---

## 10. References & Sources

Cursor disarankan untuk membaca referensi berikut saat merancang atau mengimplementasikan fitur:

- **Tokenomic & Burn Mechanism**
  - "Token Utility and Burn Mechanics in Web3 Games" (various game design articles)
  - Axie Infinity & Stepn burn & utility model (sebagai referensi)

- **Anti-Bot & Anti-Cheat**
  - "Designing Anti-Bot Systems in Online Games" – GDC Talks
  - Server-side validation best practices

- **Hybrid On-chain / Off-chain Architecture**
  - "Hybrid Game Architecture for Web3 Games" (articles from Delphi Digital, Game7, dll)
  - Best practices dari game seperti Parallel, Shrapnel, dan Pixels

- **Game Design**
  - "The Art of Game Design" – Jesse Schell (khususnya chapter tentang progression & reward)
  - Dungeon design principles dari game seperti Diablo & Hades

---

## 11. Document Control

| Version | Date          | Changes                     | Author |
|---------|---------------|-----------------------------|--------|
| 1.0     | 27 Juni 2026  | Initial Draft               | Grok   |

---

**Catatan Akhir**:
Dokumen ini menjadi sumber kebenaran utama untuk pengembangan Quantum Charge. Setiap fitur yang diusulkan harus merujuk kembali ke dokumen ini.

## 12. Database Schema (Supabase)

Berikut adalah skema database utama yang dibutuhkan:

### 12.1 Tabel Utama

#### `players`
| Column              | Type          | Description                          | Notes |
|---------------------|---------------|--------------------------------------|-------|
| id                  | uuid          | Primary Key                          | - |
| wallet_address      | text          | Solana wallet address                | Unique |
| username            | text          | Nama player (opsional)               | - |
| level               | integer       | Level player                         | Default 1 |
| exp                 | bigint        | Experience point                     | - |
| gold                | bigint        | Gold balance                         | - |
| quc_balance         | bigint        | $QUC balance di dalam game           | - |
| created_at          | timestamptz   | Waktu pembuatan akun                 | - |
| last_login          | timestamptz   | Waktu login terakhir                 | - |

#### `player_gears`
| Column              | Type          | Description                          | Notes |
|---------------------|---------------|--------------------------------------|-------|
| id                  | uuid          | Primary Key                          | - |
| player_id           | uuid          | Foreign Key ke players               | - |
| slot                | text          | weapon / helmet / armor / boots      | - |
| gear_level          | integer       | Level gear saat ini                  | Default 1 |
| updated_at          | timestamptz   | Waktu terakhir di-upgrade            | - |

#### `dungeon_progress`
| Column              | Type          | Description                          | Notes |
|---------------------|---------------|--------------------------------------|-------|
| id                  | uuid          | Primary Key                          | - |
| player_id           | uuid          | Foreign Key                          | - |
| dungeon_level       | integer       | Level dungeon tertinggi yang dibuka  | - |
| highest_cleared     | integer       | Dungeon level tertinggi yang sudah clear | - |
| total_clears        | integer       | Total dungeon yang sudah diselesaikan | - |

#### `token_burns`
| Column              | Type          | Description                          | Notes |
|---------------------|---------------|--------------------------------------|-------|
| id                  | uuid          | Primary Key                          | - |
| player_id           | uuid          | Foreign Key                          | - |
| amount_burned       | bigint        | Jumlah $QUC yang di-burn             | - |
| burn_type           | text          | upgrade_gear                         | - |
| gear_slot           | text          | weapon / helmet / armor / boots      | Nullable |
| gear_level          | integer       | Level gear setelah upgrade           | - |
| burned_at           | timestamptz   | Waktu burn                           | - |

#### `dungeon_logs` (Opsional untuk anti-cheat)
| Column              | Type          | Description                          | Notes |
|---------------------|---------------|--------------------------------------|-------|
| id                  | uuid          | Primary Key                          | - |
| player_id           | uuid          | Foreign Key                          | - |
| dungeon_level       | integer       | Level dungeon yang dimainkan         | - |
| cleared             | boolean       | Apakah berhasil clear                | - |
| reward_quc          | bigint        | Jumlah $QUC yang didapat             | - |
| played_at           | timestamptz   | Waktu bermain                        | - |

---

## 13. Smart Contract Requirements

### 13.1 Fungsi Utama yang Harus Ada

Smart contract (menggunakan Anchor di Solana) minimal harus mendukung fitur berikut:

| Function              | Deskripsi                                      | Prioritas |
|-----------------------|------------------------------------------------|---------|
| `claim_quc`           | Withdraw $QUC dari in-game balance ke wallet   | Tinggi  |
| `deposit_quc`         | Transfer $QUC dari wallet ke dalam game        | Tinggi  |
| `burn_quc`            | Record burn token (bisa off-chain dulu)        | Sedang  |
| `get_burn_stats`      | Mengambil data total burn (global)             | Sedang  |

### 13.2 Catatan Penting Smart Contract

- Withdraw (`claim_quc`) harus memiliki **minimum amount** (sesuai aturan 20$).
- Semua transaksi withdraw harus tercatat dengan jelas.
- Smart contract **tidak perlu** menyimpan seluruh logic game (hanya untuk withdraw & deposit).
- Burn logic utama tetap dilakukan di backend (Supabase) untuk performa dan kontrol.

### 13.3 Rekomendasi Implementasi

- Gunakan **Anchor framework**.
- Buat program sederhana dengan 2–3 instruction utama di fase launch.
- Simpan data burn history di backend, bukan semua di on-chain (untuk efisiensi biaya).

---

## 14. UI/UX Requirements (Non-Negotiable)

### 14.1 Visual Style

**Gaya visual game ini harus mengikuti gaya pixel art klasik**, mirip dengan:

- **Ragnarok Online (RO)**
- **RavenQuest**
- **Cambria**

**Aturan Visual:**
- Menggunakan **pixel art** dengan resolusi rendah sampai menengah.
- Warna yang gelap dan atmosferik (dungeon vibe).
- UI harus terasa seperti game RPG klasik tahun 2000-an, bukan modern clean UI.
- Font harus mendukung nuansa retro / pixel (bisa pakai font pixel atau custom).
- Animasi harus smooth tapi tetap dalam batas pixel art.

### 14.2 Layout & UX Principles

- **Main Screen** harus menampilkan:
  - Karakter player + 4 slot gear yang jelas
  - Dungeon selection
  - Token balance ($QUC) + Gold
  - Total Burned information (global)
- **Upgrade Gear** harus terasa satisfying (efek visual saat upgrade berhasil).
- Informasi burn token harus **mudah dilihat** dan tidak disembunyikan.
- Semua aksi penting (upgrade, masuk dungeon, withdraw) harus memiliki feedback yang jelas.

### 14.3 Hal yang Dilarang di UI/UX

- Tidak boleh menggunakan desain modern / clean UI (flat design, neumorphism, dll).
- Tidak boleh menggunakan 3D model atau high-resolution art.
- Tidak boleh mengubah gaya visual menjadi lebih modern tanpa persetujuan.

---

## 15. References & Sources (Updated)

Cursor disarankan membaca referensi berikut:

**Game Design & Pixel Art:**
- "The Art of Game Design" – Jesse Schell
- GDC Talks tentang Dungeon Design & Progression Systems
- Visual style reference: Ragnarok Online, RavenQuest, Cambria

**Tokenomic & Burn:**
- Token utility model dari game Axie Infinity dan Pixels
- Artikel tentang sustainable tokenomic di Web3 games (Delphi Digital, Game7)

**Anti-Bot & Architecture:**
- "Server Authoritative Game Architecture" best practices
- Hybrid on-chain/off-chain architecture dari game Parallel dan Shrapnel

**Smart Contract:**
- Anchor documentation[](https://www.anchor-lang.com/)
- Solana Cookbook – Token & Account management

---

**Catatan Akhir:**
Bagian UI/UX bersifat **non-negotiable**. Semua keputusan desain visual harus mengikuti gaya pixel art klasik seperti yang disebutkan di atas.

## 16. Archetype System

### 16.1 Filosofi Archetype
Archetype adalah identitas dasar player yang menentukan:
- Stat dasar
- Jenis senjata utama
- Playstyle dan tradeoff
- Efisiensi dalam dungeon tertentu

Archetype dirancang agar memiliki keunikan masing-masing, sehingga player merasa punya pilihan yang bermakna.

### 16.2 Daftar Archetype

#### Archetype Utama (Launch)

| Archetype | Senjata Utama | Fokus Stat          | Playstyle                  | Tradeoff                          | Status   |
|-----------|---------------|---------------------|----------------------------|-----------------------------------|----------|
| **Fighter**   | Sword         | ATK & DEF           | Tanky, damage dealer       | Lambat dalam farming Gold         | Launch   |
| **Archer**    | Bow           | ATK & Agility       | Ranged, fast clear         | Rendah defense                    | Launch   |
| **Mage**      | Staff         | INT & Magic Damage  | High burst, area damage    | Mahal upgrade, fragile            | Launch   |

#### Archetype Coming Soon

| Archetype     | Senjata Utama     | Status       | Catatan |
|---------------|-------------------|--------------|--------|
| **Assassin**  | Dagger            | Coming Soon  | High burst, low defense |
| **Naturalist**| Nature Staff      | Coming Soon  | Support / Healer        |
| **Guardian**  | Shield + Hammer   | Coming Soon  | Pure Tank               |
| **Poker**     | Cards / Relic     | Coming Soon  | Utility / Debuff        |

### 16.3 Stat Dasar per Archetype

Setiap Archetype memiliki **stat dasar berbeda** yang mempengaruhi:
- Damage output
- Survival
- Farming efficiency

Contoh stat dasar (akan di-balance lebih lanjut):

| Archetype | Base ATK | Base DEF | Base INT | Agility | Special Trait |
|-----------|----------|----------|----------|---------|---------------|
| Fighter   | Tinggi   | Tinggi   | Rendah   | Rendah  | Bonus DEF saat upgrade |
| Archer    | Sedang   | Rendah   | Rendah   | Tinggi  | Bonus Gold dari dungeon |
| Mage      | Rendah   | Rendah   | Tinggi   | Sedang  | Bonus token reward |

### 16.4 Ganti Archetype

- Player **bisa mengganti Archetype** setelah memilih pertama kali.
- Biaya ganti Archetype: **5$ dalam bentuk $QUC** (burn).
- Ganti Archetype akan **mereset level gear** ke Level 1 (opsional, bisa didiskusikan).

### 16.5 Dampak Archetype terhadap Gameplay

- Setiap Archetype memiliki **tradeoff** yang jelas.
- Archetype mempengaruhi **efisiensi farming** di dungeon tertentu.
- Archetype **tidak mempengaruhi jenis gear** yang bisa dipakai (semua Archetype bisa pakai 4 slot gear yang sama).
- Archetype mempengaruhi **stat growth** saat naik level.

### 16.6 Implementasi Teknis

- Archetype disimpan di tabel `players` (kolom `archetype`).
- Stat dasar dihitung berdasarkan Archetype + level player.
- Perubahan Archetype dicatat di tabel `archetype_history` (untuk tracking).