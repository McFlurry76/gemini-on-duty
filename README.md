<p align="center">
  <img src="assets/banner.jpg" alt="Gemini on Duty: human-approved bridge between Gemini Web and your Windows PC" width="100%">
</p>

<p align="center">
  <strong>English</strong> &nbsp;|&nbsp; <a href="README.id.md">Bahasa Indonesia</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.3.0-1E40AF?style=for-the-badge" alt="Version 0.3.0">
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Windows 10 and 11">
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 18 or newer">
  <img src="https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Manifest V3">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Brave-supported-FB542B?style=flat-square&logo=brave&logoColor=white" alt="Brave">
  <img src="https://img.shields.io/badge/Edge-supported-0078D7?style=flat-square&logo=microsoftedge&logoColor=white" alt="Microsoft Edge">
  <img src="https://img.shields.io/badge/Gemini-Web-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini Web">
  <img src="https://img.shields.io/badge/MCP-supported-0F766E?style=flat-square" alt="MCP Supported">
  <img src="https://img.shields.io/badge/every%20action-needs%20your%20approval-15803D?style=flat-square" alt="Every action needs your approval">
  <img src="https://img.shields.io/badge/runs-100%25%20locally-1A1C1E?style=flat-square" alt="Runs locally">
  <img src="https://img.shields.io/badge/language-English%20%7C%20Indonesia-D97706?style=flat-square" alt="English and Indonesian">
</p>

---

## What is Gemini on Duty?

Gemini on Duty lets the chat on **gemini.google.com** work with your Windows PC. You ask Gemini for something ("list my Desktop", "create todo.txt"), and a card pops up in the browser side panel. You read it, then press **Allow** or **Reject**. Nothing touches your computer before you say yes.

It has two parts:

| Part | What it does | Where it lives |
|---|---|---|
| **Browser extension** | Reads Gemini's requests, shows the approval card, sends the result back to the chat | `browser-extension/` |
| **Windows companion** | A small local program that does the approved action on your PC | `pc-bridge/` and `Start-Gemini-on-Duty.bat` |

```mermaid
flowchart LR
    A["You ask Gemini"] --> B["Gemini writes an action request"]
    B --> C["Extension shows an approval card"]
    C -->|Allow| D["Windows companion runs it"]
    C -->|Reject| E["Gemini is told it was declined"]
    D --> F["Result goes back to the chat"]
```

## Why use it?

Gemini in the browser cannot see your files. Without this tool you copy text out of folders, paste it into the chat, then copy Gemini's answer back by hand. Gemini on Duty removes that back and forth and keeps you in charge.

| Benefit | What it means for you |
|---|---|
| **No more copy and paste** | Gemini reads a file or lists a folder itself. The result lands in the chat on its own. |
| **You stay in control** | Every request waits for your Allow or Reject. You see the exact path or command first. |
| **Real work, not just advice** | Gemini can create the file, open the app or run the command, instead of only telling you how. |
| **Works with the Gemini you already use** | No extra account, no API key and no new chat app. It runs inside gemini.google.com. |
| **Your files stay on your PC** | The companion only listens on your own computer. Gemini sees a file only when you approve reading it. |
| **Set up once** | Rules are added to your first message automatically, so there is nothing to paste each time. |
| **Easy to inspect** | The code is small and open. Every run, rejection and failure is listed in the panel history. |

### Good fit if you want to

- Ask Gemini to tidy up or summarize a document without uploading it by hand.
- Turn a chat answer into a real file on your Desktop in one click.
- Check your PC specs, open an app or run a quick command by asking in plain words.
- Try a PC assistant where you can see and approve each step.

### Not a good fit if you

- Want Gemini to run long jobs with nobody watching. Always Allow exists, but it is meant for short sessions you are following.
- Use a browser other than Brave or Edge, or an operating system other than Windows. Those are the only ones supported right now.

---

## Gemini on Duty or Google Antigravity?

[Google Antigravity](https://antigravity.google) is a full agent app and command-line tool from Google. It is much bigger than this project. The two are not rivals for the same job, so here is an honest side-by-side.

| | **Gemini on Duty** | **Google Antigravity** |
|---|---|---|
| **What it is** | A small browser extension plus a local helper | A full desktop app and CLI built around AI agents |
| **Where you work** | Inside the normal gemini.google.com chat | Inside the Antigravity app or terminal |
| **What you install** | One extension and Node.js | The Antigravity app or CLI |
| **What it can do on your PC** | Five built-in actions (list folder, read/write file, open app, run command) plus local MCP servers | Much more: edit whole projects, run builds and tests, use the browser, work with several agents |
| **Best for** | Everyday tasks, quick file jobs and calling local MCP tools from Gemini Web | Software projects and bigger multi-step jobs |
| **Approvals** | A card for every action, plus an optional Always Allow | Permission modes from review-everything to run-freely, with allow, ask and deny rules |
| **Safety net** | Locked system folders and blocked dangerous commands | Terminal sandbox and configurable permission presets |
| **Setup effort** | Low. Load the extension, start the `.bat` | Higher, because it is a complete platform |
| **Customizing** | Add local MCP servers in `mcp-servers.json`, or edit the small codebase | Skills, rules, plugins, hooks and MCP servers |
| **Platforms** | Windows with Brave or Edge | Check the Antigravity site for what it supports |

### How to choose

- Pick **Gemini on Duty** when you like the Gemini web chat, want help with files on your PC, and prefer a tool you can read in an afternoon.
- Pick **Antigravity** when you are building software, need agents that edit many files and run tests, or want finer control over permissions.
- Use **both** if you want. They do not conflict.

Gemini on Duty is an independent community project. It is not made by or affiliated with Google. The Antigravity column is a general summary, so check the [Antigravity site](https://antigravity.google) for current details.

---

## Which apps can it drive?

Gemini on Duty cannot click around inside an app's window. What it can do is write a script or a command and run it, so any Windows app that accepts a script or a command line fits.

<p align="center">
  <img src="assets/apps-you-can-drive.png" alt="Apps that fit Gemini on Duty: 3D and CAD, 3D printing, video and audio, images, documents, files and code" width="100%">
</p>

**How it works with something like Blender**

1. You ask: "Make a cube with a red material and save it as cube.blend."
2. Gemini writes a small Python script to a file (a **Create or edit file** card, you approve it).
3. Gemini runs Blender in the background and tells it to read that script (a **Run a Windows command** card, you approve it).
4. The command output comes back to the chat.

The same pattern works for FFmpeg (video), ImageMagick (images), Pandoc and LibreOffice (documents), PowerShell (files) and similar tools.

| Works well | Works only a little | Not supported |
|---|---|---|
| Apps with a command line or a scripting mode | Apps you can only launch or point at a file, such as Photoshop | Clicking menus, dragging sliders or reading what is on screen |
| Batch jobs: convert, resize, rename, zip | | Games and live, interactive work |

**What to keep in mind**

- Each command stops after **30 seconds** (MCP tool calls wait up to **60 seconds**). For a long render, ask Gemini to start it in the background and check on it later.
- The app has to be installed on your PC already.
- Local MCP servers (stdio) are supported directly through `pc-bridge/mcp-servers.json`.
- The apps in the picture are examples of what fits. Built-in mock MCP tests passed, while external desktop apps like Blender and FFmpeg have not been tested end-to-end with Gemini on Duty yet.

---

## What can Gemini ask for?

| Action | Example | Risk label |
|---|---|---|
| List a folder | "What is on my Desktop?" | Safe |
| Read a text file | "Read notes.txt in Documents" | Safe |
| Create or edit a text file | "Save a shopping list to the Desktop" | Caution |
| Open an app or file | "Open Notepad" | Caution |
| Run an MCP tool | "Use the enabled MCP server to create a 3D object" | Caution |
| Run a Windows command | "Show my PC specs" | High Risk |

---

## Using Local MCP Servers (Optional)

You can connect any local stdio MCP server (such as Filesystem, Blender MCP, or your own MCP tools) directly to Gemini on Duty with no extra packages to install.

### 1. Create `pc-bridge/mcp-servers.json`

Copy [`pc-bridge/mcp-servers.example.json`](pc-bridge/mcp-servers.example.json) and rename the copy to `pc-bridge/mcp-servers.json`.

### 2. Add your MCP servers

Paste your server entries under `"mcpServers"`. It uses the same standard format as Claude Desktop, Cursor, or Antigravity:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "C:\\Users\\YourName\\Desktop"
      ],
      "enabled": true
    },
    "blender": {
      "command": "uvx",
      "args": ["blender-mcp"],
      "enabled": false
    }
  }
}
```

- Set `"enabled": true` (or remove `"enabled"`) for servers you want Gemini on Duty to start.
- Set `"enabled": false` to keep a server in the list without starting it.
- Optional fields: `"env"` (for environment variables) and `"cwd"` (working directory).

### 3. Load and pick servers in the side panel

1. Make sure **`Start-Gemini-on-Duty.bat`** is running.
2. In the **Gemini on Duty** side panel under **MCP Tools**, click **Reload MCP**.
3. Tick **Use in Gemini chat** on the servers you want in your next chat. Only checked servers are included in the rules so the chat prompt stays short.

<p align="center">
  <img src="assets/step-mcp.png" alt="MCP Tools section in the side panel showing Active and Disabled servers with the Use in Gemini chat checkbox" width="380">
</p>

### 4. Ask Gemini in a new chat

Open a new chat on [gemini.google.com](https://gemini.google.com) and ask Gemini to use the tool (for example: *"Check my Blender scene"*). When Gemini calls an MCP tool, an approval card shows the server name, tool name, and arguments so you can click **Allow and Run**, **Always Allow**, or **Reject**.

> [!NOTE]
> `pc-bridge/mcp-servers.json` is listed in `.gitignore`, so your private paths or tokens are never uploaded to GitHub. If a server shows **Failed**, check the error message under its name to verify that its command (`npx`, `uvx`, `node`, `python`) is installed on Windows.

---

## Get started in 4 steps

You only do steps 1 to 3 once.

### Step 1. Install Node.js

Download the **LTS** version from [nodejs.org](https://nodejs.org) and install it like any other program. Skip this if you already have Node.js 18 or newer.

### Step 2. Add the extension to your browser

1. Download or clone this repository.
2. Open `brave://extensions` (Brave) or `edge://extensions` (Edge).
3. Turn on **Developer mode** (top-right corner).
4. Click **Load unpacked** and pick the `browser-extension` folder.
5. Click the puzzle icon in the toolbar and pin **Gemini on Duty**.

### Step 3. Connect the extension to Windows

1. Double-click **`Start-Gemini-on-Duty.bat`**. A black window opens and Gemini opens in your browser. Leave the black window open.
2. The pairing code is already copied to your clipboard.
3. Click the **Gemini on Duty** icon to open the side panel, then click **Connection**.
4. Press `Ctrl+V` in the **Pairing Code** box and click **Save and Check Connection**.

<p align="center">
  <img src="assets/step-connect.png" alt="Connection settings with the pairing code field" width="380">
</p>

When the top badge says **Connected to Windows**, you are done.

### Step 4. Start chatting

Open a new chat on [gemini.google.com](https://gemini.google.com) and type your request. The rules Gemini needs are added to your first message by the extension, so there is nothing to paste.

<p align="center">
  <img src="assets/step-chat-setup.png" alt="Chat Setup card with auto-enable rules, Install Skill and Download SKILL.md buttons" width="380">
</p>

Keep **Auto-enable rules in new chats** ticked. Untick it when you only want a normal chat with no PC access.

---

## Using it every day

1. Run **`Start-Gemini-on-Duty.bat`** and keep the black window open.
2. Open the **Gemini on Duty** side panel.
3. Ask Gemini for something.
4. An approval card appears. Read the details, then choose:

<p align="center">
  <img src="assets/step-approve.png" alt="Approval card with Allow and Run, Always Allow and Reject buttons" width="380">
</p>

| Button | What happens |
|---|---|
| **Allow and Run** | Runs this one request |
| **Always Allow** | Runs this request and every later one without asking (see the warning below) |
| **Reject** | Nothing runs, and Gemini is told you said no |

5. The result shows in the panel and is sent back to the Gemini chat, so Gemini can continue.

<p align="center">
  <img src="assets/step-result.png" alt="Result from Windows shown in the panel with the Always Allow switch turned on" width="380">
</p>

> [!WARNING]
> **Always Allow** skips the approval card. Turn it on only while you are watching the chat, and turn it off when you are done. The locks on Windows system folders still apply.

### The whole panel at a glance

<p align="center">
  <img src="assets/panel-overview.png" alt="Gemini on Duty side panel overview" width="380">
</p>

The screenshots on this page come from the panel preview with sample data, not from a real PC.

---

## Other ways to give Gemini the rules

Auto-enable is the easiest path. If you prefer something else, the side panel has these buttons:

| Option | Where | When to use it |
|---|---|---|
| **Install Skill to Gemini** | Open **Skills** and the **Upload skill** window on gemini.google.com, then click the button | You want the rules saved in your Gemini account |
| **Download SKILL.md** | Side panel, or [`gemini-skill/SKILL.md`](gemini-skill/SKILL.md) | You want to upload the file yourself |
| **Copy Gem Rules** | Side panel, then paste into a Gem's instructions | You prefer a dedicated Gem |
| **Send Opening Prompt** and **Send Rule Reminder** | Side panel | Gemini forgot the format in a long chat |

You can switch the panel between English and Indonesian with the language button at the top.

---

## Safety

- **You approve every action.** Nothing runs on its own unless you turn on Always Allow.
- **System folders are locked.** `C:\Windows`, `C:\Program Files`, `C:\Program Files (x86)` and `C:\ProgramData` cannot be changed.
- **Dangerous commands are blocked**, such as formatting a drive or shutting down the PC.
- **Everything stays on your PC.** The companion listens only on `127.0.0.1` and needs your pairing code.
- **There is a history.** Every run, rejection and failure is listed in the panel.

More detail: [SECURITY-RULES.md](SECURITY-RULES.md)

## Something not working?

| What you see | What to do |
|---|---|
| The `.bat` says Node.js is missing | Install Node.js LTS from [nodejs.org](https://nodejs.org), then run it again |
| **Not connected to Windows** | Check that the black window is still open, then click **Refresh** |
| **Reload gemini.google.com tab** | Refresh the Gemini page once |
| The result did not reach the chat | Click **Send Again**, or **Copy Result** and paste it yourself |
| Gemini forgot the format | Click **Send Rule Reminder** |
| No extension icon after an update | Open the extensions page and click the reload arrow on **Gemini on Duty** |

## More guides

- [README.id.md](README.id.md): halaman utama dalam Bahasa Indonesia
- [USER-GUIDE.md](USER-GUIDE.md): the same setup in plain text
- [docs/PANDUAN-PAKAI.md](docs/PANDUAN-PAKAI.md): panduan ringkas dalam Bahasa Indonesia
- [gemini-skill/SKILL.md](gemini-skill/SKILL.md): the Gemini skill file
