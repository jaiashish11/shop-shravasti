# Shop Shravasti — SMS automation (MSG91)

This sends:

- a welcome SMS when a customer signs up with a mobile number;
- an order confirmation SMS when a customer places an order with a mobile number.

The website never stores your MSG91 auth key. It calls a Google Apps Script Web App, and the script reads the secret from **Script properties**.

> SMS is a paid service. MSG91 requires a verified Indian account, Sender ID and DLT-approved templates. Gmail is free; SMS is not.

## 1. MSG91 setup (your side)

1. Create/verify an account at https://msg91.com and add credits.
2. Complete DLT registration and create a Sender ID, for example `SHSRAV`.
3. Create two **transactional** DLT templates with these exact texts:

### Signup template

```text
Welcome to the Shop Shravasti family, ##name##! Your account is ready. Shop local: https://shop-shravasti.web.app
```

### Order template

```text
Shop Shravasti: Order ##orderid## confirmed. ##items## Total ##total##. Track: ##trackurl##
```

4. After MSG91 approves them, copy the two **Template IDs**.

## 2. Google Apps Script setup (your side)

1. Open https://script.google.com and create a **new** project named `Shop Shravasti SMS`.
2. Delete the default `Code.gs` content.
3. Open `google-apps-script/SMS-Code.gs` from this project, copy the whole file, and paste it into the script.
4. Click **Save**.
5. Open **Project Settings ⚙️ → Script properties** and add:

| Property | Value |
| --- | --- |
| `MSG91_AUTH_KEY` | your MSG91 auth key |
| `MSG91_SENDER_ID` | e.g. `SHSRAV` |
| `MSG91_SIGNUP_TEMPLATE_ID` | ID of the signup template |
| `MSG91_ORDER_TEMPLATE_ID` | ID of the order template |
| `MSG91_ROUTE` | `4` |
| `MSG91_COUNTRY` | `91` |
| `MSG91_TEST_MOBILE` | your 10-digit number, only for the manual test |

6. Deploy: **Deploy → New deployment → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and authorize the script.
7. Copy the Web App URL ending in `/exec` and send it to me.

The website key is fixed in the script as:

```text
shopshravasti2026sms
```

You do not need to copy or change it.

## 3. What I do after you send the URL

1. Put the URL in `shop-shravasti/.env` as `VITE_SMS_WEBAPP_URL`.
2. Rebuild and deploy the website.
3. Run the Apps Script `testSmsSetup()` function or place a test signup/order.
4. Confirm that the SMS arrives on `MSG91_TEST_MOBILE`.

## Manual test inside Apps Script

After setting Script properties, select `testSmsSetup` in the function dropdown and click **Run**. Approve permission if asked, then open **Execution log** to see the MSG91 response.

## Note about message wording

The website builds the final SMS text. MSG91/DLT may reject text that does not exactly match the approved template. If that happens, tell me the rejection message and I will adjust the generated text to match your approved template.
