# RicoBot in a codespace

This codespace is a cloud computer that GitHub runs for you. RicoBot and its AI tools (Claude Code and Codex) run here, so you can use RicoBot from an iPad with no Mac or PC.

## First time

1. Wait for the codespace to finish building. The first build takes about 10 to 15 minutes. Later starts take under a minute.
2. A terminal shows **"Open this link on your iPad"**. Tap the link. If you don't see it, open the menu (☰) > **Terminal** > **New Terminal** and type:

   ```
   bash deploy/codespace/welcome.sh
   ```

3. The link opens RicoBot and pairs your iPad with it.
4. In Safari tap **Share** > **Add to Home Screen** to get the gold RicoBot icon.
5. In RicoBot open **Settings** and sign in to Claude (or ChatGPT for Codex) with your own plan.

## The Rico Crew team

Five bots (Scout, Designer, Builder, Guard and Research) with three channels, working under your Chief of Staff. RicoBot adds them by itself the first time it starts; delete the team and it stays deleted. To bring an existing team up to date after a `git pull` (new skills, newer mascots unless you picked your own), type `bash deploy/codespace/add-team.sh`. It never duplicates bots. The team is described in `teams/rico-studio.md`.

## Getting an update

When new RicoBot changes are on GitHub (new mascots, fixes):

1. In the Terminal type `git pull`.
2. Tap the blue **Codespaces** button at the bottom left and choose **Rebuild Container**. It takes about 10 to 15 minutes. Your bots, chats, sign-ins and paired iPad are kept.
3. When it's back, type `bash deploy/codespace/add-team.sh` to update the team.
4. New Home Screen icon? Delete the old RicoBot icon from your Home Screen, open RicoBot in Safari and **Add to Home Screen** again. iPadOS keeps the old picture until you do.

## Every day after that

- Open **github.com/codespaces** and tap this codespace to start it, then open RicoBot from your Home Screen.
- GitHub stops an idle codespace after 30 minutes. While it's stopped, RicoBot and its bots are stopped too. You can raise the limit to 4 hours in **GitHub Settings** > **Codespaces** > **Default idle timeout**.
- Your bots, chats and sign-ins are kept while the codespace is stopped.

## Cost

GitHub gives personal accounts a free monthly allowance of Codespaces time and storage. This codespace uses the smallest machine (2 cores), which is about 60 hours a month on the free allowance. Check **github.com/settings/billing** to see what you've used.

## If something goes wrong

- **The page says RicoBot is still starting.** Wait a minute and reload.
- **The link has expired.** Run `bash deploy/codespace/welcome.sh` again for a new one.
- **RicoBot's own log:** `tail -50 /tmp/ricobot/server.log`
