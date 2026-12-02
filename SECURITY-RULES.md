# Security Rules and Safety Limits

This document describes the core safety rules for connecting `gemini.google.com` to your Windows PC.

## 1. Allowed Capabilities
Gemini may only request these built-in actions or configured MCP tools on your computer:

1. List the contents of a folder (file and subfolder names).
2. Read the contents of a text file (up to 1 MB).
3. Create a new text file or update an existing one.
4. Open an application or file in Windows.
5. Run a Windows command when the task cannot be completed with the actions above.
6. Run a tool from a local MCP server configured in `pc-bridge/mcp-servers.json`.

Every request must include a short explanation from Gemini so you understand its purpose before giving permission.

## 2. Built-in Safeguards
All actions on your computer follow these safety rules:

1. **Explicit approval required:** No action runs automatically without you clicking **Allow and Run**.
2. **Protected Windows system folders:** Core system directories (`C:\Windows`, `C:\Program Files`, `C:\Program Files (x86)`, and `C:\ProgramData`) are locked against writes.
3. **Risk labels on every approval card:**
   - **Safe:** listing folder contents and reading text files.
   - **Caution:** creating or editing files, opening applications, and running local MCP tools.
   - **High Risk:** running Windows commands or system-level changes.
4. **One step per turn:** Gemini may only request one action per reply and must wait for the result before continuing.

## 3. Additional Notes
- Built for Brave and Microsoft Edge.
- Every approved, failed, or rejected request is recorded in the local action history in the side panel.
