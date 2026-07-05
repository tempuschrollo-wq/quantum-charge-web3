# Helius RPC setup (Quantum Charge VPS)

Quantum Charge talks to Solana for **$QUC deposits**, **USDC battle pass / hero purchases**, and **wallet balances**.  
Public RPCs (Ankr, `api.mainnet-beta.solana.com`) often return **403** from browsers. Use a **free Helius API key**.

---

## 1. Create a Helius account

1. Open **https://dashboard.helius.dev/signup** (or **https://helius.dev** → Sign up).
2. Sign up with **Google** or **email**.
3. Confirm email if asked.

Free tier is enough for this game (hundreds of thousands of credits/month).

---

## 2. Create a project & copy the API key

1. After login you land on **https://dashboard.helius.dev**.
2. Click **Create project** (or use the default project if one exists).
3. Set **Network** to **Mainnet** (not devnet).
4. Open the project → find **API Key** (sometimes labeled **RPC URL** or **API Keys** tab).
5. Copy the key. It looks like a UUID, for example:

   ```
   a1b2c3d4-e5f6-7890-abcd-ef1234567890
   ```

   That string **is** the API key. There is no separate “secret” — the whole UUID goes in the URL.

---

## 3. Put it in VPS `.env`

SSH to the server:

```bash
ssh quantumcharge@103.93.135.68
cd ~/quantum-charge
nano .env
```

Add or edit this line (paste **your** key, keep `mainnet-beta` network):

```env
VITE_SOLANA_NETWORK=mainnet-beta
VITE_SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=PASTE_YOUR_HELIUS_KEY_HERE
```

**Real example** (fake key):

```env
VITE_SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

Save (`Ctrl+O`, Enter, `Ctrl+X` in nano).

**Do not commit `.env` to GitHub** — it stays only on the VPS.

---

## 4. Rebuild (required)

`VITE_*` is baked at build time. After changing `.env`:

```bash
cd ~/quantum-charge
git pull origin main
bash scripts/vps-env-check.sh
npm run build
sudo systemctl reload nginx
```

If `npm run build` fails, fix the error before reloading nginx — otherwise the old broken bundle stays live.

---

## 5. Verify the key works (optional)

On the VPS:

```bash
curl -s https://mainnet.helius-rpc.com/?api-key=YOUR_KEY \
  -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'
```

Expected: `"result":"ok"` (not 403).

---

## FAQ

| Question | Answer |
|----------|--------|
| Where do I get the key? | **dashboard.helius.dev** → your Mainnet project → API Key |
| What is “the key”? | The UUID string Helius shows you (e.g. `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`) |
| Devnet? | No — game uses **mainnet-beta** and real $QUC / USDC |
| Still 403 after Helius? | Run `npm run build` again; check key is Mainnet; app also fails over to publicnode/drpc |
| Cost? | Free tier; upgrade only if you hit rate limits at scale |
