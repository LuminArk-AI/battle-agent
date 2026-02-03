# Fix: Push as LuminArk-AI (not BRNNO-Tech)

Git is using **GitHub CLI (gh)**, and `gh` is logged in as **BRNNO-Tech**. So all GitHub pushes use that account.

---

## Fix 1: Switch GitHub CLI to LuminArk-AI (best if you’re okay using LuminArk for Git)

In PowerShell or Command Prompt:

```bash
gh auth logout
```

Then:

```bash
gh auth login
```

- Choose **GitHub.com**
- Choose **HTTPS**
- Choose **Login with a web browser**
- When the browser opens, sign in with your **LuminArk-AI** account (not BRNNO-Tech)
- Approve the device

Then push:

```bash
cd d:\battle-agent
git push -u origin main
```

After this, `gh` (and so Git for GitHub) will use LuminArk-AI until you run `gh auth login` again and log in as someone else.

---

## Fix 2: Use a Personal Access Token (PAT) for this repo only

If you want to keep BRNNO-Tech as the default in `gh` and only use LuminArk-AI for this repo:

1. **Create a PAT for LuminArk-AI**
   - Go to https://github.com/settings/tokens (while signed in as **LuminArk-AI**).
   - **Generate new token (classic)**.
   - Name it e.g. `battle-agent push`.
   - Enable scope **repo**.
   - Generate and **copy the token** (you won’t see it again).

2. **Push using the token once** (replace `YOUR_PAT` with the token):

   ```bash
   cd d:\battle-agent
   git push https://LuminArk-AI:YOUR_PAT@github.com/LuminArk-AI/battle-agent.git main
   ```

   That one push uses LuminArk-AI. Your remote stays `origin`; we’re just overriding the URL for this command so Git doesn’t use `gh`/BRNNO-Tech.

3. **Optional:** To avoid typing the PAT again, you can cache it for this repo (Git will ask once, then remember):

   ```bash
   git config --local credential.https://github.com.helper manager
   git push -u origin main
   ```
   When prompted:
   - Username: `LuminArk-AI`
   - Password: paste your PAT

---

## Summary

- **Fix 1:** Change the global GitHub login to LuminArk-AI with `gh auth logout` and `gh auth login`. Easiest if you’re fine using LuminArk-AI for GitHub from this machine.
- **Fix 2:** Keep BRNNO-Tech as default and push this repo once (or more) with a LuminArk-AI PAT in the URL, or store the PAT in the credential helper for this repo only.

After either fix, BRNNO-Tech won’t be used for this repo unless you add that account as a collaborator or log `gh` back in as BRNNO-Tech.
