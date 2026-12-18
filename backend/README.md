# Website forms: Google Sheets, email and phone alerts

The three website forms (**Book a demo**, **Get a quote**, **Contact**) send their data to a free Google Apps Script web app. It needs no server and works on any static host. The data lands in **one Google Sheet with three separate tabs**, and you are told about every new lead and about leads you have not looked at yet.

## What happens to every enquiry

1. The script checks the data (name, email, phone; company too for demo and quote) and blocks spam: a hidden honeypot field, server-side checks and a limit of 5 submissions per email per hour.
2. It adds a row to the matching tab (`Book a demo`, `Get a quote` or `Contact`) with a **Lead ID** (BD-0001, GQ-0001, CT-0001) and **Status = New**. New rows are highlighted yellow.
3. It emails everyone in `NOTIFY_EMAILS` straight away (reply-to is the lead, so you can just press Reply). Optionally it pings Telegram too.
4. It sends the lead a short confirmation email.
5. At **9:00 and 17:00** it emails a digest: how many leads are unread and which ones, with a link to each row.

A lead is **unread while its Status is "New"**. Change the Status (Read, In progress, Won, Lost, Spam) and it counts as read; the sheet stamps "Handled at" by itself.

## The sheet

| Tab | What it holds |
|---|---|
| `Summary` | Live counts per form: total, unread, read, in progress, last received |
| `Book a demo` | Name, company, email, phone, industry, team size, preferred date and time, modules to see, notes |
| `Get a quote` | Name, company, email, phone, industry, team size, plan, modules needed, customization, notes |
| `Contact` | Name, email, phone, company, topic, message |

Every tab also has Lead ID, Received, Status (dropdown), Page, Source (utm values and referrer), Handled at and Internal notes. Rows are coloured by Status: yellow = New, blue = In progress, green = Won, grey = Lost or Spam.

## Setup (about 10 minutes)

1. Open [sheets.new](https://sheets.new) signed in to the Google account that should own the leads. Name the file **SublimeHR Leads**.
2. **Extensions → Apps Script**. Delete the starter code and paste all of [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
3. At the top, `NOTIFY_EMAILS` already lists the team (`sales@sublimitysoft.com`, `tanzeem@sublimitysoft.com`). `TESTING_EMAILS` is an optional extra inbox for the same mails (empty now).
4. Click **Save**, choose the `setup` function in the toolbar and **Run**. Approve the permissions (Google says "unverified" because it is your own script: **Advanced → Go to project**). This creates the three tabs, the Summary tab and the 9:00 / 17:00 digest.
5. Choose `testAllForms` and **Run**. Three test rows (Status "Spam", so they do not count as unread) are added and three test emails arrive. If they do, the script works.
6. **Deploy → New deployment → Web app**. *Execute as:* **Me**. *Who has access:* **Anyone**. Deploy and copy the **Web app URL** (ends in `/exec`). Opening it in a browser must show `{"ok":true,"service":"SublimeHR leads endpoint"}`.
7. Paste the URL into `src/data.mjs` (already done for the live deployment):
   ```js
   formEndpoint: "https://script.google.com/macros/s/XXXX/exec",
   ```
8. `node build.mjs`, commit, push, deploy `dist/`.
9. Fill in each of the three live forms once and check that the row and the email arrive.

After editing `Code.gs` later: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.

## Getting alerts on the phone

- **Instant:** the notification email has the subject `[SublimeHR] NEW Book a demo BD-0007: ...`. In the Gmail app turn notifications on for your account. For a louder alert, make a Gmail filter: *Has the words* `[SublimeHR] NEW` → *Star it* and *Always mark it as important*, then allow notifications for "High priority only".
- **Reminder:** the 9:00 and 17:00 digest says "3 unread leads waiting (5 read)" and lists the unread ones. Change the times with `DIGEST_HOURS` and run `setup` again.
- **Sheets app:** in the sheet choose **Tools → Notification settings → Notify when: Any changes are made**. The Google Sheets phone app then notifies you too.
- **Telegram (optional, free, very reliable):** in Telegram open `@BotFather`, send `/newbot`, copy the token. Send any message to your new bot, then open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy the `chat` → `id`. Put both in `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` at the top of `Code.gs`. New leads and the digest then also arrive as Telegram messages.

## Meta (Facebook) Pixel and Conversions API

Every form lead is sent to Meta twice with **the same event ID**, so Meta counts it once and still gets it when a browser blocks the Pixel:

- **Browser (Pixel):** the admin panel → Site settings → Google codes & analytics → **Meta (Facebook) Pixel ID** = `1095587883542376`. The site then sends PageView on every page and Lead after a form is sent.
- **Server (Conversions API):** `Code.gs` sends a `Lead` event to dataset `CONFIG.META_DATASET_ID` right after the row is saved. Email, phone and name are SHA-256 hashed; it also passes the `_fbp` / `_fbc` cookies, browser and IP for matching. A Meta error never loses the lead.

Setup:
1. In Meta Events Manager open the dataset → **Settings → Conversions API → Generate access token** (you need admin access to the dataset in Business settings). Copy the token.
2. Apps Script → **Project Settings → Script Properties → Add**: `META_CAPI_TOKEN` = the token. Never paste it into `Code.gs` or this repo.
3. For testing, also add `META_TEST_EVENT_CODE` = the code from Events Manager → **Test events**. Run `testMetaLead` in the editor: a Lead appears under Test events. Delete this property when done, or real leads stay in test mode.
4. Paste the new `Code.gs` and **Deploy → Manage deployments → ✏️ → New version** (the URL stays the same).
5. Put the Pixel ID in the admin panel and press Save and publish.

## Which database?

**Google Sheets is the right choice for this site.** It is free, you can read it on your phone, filter it, share it with Tanzim, and it keeps a version history (File → Version history) so nothing is lost by accident. A sheet comfortably holds many thousands of leads.

Move to a real database only if one of these becomes true: more than about 5,000 leads a year, several people editing at the same time all day, automatic follow-up emails, or a need to connect leads to a CRM. Then use **Airtable** (spreadsheet-like, no code) or **Supabase** (a proper Postgres database) and a Zapier / Make step. The website would not change: only the script behind `formEndpoint`.

Keep a backup: once a month use **File → Download → CSV** for each tab, or **File → Make a copy**.

## Behaviour on the website

| Situation | What the visitor sees |
|---|---|
| `formEndpoint` is set and the request succeeds | A success message. The row and the emails are created. |
| The server rejects the data | An error message with a "Send it on WhatsApp instead" link |
| Network error | The same message with the WhatsApp fallback |
| `formEndpoint` is empty | WhatsApp opens with the details filled in |

A lead is saved to the sheet first; if an email fails afterwards the lead is still safe in the sheet.

## Limits

A normal Gmail account can send about 100 emails a day from Apps Script, a Google Workspace account about 1,500. Each lead uses 2 emails (team and confirmation) plus the digests. To halve it, set `SEND_CONFIRMATION_TO_LEAD: false`.

## Privacy

The sheet holds personal data (names, emails, phone numbers). Share it only with people who need it, and use *Anyone with the link* sharing only if you must.
