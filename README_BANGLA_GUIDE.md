# Ostad IG Tools (Android APK Build Guide)

আপনার এই ZIP ফাইলে পূর্ণাঙ্গ Android Kotlin WebView অ্যাপ প্রজেক্ট এবং GitHub Actions দিয়ে **ফোন থেকেই অটোমেটিক APK বানানোর** ফাইল (`.github/workflows/build-apk.yml`) দেওয়া আছে।

## ফোন থেকে কোনো কোডিং ছাড়াই APK বানানোর ৩টি সহজ ধাপ:

১. **ZIP আনজিপ / ফাইল নিন:**
   - ফোন থেকে ফ্রি **GitHub** অ্যাকাউন্টে ঢুকে `+` -> **New repository** (যেমন নাম দিন `ostad-ig-app`) তৈরি করুন।
2. **ফাইল আপলোড করুন:**
   - কম্পিউটার বা ফোনে `Ostad_IG_Android_App_v19.zip` আনজিপ করে GitHub repo-তে **uploading an existing file** দিয়ে সব ফোল্ডার (বিশেষ করে `.github/workflows/build-apk.yml`, `app`, `gradle`) আপলোড করে **Commit changes** চাপুন।
3. **APK ডাউনলোড করুন:**
   - GitHub-এর উপরের **Actions** ট্যাবে যান -> **Build Ostad IG APK** রান হতে দেখবেন (২–৩ মিনিট লাগবে)।
   - সবুজ টিক (✓) এলে নিচে **Artifacts -> Ostad-IG-Tools-APK** এ চাপ দিলেই আসল `.apk` ডাউনলোড হয়ে যাবে! সেটি ফোনে ইনস্টল করে ব্যবহার করুন।

## অ্যাপের ফিচারসমূহ:
- **সব অটোমেশন চালু:** `Add Email` (TempMail.fish, TempMail.plus, GetNada, Mail.tm, Mail.cx, Custom), `Del Meta Num` (৯-ধাপ + ২য় Auto-OTP), `Move Acc`, এবং `Auto / Pro / Pro Max` প্রিসেট।
- **নিচের নেটিভ বার:** সবুজ **Copy Cookies** (ফুল `HttpOnly sessionid` কপি + Sheet Line সেভ) এবং নীল **Login** (১ ক্লিকে WebView ক্লিয়ার + Fingerprint বদলে নতুন লগইন পেজ—নম্বর/হিসাব/পাসওয়ার্ড/Sheet মুছবে না!)।
- **ফ্লোটিং উইজেট:** `WAIT / AUTO` + 🤖 প্যানেল + `ON / OFF` সবসময় স্ক্রিনে ভাসবে।
- **Sheet Lines:** `A: User | B: Pass | C: Cookie` আকারে **Copy Sheet** (Google Sheets-এ এক পেস্টেই কলাম A, B, C-তে বসবে), **Undo** ও **Clear**।
