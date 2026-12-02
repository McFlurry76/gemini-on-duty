# User Guide: Gemini on Duty

This short guide explains how to install, connect, and use Gemini on Duty every day.

## 1. Windows Requirement (One-Time)
Make sure **Node.js** (version 18 or newer) is installed on Windows. If you do not have it yet, download the LTS version from `https://nodejs.org` and install it.

## 2. Install the Browser Extension (One-Time)

### For Brave
1. Open Brave and go to `brave://extensions`
2. Turn on **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the `browser-extension` folder inside this project.
5. Click the puzzle icon in the top-right corner of Brave and pin **Gemini on Duty** so it is easy to open.

### For Microsoft Edge
1. Open Edge and go to `edge://extensions`
2. Turn on **Developer mode** on the left (or top) panel.
3. Click **Load unpacked**.
4. Select the `browser-extension` folder inside this project.
5. Click the puzzle icon in the top-right corner of Edge and show the extension icon in the toolbar.

---

## 3. Connect to Windows (One-Time)
1. Open the project folder and double-click `Start-Gemini-on-Duty.bat`.
2. When Node.js is installed, a black terminal window opens and automatically copies your **Pairing code** to the clipboard. Keep this window open while using the tool.
3. Click the **Gemini on Duty** icon in the top-right corner of Brave or Edge to open the side panel.
4. Click **Connection**, press `Ctrl+V` to paste the pairing code, then click **Save and Check Connection**.
5. If successful, the top badge changes to **Connected to Windows**.

---

## 4. Automatic Rules vs. Gemini Skills
By default, **Auto-enable rules in new chats** is turned ON in the side panel:
- **Zero-setup automatic mode:** Just start a new chat on `gemini.google.com` and type your request. On your first message in a new chat, the extension automatically attaches the Gemini on Duty rules.
- **Gemini Skills (`SKILL.md`) option:** If you want to save it permanently in Gemini's Skills menu, open the **Upload skill** dialog on `gemini.google.com` and click **Install Skill to Gemini** in the side panel (or click **Download SKILL.md** / use `gemini-skill/SKILL.md`).

---

## 5. Daily Use
1. Make sure the `Start-Gemini-on-Duty.bat` window is running.
2. Open `https://gemini.google.com` in Brave or Edge and start a new chat inside the **Gemini on Duty** Gem.
3. Open the **Gemini on Duty** side panel and check that the badges say **Connected to Windows** and **Gemini tab ready**.
4. Type your request as usual, for example:
   - "List the files on my Desktop."
   - "Create a text file on my Desktop named todo.txt."
   - "Open Notepad."
5. Whenever Gemini wants to touch your computer, an approval card appears in the side panel. Read the details first, then click **Allow and Run** or **Reject**.
6. The result from Windows is automatically sent back to Gemini so it can continue.

Note: If you ever use a regular chat without a Gem, you can still click **Send Opening Prompt** at the bottom of the Chat Setup card.

---

## 6. Using Local MCP Servers (Optional)
1. Copy `pc-bridge/mcp-servers.example.json` to `pc-bridge/mcp-servers.json`.
2. Add your local stdio MCP servers under `"mcpServers"` and remove `"enabled": false` (or set `"enabled": true`).
3. In the side panel under **MCP Tools**, click **Reload MCP**.
4. Check **Use in Gemini chat** on the servers you want to enable. Their tools will be included automatically when you start a new chat.

---

## 7. Troubleshooting
- If `Start-Gemini-on-Duty.bat` says Node.js is not installed: install Node.js LTS from `https://nodejs.org`, then run it again.
- If the status says **Not connected to Windows**: check that the `Start-Gemini-on-Duty.bat` window is still open.
- If the status says **Reload gemini.google.com tab**: refresh the Gemini page once.
- If Gemini forgets the format in a long chat: click **Send Rule Reminder** in the side panel.
- If a result is not sent automatically to Gemini: click **Send Again** or **Copy Result** and paste it manually.
