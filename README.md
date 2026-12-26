# SN Apps Hub — পরিচালনা ও পরিবর্তনের নোট

এই নোটে সাইটের বর্তমান সেটআপ, সাম্প্রতিক পরিবর্তনের কারণ, অ্যাপ আপডেটের নিয়ম এবং পরিচিত বাকি কাজগুলো লেখা আছে।

## AdSense review-এর বর্তমান অবস্থা

- Google AdSense-এর loader পেজগুলোতে রাখা আছে এবং `ads.txt`-এ Google publisher entry আছে। কোড ঠিক থাকলেও Google-এর approval নিশ্চিত নয়; চূড়ান্ত সিদ্ধান্ত Google-এর site review-এর ওপর নির্ভর করে।
- A-ADS ও Adsterra-এর তিনটি placement আপাতত বন্ধ রাখা হয়েছে, review চলাকালে non-Google ad request না পাঠানোর জন্য। তাদের URL ও slot markup মুছে ফেলা হয়নি; `index.html`-এ `data-third-party-src` হিসেবে রাখা আছে।
- আবার third-party ads চালু করতে `index.html`-এর `<body data-third-party-ads="disabled">`-এ `disabled` বদলে `enabled` করুন। বন্ধ রাখতে `disabled` রাখুন। `app.js` enabled অবস্থায় সংরক্ষিত source URL-গুলো load করে এবং `style.css` disabled slot-গুলো লুকিয়ে রাখে।
- ৫-সেকেন্ডের download modal, countdown, direct-download button, Telegram button এবং DMCA badge অক্ষত আছে। পুরোনো আলাদা 300×250 placement সরিয়ে modal-এ রাখা হয়েছিল; modal-এর ad-ও বর্তমানে সাময়িকভাবে লুকানো।
- `style.css` ও `app.js`-এর cache version `v=9` করা হয়েছে, যাতে browser নতুন ফাইল নেয়।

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

## আগের audit-এ পাওয়া, এখনো ঠিক না করা বিষয়

- Release tag থেকে আসা `app.version` `app.js`-এ HTML হিসেবে render হয়; এটি escape করা বা text হিসেবে বসানো উচিত।
- 320px মোবাইল viewport-এ app grid horizontal overflow তৈরি করে।
- `apps.json` load/parse ব্যর্থ হলে app catalog নীরবে খালি দেখায়।
- Custom Pages deploy workflow-এর কিছু run `action_required` হয়েছে; built-in Pages deployment run সফল ছিল। GitHub Actions approval/policy সেটিংস দেখে নিন।
- `wrangler.toml` ও `wrangler.jsonc` একই রকম configuration রাখে; Cloudflare deployment ব্যবহার করলে একটি source of truth বেছে নেওয়া উচিত।
