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

## আগের audit-এ পাওয়া, এখনো ঠিক না করা বিষয়

- 320px মোবাইল viewport-এ app grid horizontal overflow তৈরি করে।
- `apps.json` load/parse ব্যর্থ হলে app catalog নীরবে খালি দেখায়।
- Custom Pages deploy workflow-এর কিছু run `action_required` হয়েছে; built-in Pages deployment run সফল ছিল। GitHub Actions approval/policy সেটিংস দেখে নিন।
- `wrangler.toml` ও `wrangler.jsonc` একই রকম configuration রাখে; Cloudflare deployment ব্যবহার করলে একটি source of truth বেছে নেওয়া উচিত।
