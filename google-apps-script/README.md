# Shop Shravasti - Google Gmail email automation (no third-party mail service)

This uses **Google services only**:
- **Gmail** (`GmailApp`) sends the email from `shopshravasti@gmail.com`
- **Google Apps Script** hosts the automation as a Web App
- (Optional) **Google Sheets** logs sent emails

The website calls the Apps Script Web App URL.

## What it sends
- **Signup confirmation**: when a customer creates an account (if they provided an email)
- **Order confirmation**: when a customer places an order (if an email is provided)

Templates are in `google-apps-script/Code.gs` (HTML + plain text).

## Setup (do this once, from shopshravasti@gmail.com)

1. Open https://script.google.com while logged in as **shopshravasti@gmail.com**.
2. Click **New project**. Name it `Shop Shravasti Email Automation`.
3. Replace the default code with the contents of `google-apps-script/Code.gs`.
4. In `Code.gs`, change:
   - `SHARED_KEY` to a long random secret (example: `ss_mail_...` 32+ chars).
5. Click **Deploy > New deployment**.
6. Select type: **Web app**.
7. Settings:
   - **Description**: Shop Shravasti mail automation
   - **Execute as**: **Me (shopshravasti@gmail.com)**
   - **Who has access**: **Anyone**
8. Click **Deploy** and authorize Gmail permissions for `shopshravasti@gmail.com`.
9. Copy the **Web app URL** (ends with `/exec`).

## Connect the website

Create/update `shop-shravasti/.env` (or set env vars in your build/deploy environment):

```env
VITE_GMAIL_WEBAPP_URL=https://script.google.com/macros/s/PASTE_YOUR_DEPLOYMENT_ID/exec
VITE_GMAIL_AUTOMATION_KEY=THE_SAME_SHARED_KEY_YOU_SET_IN_Code.gs
```

Then rebuild and deploy the website:

```powershell
cd shop-shravasti
npm run build
npx firebase deploy --only hosting
```

## Important notes
- The confirmation is sent only when the customer provides an email address.
- Signup allows mobile or email login; mobile-only signups will not receive an email (no email address to send to).
- The website never blocks signup/order if email fails.
- Keep `SHARED_KEY` / `VITE_GMAIL_AUTOMATION_KEY` private (do not commit `.env`).
- If you change `Code.gs` after deploying, use **Deploy > Manage deployments > Edit > New version**.

## Test
In Apps Script editor, run `testSignupEmail()` once (it sends to shopshravasti@gmail.com) after authorizing.
