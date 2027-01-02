# SN Apps Hub — পরিচালনা ও পরিবর্তনের নোট

এই নোটে সাইটের বর্তমান সেটআপ, সাম্প্রতিক পরিবর্তনের কারণ, অ্যাপ আপডেটের নিয়ম এবং পরিচিত বাকি কাজগুলো লেখা আছে।

## AdSense review-এর বর্তমান অবস্থা

- Google AdSense-এর loader পেজগুলোতে রাখা আছে এবং `ads.txt`-এ Google publisher entry আছে।
- A-ADS ও Adsterra-এর আগের placements আবার চালু করা হয়েছে। ৫-সেকেন্ডের download modal-এ Adsterra 300×250 slot ও Telegram button রয়েছে।
- `style.css` ও `app.js`-এর cache version `v=8` ব্যবহার করা হয়েছে।

## AdSense-সম্পর্কিত content ও privacy পরিবর্তন

- `about.html` এখন catalog-এর source, release matching, automated বনাম manually maintained entry, এবং সাইটটি স্বাধীন security-audit service নয়—এসব পরিষ্কার করে।
- `privacy-policy.html` থেকে পুরোনো DART-cookie wording সরিয়ে Google-এর current partner-sites notice, personalized ad settings এবং hosting request data-এর কথা যোগ করা হয়েছে।
- Privacy notice কোনো consent-management platform-এর বিকল্প নয়। EEA, UK বা Switzerland-এর visitor-দের জন্য Google-এর consent requirements আলাদাভাবে যাচাই করতে হবে।

## অ্যাপ catalog ও স্বয়ংক্রিয় update

- `apps.json` হলো মূল catalog; `app.js` এটি পড়ে homepage তৈরি করে।
- `.github/workflows/update-apps.yml` প্রতি ২ ঘণ্টায় চালু হয় এবং `contents: write` permission দিয়ে পরিবর্তিত `apps.json` commit করে।
- Workflow নতুন app খুঁজে যোগ করে না। আগে থেকে থাকা entry-গুলোর মধ্যে `githubRepo` ও `assetRegex` থাকা app-এর সর্বশেষ GitHub release থেকে matching asset পেলে version, size ও download URL update করে। Matching asset না পেলে listing আগের মতো থাকে।
- GitHub release integration নেই এমন entry-গুলো আলাদাভাবে maintain করতে হয়। `data_apps.json` বর্তমানে homepage code-এ ব্যবহৃত হচ্ছে না।

## Verification ও search files

- `ads.txt`, `dmca-validation.html`, HTML-এর Google AdSense ও DMCA verification meta, এবং DMCA badge রাখা হয়েছে।
- `robots.txt` সব crawler-কে allow করে এবং `https://snappshub.top/sitemap.xml` নির্দেশ করে।
- `sitemap.xml`-এ homepage ও পাঁচটি তথ্য/নীতি পেজ আছে। Homepage-এর `lastmod` 2026-12-26 করা হয়েছে।

## Local setup ও check

Node.js ও npm লাগবে। Express dependency install করে local server চালান:

```sh
npm install
npm run dev
```

এরপর `http://localhost:3000` খুলুন। `npm run build` এবং `npm run lint` বর্তমানে শুধু `server.js`-এর JavaScript syntax check করে; catalog বা browser behavior পরীক্ষা করে না। Repository-তে `package-lock.json` নেই, তাই install-এ dependency versions সম্পূর্ণ lock করা নয়।

## ZIP দিয়ে site files update

1. ZIP-এর ভেতরে site files সরাসরি root-এ রাখুন—যেমন `index.html`, `style.css`, `app.js`, `assets/...`; বাইরের wrapper folder-সহ zip করবেন না।
2. GitHub repository-তে `uploads/site.zip` নামে ZIP যোগ করে `main` branch-এ push করুন।
3. `Apply uploaded site ZIP` workflow নিরাপদ path যাচাই করে ZIP extract করবে। একই path-এর existing file overwrite হবে; ZIP-এ নেই এমন file মুছবে না।
4. `.git`, `.github`, এবং `uploads`-এর ভেতরের ZIP entries উপেক্ষা করা হয়। Path traversal, symlink, 10,000-এর বেশি file, বা 500 MiB-এর বেশি extracted content থাকলে workflow fail করবে। Invalid ZIP হলে file extraction-এর আগে workflow থেমে যায়।
5. Extracted files ও uploaded ZIP removal একটি commit হিসেবে push হবে; GitHub Pages এরপর deploy করবে। ZIP মুছতে workflow-এর দ্বিতীয় run হলে সেটি “No uploaded ZIP found” বলে কোনো পরিবর্তন ছাড়াই শেষ হবে।

## App catalog categories

Homepage-এর app cards প্রথমে `apps.json`-এর platform (`Android`, `Android TV`, `Windows`) এবং platform-এর ভেতরে topic (Social, Media Player, Security, Utilities, File Sharing, Developer) অনুযায়ী সাজানো হয়। Search, platform filters, sorting এবং download modal আগের মতোই কাজ করে। বড় topic group প্রথমে চারটি card দেখায়; group-এর নিজস্ব button দিয়ে বাকি apps খোলা যায়।

## Google AI Studio Admin Panel — পরবর্তী ধাপ ও পরামর্শ

Google AI Studio দিয়ে তৈরি panel-টি এখনো এই repository-র GitHub বা domain provider-এর সঙ্গে connected নয়। Production-এ নেওয়ার আগে UI-কে নিচের নিরাপদ backend ও access controls-এর সঙ্গে যুক্ত করতে হবে।

### প্রথম সংস্করণের দরকারি অংশ

- **Overview:** site status, catalog size, icon coverage, সাম্প্রতিক workflow এবং review-এর অপেক্ষায় থাকা পরিবর্তন।
- **App catalog:** app যোগ/সম্পাদনা/লুকানো, search ও category filter, এবং publish-এর আগে preview।
- **GitHub workflows:** catalog workflow-এর status ও log দেখা; প্রয়োজন হলে workflow trigger করা। Delete বা publish-এর মতো action-এ confirmation রাখা।
- **Domains:** verification/DNS status দেখা এবং প্রয়োজনীয় DNS record নির্দেশনা দেওয়া। Domain transfer বা registrar account নিয়ন্ত্রণ panel-এ না রাখাই নিরাপদ।
- **Activity log:** কে, কখন, কোন app, workflow বা setting পরিবর্তন করেছে—তার searchable audit trail।

### Access ও secret নিরাপত্তা

- **Personal GitHub token বা full account permission ব্যবহার করবেন না।** একটি GitHub App তৈরি করে শুধু এই repository-তে install করুন; প্রয়োজন অনুযায়ী `Contents` read/write এবং `Actions` read বা workflow dispatch permission দিন।
- GitHub App private key, installation token, domain-provider token বা অন্য secret কখনো HTML/JavaScript bundle, browser storage, Git repository বা Google AI Studio prompt-এ রাখবেন না। এগুলো server-side environment secret হিসেবে রাখুন।
- GitHub Pages-এর static frontend নিজে secret নিরাপদে রাখতে পারে না। GitHub বা DNS-এর privileged API call করতে হলে authenticated serverless/backend endpoint ব্যবহার করুন; frontend শুধু সেই endpoint-এ request পাঠাবে।
- Panel login সীমিত user allowlist-এ রাখুন; Owner, Editor ও Viewer role আলাদা করুন। GitHub/DNS পরিবর্তনের আগে authorization server-side-এ যাচাই করুন।
- Domain automation লাগলে provider OAuth বা সীমিত DNS-only token ব্যবহার করুন; registrar password বা account-wide credential নয়।
- Destructive action, DNS change এবং live catalog publish-এ confirmation (প্রয়োজনে দ্বিতীয় approval) চাইুন; request validation, CSRF protection ও rate limit যোগ করুন।

### Deploy-এর আগে যাচাই

1. Google AI Studio থেকে পাওয়া source repository-তে এনে code review করুন; client bundle-এ secret বা সরাসরি privileged API call আছে কি না পরীক্ষা করুন।
2. প্রথমে demo/test data দিয়ে login, role restrictions, workflow status, error handling এবং mobile layout যাচাই করুন।
3. GitHub App ও backend-এ শুধু প্রয়োজনীয় permission দিন; audit log-এ secrets বা access tokens লিখবেন না।
4. Admin panel ও production credentials আলাদা রাখুন, এবং token revoke/rotate করার নিয়ম লিখে রাখুন।

**বর্তমান অবস্থা:** এই repository-তে admin panel-এর কোনো live integration নেই; এটি implementation ও security planning-এর checklist।

## আগের audit-এ পাওয়া, এখনো ঠিক না করা বিষয়

- 320px মোবাইল viewport-এ app grid horizontal overflow তৈরি করে।
- `apps.json` load/parse ব্যর্থ হলে app catalog নীরবে খালি দেখায়।
- Custom Pages deploy workflow-এর কিছু run `action_required` হয়েছে; built-in Pages deployment run সফল ছিল। GitHub Actions approval/policy সেটিংস দেখে নিন।
- `wrangler.toml` ও `wrangler.jsonc` একই রকম configuration রাখে; Cloudflare deployment ব্যবহার করলে একটি source of truth বেছে নেওয়া উচিত।
