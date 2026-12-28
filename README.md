# Bias Mirror for Groups

Scan a reading in Chrome and see which regions and gender references appear most often. The built-in dashboard counts distinct texts in each group. Local mode works offline without accounts, npm, or API keys.

## Try it in Chrome

1. Download and extract the repository. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the **extension** folder containing manifest.json.
2. Open a web page. Click Bias Mirror, enter a group such as `CS-201-F25`, and click **Save**. IDs are case-sensitive and accept 1–80 letters, digits, underscores or hyphens.
3. Click **Scan this page** and keep the popup open until it says **Saved**. For a PDF, use **Choose a PDF**. Direct PDF links may also work when Chrome and the server allow access. Image-only scans need OCR first. Chrome internal pages restrict extensions.
4. Click **Open group dashboard**. Scan another reading and refresh the dashboard. Repeating the same text replaces its labels. Change the ID and save to start another collection.

Local groups live in this Chrome profile. Removing the extension deletes its local data. The extension reads pages only upon request. It stores labels and a content hash per scan plus the most recent title per group locally.

## Reading the charts

Each document contributes one vote to each chart. The keyword scanner examines the first 15,000 characters of normalized text. It counts a limited English list of places, explicit gender terms and pronouns. A tie for first gives **Multiple regions** or **Mixed**. No matches gives **Unknown**. The lists are in extension/analysis.js. Mexico is counted in North America. Names alone provide no gender evidence.

These rough indicators can reflect navigation text, ambiguous words, quotes and missing vocabulary. They describe references in the sample and cannot establish an author's identity or measure fairness. Two documents with the same normalized text share a SHA-256 fingerprint. For PDFs, extraction stops at the end of the page reaching the sample limit, so differences later in long PDFs may be missed.

## Optional shared groups

Use Node 22+ and a dedicated Supabase project. Shared mode sends the group ID, fingerprint and both labels to the project. Anyone with the public settings and group ID can read totals and submit or replace scans. Use hard-to-guess IDs for informal groups. Treat this as a public collaboration model. Fingerprints can be matched against known texts.

1. Run [bootstrap.sql](supabase/bootstrap.sql) in the project's SQL editor. It creates a private table and two public RPCs for saving and reading counts. It leaves any older documents table alone. Review any older table permissions separately.
2. In the repository root, create an ignored `.env` containing the project URL without a trailing slash and its legacy public anon JWT. The generated build includes both values.

   ```dotenv
   SUPABASE_URL=https://PROJECT-REF.supabase.co
   SUPABASE_ANON_KEY=PUBLIC_ANON_JWT
   ```

3. Run `npm run configure`. Load **shared/** as the unpacked extension on each member's browser. Save the same group ID. Local scans stay in the local build.
4. Members can use the built-in dashboard. For a standalone dashboard, serve **shared/dashboard/** as a static site, e.g. `npx serve shared/dashboard -l 3000`, then open `http://localhost:3000/?g=CS-201-F25`.

### Optional AI scans

Set function secrets `OPENAI_API_KEY` and `MIRROR_AI_CODE` in Supabase. Use a long random access code and give it privately to authorized members. The optional `OPENAI_MODEL` defaults to `gpt-4.1-mini` and must support structured outputs. Run from the repository root:

```sh
npm ci
npx supabase login
npx supabase functions deploy analyze-document --project-ref YOUR_PROJECT_REF
```

Select AI in the shared popup and enter the code. This sends the sample to the Edge Function and OpenAI and may incur charges. The database stores the same two labels and fingerprint as a keyword scan. The latest successful scan of the same text replaces the previous classification. Leave AI unchecked for keyword scans. Keep server secrets out of the extension.

## Verification

Run `npm test` with Node 22+. For a browser smoke test, scan a page containing “She writes about Japan” twice and a PDF containing “Women in Kenya” once. Expect two documents, one Asia and one Africa, both Women. A fresh group should show no scans. In shared mode confirm the totals from another browser using the same group.
