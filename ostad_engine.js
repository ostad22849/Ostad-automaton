// ==UserScript==
// @name         ওস্তাদ Instagram অটোমেশন v19
// @namespace    https://viayoo.com/
// @version      19.0
// @description  Ostad v19 — Water-Transparent Glass UI, Quick ✈️ TG Auto-Extract, Instant-Fast OTP/Password Fill, Fixed Mail.tm/Fish/GetNada + Auto Token Refresh & Smooth 9-Step Meta Del Num.
// @author       Ostad Partner
// @match        *://*.instagram.com/*
// @match        *://*.meta.com/*
// @match        *://accountscenter.instagram.com/*
// @match        *://accountscenter.meta.com/*
// @include      *://*.instagram.com/*
// @include      *://*.meta.com/*
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM_cookie
// @grant        GM.cookie
// @connect      api.mail.tm
// @connect      api.mail.cx
// @connect      api.tempmail.fish
// @connect      tempmail.plus
// @connect      inboxes.com
// @connect      getnada.com
// @connect      instagram.com
// @connect      *.instagram.com
// @connect      *
// ==/UserScript==

(function () {
    'use strict';

    if (window.__ostadV19Booted) {
        try { if (typeof window.__ostadScheduleRender === 'function') window.__ostadScheduleRender(); } catch (e) {}
        return;
    }
    window.__ostadV19Booted = true;

    const SCRIPT_TITLE = 'ওস্তাদ IG v19';
    const DEFAULT_PASSWORD = 'Shipon25';
    const GM_LEDGER_KEY = 'OSTAD_IG_PERSISTENT_LEDGER_V19';
    const GM_LEDGER_LEGACY_KEY = 'OSTAD_IG_PERSISTENT_LEDGER_V18';
    const WIN_BACKUP_PREFIX = 'OSTAD_IG_LEDGER_V19::';

    const CONFIG = {
        LOOP_DELAY: 140,
        API_TIMEOUT_MS: 15000,
        TERMS_TIMEOUT_MS: 16000,
        AFTER_FIELD_DELAY: 16,
        STEP_WAIT_MS: 180,
        USERNAME_CHECK_MAX_WAIT_MS: 6500,
        LOGIN_CLICK_COOLDOWN_MS: 1300,
        LANDING_CLICK_COOLDOWN_MS: 1000,
        SAME_USER_CLICK_GUARD_MS: 750,
        AC_ACTION_COOLDOWN_MS: 300,
        AC_SAME_SCREEN_GUARD_MS: 2200,
        OTP_POLL_INTERVAL_MS: 1400
    };

    const STORAGE_KEYS = {
        ORIGINAL_LIST: 'ostad_ig_original_list',
        RAW_EMAILS: 'ostad_ig_raw_emails',
        PASSWORD: 'ostad_ig_password',
        QUEUE: 'ostad_ig_queue',
        SUCCESS_LOG: 'ostad_ig_success_log',
        SKIPPED_LOG: 'ostad_ig_skipped_log',
        HUMAN_LOG: 'ostad_ig_human_log',
        PROCESSED_SET: 'ostad_ig_processed_set',
        SAVED_ACCOUNTS: 'ostad_ig_saved_accounts',
        IS_RUNNING: 'ostad_ig_running',
        MODAL_OPEN: 'ostad_ig_modal_open',
        HOLD_NEXT: 'ostad_ig_hold_next',
        HUMAN_FLAGGED_FOR_ACTIVE: 'ostad_ig_human_flagged_active',
        LAST_SUCCESS_USER: 'ostad_ig_last_success_user',
        TG_RAW: 'ostad_ig_tg_raw',
        TG_NAME: 'ostad_ig_tg_name',
        TG_USER: 'ostad_ig_tg_user',
        LOGIN_CLICKS: 'ostad_ig_login_clicks',
        MAX_LOGIN_CLICKS: 'ostad_ig_max_login_clicks',
        META_SHEET_LOCKED: 'ostad_ig_meta_sheet_locked',
        LAST_LOGIN_CLICK_TS: 'ostad_ig_last_login_click_ts',
        NO_ACC_SEEN_TS: 'ostad_ig_no_acc_seen_ts',
        LAST_TYPED_USER: 'ostad_ig_last_typed_user',
        LAST_TYPED_TS: 'ostad_ig_last_typed_ts',
        LAST_LANDING_CLICK_TS: 'ostad_ig_last_landing_click_ts',
        LAST_USER_NEXT_CLICK_TS: 'ostad_ig_last_user_next_click_ts',
        LAST_NAME_NEXT_CLICK_TS: 'ostad_ig_last_name_next_click_ts',
        // v18 Pro Task & Auto-Chain Keys (Survive Clear Data via GM_setValue!)
        CHK_EMAIL: 'ostad_v18_chk_email',
        CHK_DEL_NUM: 'ostad_v18_chk_del_num',
        CHK_MOVE: 'ostad_v18_chk_move',
        TASK_MODE: 'ostad_v18_task_mode', // '' | 'email' | 'del_num' | 'move'
        TASK_CHAIN: 'ostad_v18_task_chain', // 'true' | 'false'
        CHAIN_DONE_EMAIL: 'ostad_v18_chain_done_email',
        CHAIN_DONE_DEL: 'ostad_v18_chain_done_del',
        CHAIN_DONE_MOVE: 'ostad_v18_chain_done_move',
        CHAIN_JUMPED_AC: 'ostad_v18_chain_jumped_ac',
        CHAIN_JUMPED_MOVE: 'ostad_v18_chain_jumped_move',
        CHAIN_DEL_SUBMITTED: 'ostad_v18_chain_del_submitted',
        MAIL_PROVIDER: 'ostad_v18_mail_provider',
        MANUAL_OTP: 'ostad_v18_manual_otp',
        MAIL_CX_TOKEN: 'ostad_v18_mail_cx_token',
        CUSTOM_CREATE_URL: 'ostad_v18_custom_create_url',
        CUSTOM_INBOX_URL: 'ostad_v18_custom_inbox_url',
        CUSTOM_AUTH: 'ostad_v18_custom_auth',
        SAVED_COOKIES: 'ostad_v18_saved_cookies',
        ACTIVE_MAILBOX: 'ostad_v18_active_mailbox',
        USED_EMAILS: 'ostad_v18_used_emails',
        UI_SET_POS: 'ostad_v18_ui_set_pos',
        UI_START_POS: 'ostad_v18_ui_start_pos',
        WAIT_MODE: 'ostad_v19_wait_mode',
        SHEET_LINES: 'ostad_v19_sheet_lines',
        UI_MODE_POS: 'ostad_v19_ui_mode_pos'
    };

    let busy = false;
    let isProcessing = false;
    let termsClickTimestamp = 0;
    let acLastActionTs = 0;
    let acLastStepSig = '';
    let otpLastPollTs = 0;
    let mailLastErrTs = 0;
    let mailCreateBusy = false;
    let otpPollBusy = false;
    let renderPending = false;
    let mailPillDismissed = false;
    let otpListOpen = false;
    let tgPopOpen = false;
    let modalOpenedAt = 0;
    let spinnerSeenSince = 0;
    let lastBannerMsg = '';
    let lastRenderSig = '';
    let baseViewportHeight = Math.max(window.innerHeight || 0, 560);

    const msgDetailCache = new Map();
    const submittedEmails = new Set();
    const submittedOtps = new Set();
    let otpBlockedOnScreen = false;

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const normalizeDigits = (v) => String(v || '').replace(/\D/g, '');
    const cleanZeroWidth = (s) => String(s || '').replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').trim();

    function extractTelegramFields(rawText) {
        const raw = cleanZeroWidth(rawText);
        if (!raw) return { name: '', user: '' };
        const nameMatch = raw.match(/(?:Full\s*name|Name)\s*:\s*([^\r\n]+)/i);
        const loginMatch = raw.match(/(?:Login|Username|User)\s*:\s*([^\s\r\n]+)/i);
        let name = '';
        if (nameMatch && nameMatch[1]) {
            name = cleanZeroWidth(nameMatch[1]).replace(/^[\x60*_]+|[\x60*_]+$/g, '').trim();
        }
        let user = '';
        if (loginMatch && loginMatch[1]) {
            user = cleanZeroWidth(loginMatch[1]).replace(/^[\x60*_@]+|[\x60*_]+$/g, '').trim();
        }
        return { name, user };
    }

    function scheduleRender() {
        if (renderPending) return;
        renderPending = true;
        requestAnimationFrame(() => {
            renderPending = false;
            try { renderUIState(); } catch (e) {}
        });
    }
    window.__ostadScheduleRender = scheduleRender;

    // ==================== CLEAR-DATA-PROOF NATIVE + GM + DUAL-SYNC STORAGE ====================
    let gmSnapshotCache = {};

    function loadGMSnapshot() {
        try {
            if (window.OstadNative && typeof window.OstadNative.loadLedger === 'function') {
                const natRaw = window.OstadNative.loadLedger();
                if (natRaw) {
                    const parsedNat = JSON.parse(natRaw);
                    if (parsedNat && typeof parsedNat === 'object') {
                        gmSnapshotCache = parsedNat;
                        return parsedNat;
                    }
                }
            }
            if (typeof GM_getValue === 'function') {
                const raw = GM_getValue(GM_LEDGER_KEY, '') || GM_getValue(GM_LEDGER_LEGACY_KEY, '');
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        gmSnapshotCache = parsed;
                        return parsed;
                    }
                }
            }
        } catch (e) {}
        return gmSnapshotCache;
    }

    function saveAllSnapshots() {
        try {
            const snap = { ...gmSnapshotCache, _ts: String(Date.now()) };
            try { localStorage.setItem('ostad_v19_sync_ts', snap._ts); } catch (e) {}
            Object.values(STORAGE_KEYS).forEach((k) => {
                const lv = localStorage.getItem(k);
                if (lv !== null) snap[k] = lv;
            });
            gmSnapshotCache = snap;
            const serialized = JSON.stringify(snap);
            if (window.OstadNative && typeof window.OstadNative.saveLedger === 'function') {
                try { window.OstadNative.saveLedger(serialized); } catch (e) {}
            }
            if (typeof GM_setValue === 'function') {
                GM_setValue(GM_LEDGER_KEY, serialized);
            }
            window.name = WIN_BACKUP_PREFIX + serialized;
        } catch (e) {}
    }

    function hydrateStorageAfterClearData() {
        try {
            const gm = loadGMSnapshot();
            let winSnap = null;
            if (typeof window.name === 'string' && window.name.startsWith(WIN_BACKUP_PREFIX)) {
                const parsed = JSON.parse(window.name.slice(WIN_BACKUP_PREFIX.length));
                if (parsed && typeof parsed === 'object') winSnap = parsed;
            }
            const localTs = Number(localStorage.getItem('ostad_v19_sync_ts') || localStorage.getItem('ostad_v18_sync_ts') || 0);
            const gmTs = Number(gm?._ts || 0);
            const winTs = Number(winSnap?._ts || 0);
            const hasLocalQueue = Boolean(localStorage.getItem(STORAGE_KEYS.QUEUE));

            let chosen = null;
            if (gmTs >= winTs && gmTs > 0 && (!hasLocalQueue || gmTs >= localTs)) {
                chosen = gm;
            } else if (winTs > 0 && (!hasLocalQueue || winTs >= localTs)) {
                chosen = winSnap;
            } else if (!hasLocalQueue && gm && Object.keys(gm).length > 0) {
                chosen = gm;
            } else if (!hasLocalQueue && winSnap && Object.keys(winSnap).length > 0) {
                chosen = winSnap;
            }

            if (chosen) {
                Object.entries(chosen).forEach(([k, v]) => {
                    if (k !== '_ts' && typeof v === 'string') localStorage.setItem(k, v);
                });
                if (chosen._ts) localStorage.setItem('ostad_v19_sync_ts', String(chosen._ts));
                gmSnapshotCache = chosen;
            } else {
                gmSnapshotCache = gm && Object.keys(gm).length ? gm : (winSnap || {});
            }
        } catch (e) {}
    }

    hydrateStorageAfterClearData();

    function getStore(key, fallback = '') {
        try {
            const lv = localStorage.getItem(key);
            if (lv !== null) return lv;
            if (typeof gmSnapshotCache[key] === 'string') return gmSnapshotCache[key];
        } catch (e) {}
        return fallback;
    }

    function setStore(key, val) {
        const str = String(val);
        gmSnapshotCache[key] = str;
        try { localStorage.setItem(key, str); } catch (e) {}
        saveAllSnapshots();
    }

    function removeStore(key) {
        delete gmSnapshotCache[key];
        try { localStorage.removeItem(key); } catch (e) {}
        saveAllSnapshots();
    }

    function getJSON(key, fallback) {
        try {
            const v = getStore(key, '');
            return v ? JSON.parse(v) : fallback;
        } catch (e) { return fallback; }
    }

    function setJSON(key, val) {
        setStore(key, JSON.stringify(val));
    }

    function getNum(key, fallback = 0) {
        const v = getStore(key, '');
        return v ? Number(v) || 0 : fallback;
    }

    function getActivePassword() {
        const saved = (getStore(STORAGE_KEYS.PASSWORD, '') || '').trim();
        if (saved) return saved;
        setStore(STORAGE_KEYS.PASSWORD, DEFAULT_PASSWORD);
        return DEFAULT_PASSWORD;
    }

    function getProvider() {
        const p = getStore(STORAGE_KEYS.MAIL_PROVIDER, 'tempfish');
        return (p === 'mailcx' || p === 'tempfish' || p === 'tempmailplus' || p === 'getnada' || p === 'mailtm' || p === 'custom') ? p : 'tempfish';
    }

    function isManualOtpMode() {
        return getStore(STORAGE_KEYS.MANUAL_OTP, 'false') === 'true';
    }

    function singleChainJump(flagKey, targetUrl) {
        if (getStore(flagKey, 'false') === 'true') return false;
        setStore(flagKey, 'true');
        window.location.assign(targetUrl);
        return true;
    }

    function resetTaskSessionFlags() {
        removeStore(STORAGE_KEYS.TASK_MODE);
        removeStore(STORAGE_KEYS.TASK_CHAIN);
        removeStore(STORAGE_KEYS.CHAIN_DONE_EMAIL);
        removeStore(STORAGE_KEYS.CHAIN_DONE_DEL);
        removeStore(STORAGE_KEYS.CHAIN_DONE_MOVE);
        removeStore(STORAGE_KEYS.CHAIN_JUMPED_AC);
        removeStore(STORAGE_KEYS.CHAIN_JUMPED_MOVE);
        removeStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED);
        acLastStepSig = '';
        acLastActionTs = 0;
        otpLastPollTs = 0;
        mailLastErrTs = 0;
        mailCreateBusy = false;
        otpPollBusy = false;
        otpBlockedOnScreen = false;
        submittedEmails.clear();
        submittedOtps.clear();
    }

    function resetLoginStateForNumber() {
        setStore(STORAGE_KEYS.LOGIN_CLICKS, '0');
        setStore(STORAGE_KEYS.MAX_LOGIN_CLICKS, '1');
        setStore(STORAGE_KEYS.META_SHEET_LOCKED, 'false');
        removeStore(STORAGE_KEYS.HUMAN_FLAGGED_FOR_ACTIVE);
        removeStore(STORAGE_KEYS.LAST_LOGIN_CLICK_TS);
        removeStore(STORAGE_KEYS.NO_ACC_SEEN_TS);
        removeStore(STORAGE_KEYS.LAST_TYPED_USER);
        removeStore(STORAGE_KEYS.LAST_TYPED_TS);
        removeStore(STORAGE_KEYS.LAST_USER_NEXT_CLICK_TS);
        removeStore(STORAGE_KEYS.LAST_NAME_NEXT_CLICK_TS);
        removeStore(STORAGE_KEYS.LAST_LANDING_CLICK_TS);
    }

    function clearTelegramData(alsoClearDOM = true) {
        removeStore(STORAGE_KEYS.TG_RAW);
        removeStore(STORAGE_KEYS.TG_NAME);
        removeStore(STORAGE_KEYS.TG_USER);
        if (alsoClearDOM) {
            const tgTextBox = document.getElementById('ostad-ig-tg-text');
            const tgNameInp = document.getElementById('ostad-ig-tg-name');
            const tgUserInp = document.getElementById('ostad-ig-tg-username');
            const tgExtractedBox = document.getElementById('ostad-ig-tg-extracted');
            if (tgTextBox) tgTextBox.value = '';
            if (tgNameInp) tgNameInp.value = '';
            if (tgUserInp) tgUserInp.value = '';
            if (tgExtractedBox) tgExtractedBox.style.display = 'none';
        }
    }

    function addUniqueToArray(key, val) {
        if (!val) return;
        const arr = getJSON(key, []);
        if (!arr.includes(val)) {
            arr.push(val);
            setJSON(key, arr);
        }
    }

    function recordOutcome(id, outcome) {
        if (!id) return;
        if (outcome === 'success') addUniqueToArray(STORAGE_KEYS.SUCCESS_LOG, id);
        else if (outcome === 'human') addUniqueToArray(STORAGE_KEYS.HUMAN_LOG, id);
        else if (outcome === 'skip') addUniqueToArray(STORAGE_KEYS.SKIPPED_LOG, id);
        addUniqueToArray(STORAGE_KEYS.PROCESSED_SET, id);
    }

    function recordCompletedAccount(user, pass, numberUsed) {
        if (!user) return;
        const list = getJSON(STORAGE_KEYS.SAVED_ACCOUNTS, []);
        if (!list.some((a) => a.user === user)) {
            list.push({ user, pass: pass || DEFAULT_PASSWORD, number: numberUsed || '' });
            setJSON(STORAGE_KEYS.SAVED_ACCOUNTS, list);
        }
    }

    // ==================== AUTO COOKIE & USERNAME VAULT (QUETTA / LEMUR) ====================
    function detectLoggedInUsername(explicitUser) {
        if (explicitUser && explicitUser !== 'unknown') return String(explicitUser).replace(/^@/, '').trim();
        const stored = (getStore(STORAGE_KEYS.LAST_SUCCESS_USER, '') || getStore(STORAGE_KEYS.TG_USER, '') || '').trim();
        if (stored && stored !== 'unknown') return stored;
        try {
            const profLink = document.querySelector('a[href^="/"][role="link"] img[alt*="profile picture" i]');
            if (profLink && profLink.alt) {
                const m = profLink.alt.match(/^(.+?)'s profile picture/i);
                if (m && m[1]) return m[1].trim();
            }
            const navLinks = Array.from(document.querySelectorAll('nav a[href^="/"], a[aria-label="Profile" i]'));
            for (const a of navLinks) {
                const href = (a.getAttribute('href') || '').replace(/\//g, '');
                if (href && !['explore', 'reels', 'direct', 'accounts', 'notifications'].includes(href)) {
                    return href;
                }
            }
        } catch (e) {}
        return '';
    }

    function readAllIgCookies() {
        return new Promise((resolve) => {
            const mergeCookies = (gmList) => {
                const map = new Map();
                (gmList || []).forEach((c) => {
                    if (c && c.name) map.set(c.name, c.value || '');
                });
                (document.cookie || '').split(';').forEach((part) => {
                    const eq = part.indexOf('=');
                    if (eq > 0) {
                        const k = part.slice(0, eq).trim();
                        const v = part.slice(eq + 1).trim();
                        if (k && !map.has(k)) map.set(k, v);
                    }
                });
                const pairs = [];
                map.forEach((v, k) => pairs.push(k + '=' + v));
                const header = pairs.join('; ');
                const hasSessionId = map.has('sessionid') && Boolean(map.get('sessionid'));
                const dsUserId = map.get('ds_user_id') || '';
                return { header, hasSessionId, dsUserId };
            };

            try {
                if (window.OstadNative && typeof window.OstadNative.getFullCookies === 'function') {
                    const natCookie = String(window.OstadNative.getFullCookies() || '').trim();
                    if (natCookie) {
                        const pairs = natCookie.split(';').map((s) => s.trim()).filter(Boolean).map((p) => {
                            const eq = p.indexOf('=');
                            return eq > 0 ? { name: p.slice(0, eq).trim(), value: p.slice(eq + 1).trim() } : null;
                        }).filter(Boolean);
                        resolve(mergeCookies(pairs));
                        return;
                    }
                }
                if (typeof GM_cookie !== 'undefined' && GM_cookie && typeof GM_cookie.list === 'function') {
                    GM_cookie.list({ domain: 'instagram.com' }, (cookies, err) => {
                        if (!err && Array.isArray(cookies) && cookies.length) {
                            resolve(mergeCookies(cookies));
                        } else {
                            GM_cookie.list({ url: 'https://www.instagram.com/' }, (c2) => {
                                resolve(mergeCookies(Array.isArray(c2) ? c2 : []));
                            });
                        }
                    });
                    return;
                }
                if (typeof GM !== 'undefined' && GM && GM.cookie && typeof GM.cookie.list === 'function') {
                    Promise.resolve(GM.cookie.list({ domain: 'instagram.com' }))
                        .then((c) => resolve(mergeCookies(Array.isArray(c) ? c : [])))
                        .catch(() => resolve(mergeCookies([])));
                    return;
                }
            } catch (e) {}
            resolve(mergeCookies([]));
        });
    }

    function recordSheetLine(user, pass, cookie, num = '') {
        const cleanCookie = String(cookie || '').trim();
        const cleanUser = String(user || '').replace(/^@/, '').trim() || 'ig_user';
        const cleanPass = String(pass || '').trim() || getActivePassword();
        if (!cleanCookie) return;
        const lines = getJSON(STORAGE_KEYS.SHEET_LINES, []);
        const existingIdx = lines.findIndex((x) => x && x.user === cleanUser);
        const row = {
            user: cleanUser,
            pass: cleanPass,
            cookie: cleanCookie,
            num: String(num || ''),
            ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        if (existingIdx !== -1) lines[existingIdx] = row;
        else lines.push(row);
        setJSON(STORAGE_KEYS.SHEET_LINES, lines.slice(-200));
    }

    async function captureInstagramCookies(explicitUser = '') {
        try {
            const { header, hasSessionId, dsUserId } = await readAllIgCookies();
            if (!header) return null;
            const cur = getActiveItem();
            const username = detectLoggedInUsername(explicitUser) || (dsUserId ? ('id_' + dsUserId) : (cur ? cur.email : 'ig_user'));
            const entry = {
                username,
                cookies: header,
                hasSessionId,
                number: cur ? cur.email : '',
                savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            const list = getJSON(STORAGE_KEYS.SAVED_COOKIES, []);
            const idx = list.findIndex((item) => item.username === username);
            if (idx !== -1) list[idx] = entry;
            else list.unshift(entry);
            setJSON(STORAGE_KEYS.SAVED_COOKIES, list.slice(0, 80));
            recordSheetLine(username, getActivePassword(), header, cur ? cur.email : '');
            scheduleRender();
            return entry;
        } catch (e) {
            return null;
        }
    }

    window.__ostadOnNativeCookieCaptured = function (cookieHeader, explicitUser) {
        try {
            const header = String(cookieHeader || '').trim();
            if (!header) return;
            const cur = getActiveItem();
            const mUid = header.match(/ds_user_id=([^;\s]+)/);
            const username = detectLoggedInUsername(explicitUser) || (mUid && mUid[1] ? ('id_' + mUid[1]) : (cur ? cur.email : 'ig_user'));
            const hasSessionId = /sessionid=[^;]+/.test(header);
            const entry = {
                username,
                cookies: header,
                hasSessionId,
                number: cur ? cur.email : '',
                savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            const list = getJSON(STORAGE_KEYS.SAVED_COOKIES, []);
            const idx = list.findIndex((item) => item.username === username);
            if (idx !== -1) list[idx] = entry;
            else list.unshift(entry);
            setJSON(STORAGE_KEYS.SAVED_COOKIES, list.slice(0, 80));
            recordSheetLine(username, getActivePassword(), header, cur ? cur.email : '');
            setTopBanner('🍪 Sheet Line & Cookie Saved: @' + username);
            scheduleRender();
        } catch (e) {}
    };

    // ==================== INSTANT REACT INPUT & CLICK ENGINE ====================
    function isVisible(el) {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        const st = window.getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden' && st.opacity !== '0';
    }

    function dispatchFullInputEvents(input, value, isDelete = false) {
        try {
            input.dispatchEvent(new InputEvent('input', {
                bubbles: true, cancelable: true,
                inputType: isDelete ? 'deleteContentBackward' : 'insertText',
                data: isDelete ? null : value
            }));
        } catch (e) {
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function setNativeValue(input, value) {
        const proto = Object.getPrototypeOf(input);
        const desc = Object.getOwnPropertyDescriptor(proto, 'value') ||
                     Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        const setter = desc && desc.set;
        const prev = input.value;
        if (input._valueTracker) input._valueTracker.setValue(prev);
        if (setter) setter.call(input, value);
        else input.value = value;
    }

    async function instantFill(input, value) {
        if (!input || value == null) return false;
        const target = String(value);
        try {
            input.focus();
            setNativeValue(input, target);
            dispatchFullInputEvents(input, target, false);
            if (input.setSelectionRange) {
                try { input.setSelectionRange(target.length, target.length); } catch (e) {}
            }
            await sleep(CONFIG.AFTER_FIELD_DELAY);
            return true;
        } catch (e) { return false; }
    }

    async function humanTypeFast(input, value) {
        if (!input || value == null) return false;
        const target = String(value);
        try {
            input.focus();
            if (input.value) {
                setNativeValue(input, '');
                dispatchFullInputEvents(input, '', true);
                await sleep(16);
            }
            let built = '';
            for (let i = 0; i < target.length; i++) {
                const ch = target[i];
                built += ch;
                try {
                    input.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true, cancelable: true }));
                } catch (e) {}
                setNativeValue(input, built);
                try {
                    input.dispatchEvent(new InputEvent('input', {
                        bubbles: true, cancelable: true,
                        inputType: 'insertText', data: ch
                    }));
                } catch (e) {
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }
                try {
                    input.dispatchEvent(new KeyboardEvent('keyup', { key: ch, bubbles: true }));
                } catch (e) {}
                await sleep(15 + (i % 3) * 4);
            }
            input.dispatchEvent(new Event('change', { bubbles: true }));
            if (input.setSelectionRange) {
                try { input.setSelectionRange(target.length, target.length); } catch (e) {}
            }
            await sleep(100);
            return true;
        } catch (e) {
            return await instantFill(input, target);
        }
    }

    function smartTouchClick(el) {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        if (rect.top < 54 || rect.bottom > window.innerHeight - 90) {
            try { el.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' }); } catch (e) {}
        }
        const r2 = el.getBoundingClientRect();
        const x = r2.left + r2.width / 2;
        const y = r2.top + r2.height / 2;
        const target = el.closest('button, [role="button"], [role="link"], a, div[tabindex="0"]') || el;
        ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((evt) => {
            target.dispatchEvent(new MouseEvent(evt, {
                bubbles: true, cancelable: true, view: window,
                clientX: x, clientY: y,
                buttons: evt === 'mousedown' || evt === 'pointerdown' ? 1 : 0
            }));
        });
        try {
            target.click();
        } catch (e) {
            target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y }));
        }
        return true;
    }

    function isForbiddenControlText(txt) {
        return /resend|get a new code|send new code|send again|try another way|^cancel$|^manage visibility$/i.test(String(txt || '').trim());
    }

    function hasActiveSpinner() {
        const vh = window.innerHeight || 720;
        const els = Array.from(document.querySelectorAll(
            '[role="progressbar"]:not([aria-hidden="true"]), svg[aria-label*="Loading" i], svg[aria-label*="Checking" i]'
        ));
        const active = els.some((el) => {
            if (el.closest('#ostad-ig-root') || !isVisible(el)) return false;
            const r = el.getBoundingClientRect();
            return r.width >= 16 && r.width <= 115 && r.top >= 48 && r.bottom <= vh - 48;
        });
        if (!active) {
            spinnerSeenSince = 0;
            return false;
        }
        if (!spinnerSeenSince) spinnerSeenSince = Date.now();
        if (Date.now() - spinnerSeenSince > 1900) return false;
        return true;
    }

    function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    function matchesText(txt, target) {
        if (txt === target) return true;
        return new RegExp('^' + escapeRegex(target) + '(\\s|$)', 'i').test(txt);
    }

    function getClickableElements(rootScope = document) {
        const primary = Array.from(rootScope.querySelectorAll(
            'button, [role="button"], [role="link"], a, input[type="submit"], div[tabindex="0"], span[tabindex="0"]'
        ));
        const seen = new Set(primary);
        const extra = [];
        Array.from(rootScope.querySelectorAll('div, span')).forEach((el) => {
            if (seen.has(el) || el.closest('#ostad-ig-root')) return;
            const txt = (el.textContent || '').trim();
            if (!txt || txt.length > 65 || el.children.length > 3) return;
            try {
                if (window.getComputedStyle(el).cursor === 'pointer') {
                    seen.add(el);
                    extra.push(el);
                }
            } catch (e) {}
        });
        return primary.concat(extra);
    }

    function findButtonByText(targets, rootScope = document) {
        const list = getClickableElements(rootScope);
        for (const t of targets) {
            for (const el of list) {
                if (el.closest('#ostad-ig-root') || !isVisible(el)) continue;
                const btnTarget = el.closest('button, [role="button"], [role="link"]') || el;
                if (btnTarget.disabled || btnTarget.getAttribute('aria-disabled') === 'true') continue;
                const txt = (el.innerText || el.textContent || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
                if (!txt || isForbiddenControlText(txt)) continue;
                if (matchesText(txt, t)) return btnTarget;
            }
        }
        return null;
    }

    function findClickableContains(patterns, rootScope = document) {
        const list = getClickableElements(rootScope);
        for (const p of patterns) {
            for (const el of list) {
                if (el.closest('#ostad-ig-root') || !isVisible(el)) continue;
                const btnTarget = el.closest('button, [role="button"], [role="link"], a, [tabindex]') || el;
                if (btnTarget.disabled || btnTarget.getAttribute('aria-disabled') === 'true') continue;
                const txt = (el.innerText || el.textContent || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
                if (!txt || isForbiddenControlText(txt)) continue;
                if (typeof p === 'string' ? txt.toLowerCase().includes(p.toLowerCase()) : p.test(txt)) {
                    return btnTarget;
                }
            }
        }
        // Touch-device fallback: Meta mobile rows sometimes render without cursor:pointer or role="button"
        const fallbackNodes = Array.from(rootScope.querySelectorAll('div, span, p')).filter((el) => {
            if (el.closest('#ostad-ig-root') || !isVisible(el) || el.children.length > 2) return false;
            const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
            return t.length > 0 && t.length <= 65 && !isForbiddenControlText(t);
        });
        for (const p of patterns) {
            for (const el of fallbackNodes) {
                const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                if (typeof p === 'string' ? txt.toLowerCase().includes(p.toLowerCase()) : p.test(txt)) {
                    return el.closest('button, [role="button"], [role="link"], a, [tabindex]') || el;
                }
            }
        }
        return null;
    }

    function findFullNameInput() {
        const direct =
            document.querySelector('input[name="fullName"]') ||
            document.querySelector('input[name="fullname"]') ||
            document.querySelector('input[autocomplete="name"]') ||
            document.querySelector('input[aria-label*="Full name" i]') ||
            document.querySelector('input[placeholder*="Full name" i]') ||
            document.querySelector('input[aria-label*="Name" i]') ||
            document.querySelector('input[placeholder*="Name" i]');
        if (direct && !direct.closest('#ostad-ig-root')) return direct;

        const candidates = Array.from(document.querySelectorAll('input[type="text"], input:not([type])')).filter((inp) => {
            if (inp.closest('#ostad-ig-root')) return false;
            const rect = inp.getBoundingClientRect();
            return rect.width > 40 && rect.height > 15;
        });
        return candidates[0] || null;
    }

    function getLoginInputs() {
        const passInput =
            document.querySelector('input[name="password"]') ||
            document.querySelector('input[autocomplete="current-password"]') ||
            document.querySelector('input[type="password"]');
        if (!passInput || passInput.closest('#ostad-ig-root')) return { userInput: null, passInput: null };
        const scope = passInput.closest('form') || document;
        const userInput =
            scope.querySelector('input[name="username"]') ||
            scope.querySelector('input[autocomplete="username"]') ||
            scope.querySelector('input[type="text"]');
        return {
            userInput: userInput && !userInput.closest('#ostad-ig-root') ? userInput : null,
            passInput
        };
    }

    function executeClick(el, wait) {
        if (!el) return;
        isProcessing = true;
        smartTouchClick(el);
        setTimeout(() => { isProcessing = false; }, wait || CONFIG.STEP_WAIT_MS);
    }

    function isHumanChallengeText(t) {
        const l = (t || '').toLowerCase();
        return l.includes("confirm you're human") || l.includes("confirm youre human") ||
               l.includes("suspicious login attempt") || l.includes("help us confirm you own this account") ||
               l.includes("security check") || l.includes("challenge_required") ||
               l.includes("we detected an unusual login attempt");
    }
    function isNoInstagramProfileSheet(t) {
        const l = (t || '').toLowerCase();
        return l.includes('no instagram profile found') || l.includes('matched a meta account');
    }
    function isFindAccountPopup(t) {
        const l = (t || '').toLowerCase();
        return l.includes('find your account') || l.includes('find account') ||
               l.includes("couldn't find your account") || l.includes('couldnt find your account') ||
               l.includes('no account found');
    }

    function hasUsernameErrorNearInput(userInp) {
        const container = userInp?.closest('form') || userInp?.parentElement?.parentElement?.parentElement || document.body;
        const txt = (container?.innerText || '').toLowerCase();
        return (
            txt.includes("isn't available") ||
            txt.includes('is not available') ||
            txt.includes('not available') ||
            txt.includes('already taken') ||
            txt.includes('try another')
        );
    }

    function isUsernameAvailableAndReady(userInp, nextBtn) {
        if (!userInp || !nextBtn) return false;
        const btnTarget = nextBtn.closest('button, [role="button"]') || nextBtn;
        if (btnTarget.disabled || btnTarget.getAttribute('aria-disabled') === 'true') return false;
        if (hasUsernameErrorNearInput(userInp)) return false;

        const spinner = document.querySelector(
            '[role="progressbar"]:not([aria-hidden="true"]), svg[aria-label*="Loading" i], svg[aria-label*="Checking" i]'
        );
        if (spinner && !spinner.closest('#ostad-ig-root') && isVisible(spinner)) return false;

        const container = userInp.closest('form') || userInp.parentElement?.parentElement?.parentElement || document.body;
        const hasGreen = Array.from(container.querySelectorAll('svg, span, div, img')).some((el) => {
            if (el.closest('#ostad-ig-root')) return false;
            const aria = (el.getAttribute('aria-label') || '').toLowerCase();
            const title = (el.getAttribute('title') || '').toLowerCase();
            if (aria.includes('check') || aria.includes('available') ||
                aria.includes('verified') || aria.includes('success') ||
                title.includes('available')) return true;
            const s = window.getComputedStyle(el);
            const col = s.color || '';
            const stroke = el.getAttribute('stroke') || s.stroke || '';
            const fill = el.getAttribute('fill') || s.fill || '';
            const green = /(#16a34a|#22c55e|#10b981|#059669|green)/i;
            return green.test(col) || green.test(stroke) || green.test(fill);
        });
        return hasGreen;
    }

    // ==================== QUEUE & SOLID NUMBER ACCOUNTING ====================
    function sanitizeQueue(rawQueue) {
        const processed = new Set(getJSON(STORAGE_KEYS.PROCESSED_SET, []));
        const seen = new Set();
        const out = [];
        (Array.isArray(rawQueue) ? rawQueue : []).forEach((item) => {
            const id = (typeof item === 'string' ? item : item?.id || '').trim();
            if (!id || processed.has(id) || seen.has(id)) return;
            seen.add(id);
            out.push({
                id,
                tgUser: item?.tgUser || '',
                tgName: item?.tgName || '',
                status: 'pending'
            });
        });
        if (out.length > 0) out[0].status = 'active';
        return out;
    }

    function syncNumberInputWithQueue(queue) {
        const emailBox = document.getElementById('ostad-ig-emails');
        const remainingIds = queue.map((q) => q.id);
        const joined = remainingIds.join('\n');
        setJSON(STORAGE_KEYS.ORIGINAL_LIST, remainingIds);
        setStore(STORAGE_KEYS.RAW_EMAILS, joined);
        if (emailBox && document.activeElement !== emailBox) {
            emailBox.value = joined;
        }
    }

    function getActiveItem() {
        const queue = sanitizeQueue(getJSON(STORAGE_KEYS.QUEUE, []));
        setJSON(STORAGE_KEYS.QUEUE, queue);
        if (!queue.length) return null;
        const active = queue.find((q) => q.status === 'active') || queue[0];
        const tgName = (getStore(STORAGE_KEYS.TG_NAME, '') || '').trim();
        const tgUser = (getStore(STORAGE_KEYS.TG_USER, '') || '').trim();
        return {
            email: active.id,
            password: getActivePassword(),
            tgUser: tgUser || active.tgUser || '',
            tgName: tgName || active.tgName || ''
        };
    }

    function advanceQueueWithOutcome({ outcome, reason, keepHolding, pauseAfter }) {
        let queue = sanitizeQueue(getJSON(STORAGE_KEYS.QUEUE, []));
        let removed = '';
        if (queue.length > 0) {
            const idx = queue.findIndex((q) => q.status === 'active');
            removed = idx !== -1 ? queue.splice(idx, 1)[0].id : queue.shift().id;
        }

        if (removed) {
            recordOutcome(removed, outcome);
            if (outcome === 'human') setTopBanner('⚡ Human: ' + removed + ' (Removed & Hold)');
            else if (outcome === 'skip') setTopBanner('✕ Skipped: ' + removed + ' → Next');
            else if (outcome === 'success') setTopBanner('✓ Success: ' + removed + ' (Saved in Ledger)');
        }

        queue = sanitizeQueue(queue);
        if (queue.length > 0) queue[0].status = 'active';
        setJSON(STORAGE_KEYS.QUEUE, queue);
        syncNumberInputWithQueue(queue);
        resetLoginStateForNumber();
        resetTaskSessionFlags();

        if (pauseAfter) {
            setStore(STORAGE_KEYS.IS_RUNNING, 'false');
            setStore(STORAGE_KEYS.HOLD_NEXT, 'true');
        } else if (!keepHolding) {
            setStore(STORAGE_KEYS.HOLD_NEXT, 'false');
        }

        if (queue.length === 0) {
            setStore(STORAGE_KEYS.IS_RUNNING, 'false');
            setStore(STORAGE_KEYS.HOLD_NEXT, 'false');
            setTopBanner(reason || 'All numbers finished! 🎉');
        }

        scheduleRender();
    }

    // ==================== TEMPMAIL.FISH (ARRAY + OBJ) / TEMPMAIL.PLUS / MAIL.TM / CUSTOM API ENGINE ====================
    function appendCacheBust(url) {
        try {
            const sep = url.includes('?') ? '&' : '?';
            return url + sep + '_t=' + Date.now();
        } catch (e) {
            return url;
        }
    }

    const nativeHttpPending = new Map();
    let nativeHttpSeq = 1;
    window.__ostadNativeHttpCb = function (reqId, b64Payload) {
        const entry = nativeHttpPending.get(String(reqId));
        if (!entry) return;
        nativeHttpPending.delete(String(reqId));
        clearTimeout(entry.timer);
        try {
            const bin = atob(String(b64Payload || ''));
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const jsonStr = typeof TextDecoder === 'function'
                ? new TextDecoder('utf-8').decode(bytes)
                : decodeURIComponent(escape(bin));
            const res = JSON.parse(jsonStr);
            const status = Number(res.status || 0);
            const rawTxt = String(res.body || '');
            let data = null;
            try { data = rawTxt ? JSON.parse(rawTxt) : null; } catch (_) { data = rawTxt; }
            if (res.ok && ((status >= 200 && status < 300) || status === 204)) {
                entry.resolve({ status, data });
            } else {
                entry.reject(new Error(res.error || data?.message || data?.error || data?.detail || ('HTTP ' + status)));
            }
        } catch (err) {
            entry.reject(err instanceof Error ? err : new Error(String(err)));
        }
    };

    function apiHttp(url, method = 'GET', headers = {}, body = null) {
        return new Promise((resolve, reject) => {
            const reqMethod = String(method || 'GET').toUpperCase();
            const finalUrl = reqMethod === 'GET' ? appendCacheBust(url) : url;
            const reqHeaders = { Accept: 'application/ld+json, application/json', ...headers };
            if (body !== null && !reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
            let settled = false;
            const doneResolve = (val) => { if (!settled) { settled = true; resolve(val); } };
            const doneReject = (err) => { if (!settled) { settled = true; reject(err); } };

            if (window.OstadNative && typeof window.OstadNative.httpRequestAsync === 'function') {
                const reqId = 'n_' + (nativeHttpSeq++);
                const bodyStr = body === null ? '' : (typeof body === 'string' ? body : JSON.stringify(body));
                const timer = setTimeout(() => {
                    nativeHttpPending.delete(reqId);
                    doneReject(new Error('Native API Timeout'));
                }, CONFIG.API_TIMEOUT_MS + 2000);
                nativeHttpPending.set(reqId, { resolve: doneResolve, reject: doneReject, timer });
                try {
                    window.OstadNative.httpRequestAsync(reqId, finalUrl, reqMethod, JSON.stringify(reqHeaders), bodyStr);
                    return;
                } catch (e) {
                    nativeHttpPending.delete(reqId);
                    clearTimeout(timer);
                }
            }

            const useFetch = async () => {
                const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
                const timer = ctrl ? setTimeout(() => ctrl.abort(), CONFIG.API_TIMEOUT_MS) : null;
                try {
                    const res = await fetch(finalUrl, {
                        method: reqMethod,
                        headers: reqHeaders,
                        body: body === null ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
                        credentials: 'omit',
                        mode: 'cors',
                        cache: 'no-store',
                        signal: ctrl?.signal
                    });
                    const txt = await res.text();
                    let data = null;
                    try { data = txt ? JSON.parse(txt) : null; } catch (_) { data = txt; }
                    if (res.ok || res.status === 204) doneResolve({ status: res.status, data });
                    else doneReject(new Error(data?.message || data?.error || data?.detail || ('HTTP ' + res.status)));
                } catch (err) {
                    const hasGm = typeof GM_xmlhttpRequest === 'function' || (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function');
                    const msg = err?.name === 'AbortError'
                        ? 'API Timeout'
                        : (!hasGm
                            ? 'CORS blocked — use Android App, Via Scripts or Tampermonkey'
                            : (err?.message || 'Network error'));
                    doneReject(new Error(msg));
                } finally {
                    if (timer) clearTimeout(timer);
                }
            };

            const gmFn = typeof GM_xmlhttpRequest === 'function'
                ? GM_xmlhttpRequest
                : (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function' ? GM.xmlHttpRequest : null);

            if (gmFn) {
                const safetyTimer = setTimeout(() => doneReject(new Error('API Timeout')), CONFIG.API_TIMEOUT_MS + 1500);
                const gmHeaders = reqMethod === 'GET'
                    ? { ...reqHeaders, 'Cache-Control': 'no-cache, no-store', Pragma: 'no-cache' }
                    : reqHeaders;
                const gmReqObj = {
                    method: reqMethod,
                    url: finalUrl,
                    headers: gmHeaders,
                    timeout: CONFIG.API_TIMEOUT_MS,
                    onload: (r) => {
                        clearTimeout(safetyTimer);
                        const status = Number(r?.status || 0);
                        if (status === 0) {
                            useFetch();
                            return;
                        }
                        const rawTxt = typeof r?.responseText === 'string'
                            ? r.responseText
                            : (typeof r?.response === 'string' ? r.response : '');
                        let data = null;
                        if (rawTxt) {
                            try { data = JSON.parse(rawTxt); } catch (_) { data = rawTxt; }
                        } else if (r?.response && typeof r.response === 'object') {
                            data = r.response;
                        }
                        if ((status >= 200 && status < 300) || status === 204) doneResolve({ status, data });
                        else doneReject(new Error(data?.message || data?.error || data?.detail || ('HTTP ' + status)));
                    },
                    onerror: () => { clearTimeout(safetyTimer); useFetch(); },
                    ontimeout: () => { clearTimeout(safetyTimer); doneReject(new Error('API Timeout')); },
                    onabort: () => { clearTimeout(safetyTimer); doneReject(new Error('API Aborted')); }
                };
                if (body !== null) {
                    gmReqObj.data = typeof body === 'string' ? body : JSON.stringify(body);
                }
                try {
                    gmFn(gmReqObj);
                } catch (e) {
                    clearTimeout(safetyTimer);
                    useFetch();
                }
            } else {
                useFetch();
            }
        });
    }

    function findFirstEmailInJson(val) {
        if (typeof val === 'string') {
            const m = val.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
            return m ? m[0] : '';
        }
        if (Array.isArray(val)) {
            for (const x of val) {
                const hit = findFirstEmailInJson(x);
                if (hit) return hit;
            }
        } else if (val && typeof val === 'object') {
            for (const v of Object.values(val)) {
                const hit = findFirstEmailInJson(v);
                if (hit) return hit;
            }
        }
        return '';
    }

    async function createByProvider(provider) {
        const used = new Set(getJSON(STORAGE_KEYS.USED_EMAILS, []));
        let email = '';
        let authKey = '';
        let mailPass = '';

        if (provider === 'custom') {
            const cUrl = (getStore(STORAGE_KEYS.CUSTOM_CREATE_URL, '') || '').trim();
            if (!cUrl) throw new Error('Settings-এ Custom Create URL দিন');
            const cAuth = (getStore(STORAGE_KEYS.CUSTOM_AUTH, '') || '').trim();
            const headers = cAuth ? { Authorization: cAuth } : {};
            const res = await apiHttp(cUrl, 'POST', headers, {});
            email = findFirstEmailInJson(res.data);
            if (!email) throw new Error('Custom API email দেয়নি');
            authKey = String(res.data?.authKey || res.data?.token || cAuth || '');
        } else if (provider === 'getnada') {
            let domains = ['getnada.com', 'blondmail.com', 'givmail.com'];
            try {
                const domRes = await apiHttp('https://inboxes.com/api/v2/domain', 'GET');
                const domList = Array.isArray(domRes.data?.domains)
                    ? domRes.data.domains.map((d) => String(d?.qdn || '').trim()).filter((x) => x.includes('.'))
                    : [];
                if (domList.length) domains = domList;
            } catch (e) {}
            const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
            let local = '';
            for (let i = 0; i < 10; i++) local += chars[Math.floor(Math.random() * chars.length)];
            email = local + '@' + domains[Math.floor(Math.random() * domains.length)];
            await apiHttp('https://inboxes.com/api/v2/inbox/' + encodeURIComponent(email), 'GET');
            authKey = 'getnada';
        } else if (provider === 'tempmailplus') {
            const domains = ['mailto.plus', 'fexpost.com', 'fexbox.org', 'rover.info', 'chitthi.in', 'fextemp.com'];
            const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
            let local = '';
            for (let i = 0; i < 10; i++) local += chars[Math.floor(Math.random() * chars.length)];
            email = local + '@' + domains[Math.floor(Math.random() * domains.length)];
            await apiHttp('https://tempmail.plus/api/mails?email=' + encodeURIComponent(email) + '&epin=', 'GET');
            authKey = 'tempmailplus';
        } else if (provider === 'tempfish') {
            const res = await apiHttp('https://api.tempmail.fish/emails/new-email', 'POST', {}, {});
            const d = res.data?.data && typeof res.data.data === 'object' ? res.data.data : (res.data || {});
            email = String(d.email || '').trim();
            authKey = String(d.authKey || '').trim();
            if (!email || !authKey || !email.includes('@')) throw new Error('TempMail.fish response invalid');
        } else if (provider === 'mailtm') {
            const domRes = await apiHttp('https://api.mail.tm/domains', 'GET');
            const members = Array.isArray(domRes.data)
                ? domRes.data
                : (Array.isArray(domRes.data?.['hydra:member']) ? domRes.data['hydra:member'] : []);
            const domains = members
                .filter((m) => m && m.isActive !== false)
                .map((m) => String(m?.domain || '').trim())
                .filter((d) => d.includes('.'));
            if (!domains.length) throw new Error('Mail.tm domains unavailable');
            const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
            let local = '';
            for (let i = 0; i < 11; i++) local += chars[Math.floor(Math.random() * chars.length)];
            email = local + '@' + domains[Math.floor(Math.random() * domains.length)];
            mailPass = 'Os!' + local + '9';
            await apiHttp('https://api.mail.tm/accounts', 'POST', {}, { address: email, password: mailPass });
            const tokRes = await apiHttp('https://api.mail.tm/token', 'POST', {}, { address: email, password: mailPass });
            authKey = String(tokRes.data?.token || '');
            if (!authKey) throw new Error('Mail.tm token missing');
        } else {
            const cfgHeaders = {};
            const cxTok = (getStore(STORAGE_KEYS.MAIL_CX_TOKEN, '') || '').trim();
            if (cxTok) cfgHeaders['x-api-token'] = cxTok;
            const cfg = await apiHttp('https://api.mail.cx/v1/config', 'GET', cfgHeaders);
            const domains = [];
            const walk = (v) => {
                if (Array.isArray(v)) v.forEach(walk);
                else if (v && typeof v === 'object') {
                    ['domain', 'name'].forEach((k) => {
                        if (typeof v[k] === 'string' && v[k].includes('.')) {
                            const dm = v[k].replace(/^@/, '').trim().toLowerCase();
                            if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(dm)) domains.push(dm);
                        }
                    });
                    Object.values(v).forEach(walk);
                }
            };
            walk(cfg.data);
            const uniq = Array.from(new Set(domains));
            if (!uniq.length) throw new Error('Mail.cx /v1/config returned no domains');
            const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
            let local = '';
            for (let i = 0; i < 12; i++) local += chars[Math.floor(Math.random() * chars.length)];
            email = local + '@' + uniq[Math.floor(Math.random() * uniq.length)];
        }

        if (used.has(email.toLowerCase())) throw new Error('Duplicate email generated');
        used.add(email.toLowerCase());
        setJSON(STORAGE_KEYS.USED_EMAILS, Array.from(used).slice(-80));

        const box = {
            provider,
            email,
            authKey,
            mailPass,
            otpCode: '',
            delOtpCode: '',
            runningOtp: '',
            lastInboxDebug: 'Ready (0 mails)',
            otpHistory: [],
            usedOtps: [],
            rejectedOtps: [],
            createdAt: Date.now()
        };
        msgDetailCache.clear();
        submittedEmails.clear();
        submittedOtps.clear();
        otpBlockedOnScreen = false;
        saveMailboxState(box);
        mailPillDismissed = false;
        otpListOpen = false;
        scheduleRender();
        return box;
    }

    function saveMailboxState(box) {
        if (!box || !box.email) return;
        setJSON(STORAGE_KEYS.ACTIVE_MAILBOX, box);
    }

    function recordOtpInBox(box, code, opts = {}) {
        if (!box || !code) return;
        const clean = String(code).trim();
        if (!/^[0-9]{6}$/.test(clean)) return;
        const list = Array.isArray(box.otpHistory) ? box.otpHistory : [];
        const existing = list.find((o) => o && o.code === clean);
        if (existing) {
            if (opts.used) existing.used = true;
            if (opts.rejected) existing.rejected = true;
            if (opts.source) existing.source = opts.source;
        } else {
            list.unshift({
                code: clean,
                receivedAt: opts.receivedAt || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                used: Boolean(opts.used),
                rejected: Boolean(opts.rejected),
                source: opts.source || 'Inbox'
            });
        }
        box.otpHistory = list.slice(0, 15);
    }

    function matchMaskedEmail(masked, candidate) {
        if (!masked || !candidate || !masked.includes('@') || !candidate.includes('@')) return false;
        const [mLoc, mDom] = masked.toLowerCase().trim().split('@');
        const [cLoc, cDom] = candidate.toLowerCase().trim().split('@');
        const matchPart = (mask, real) => {
            if (!mask || !real) return false;
            const first = mask[0];
            const last = mask[mask.length - 1];
            if (first !== '*' && real[0] !== first) return false;
            if (last !== '*' && real[real.length - 1] !== last) return false;
            return true;
        };
        const mParts = mDom.split('.');
        const cParts = cDom.split('.');
        if (mParts.length !== cParts.length) return matchPart(mLoc, cLoc) && matchPart(mDom, cDom);
        return matchPart(mLoc, cLoc) && mParts.every((mp, i) => matchPart(mp, cParts[i]));
    }

    function resolveMailboxForOtp(bodyTxt) {
        const active = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
        if (!active || !active.email) return null;
        const maskMatch = String(bodyTxt || '').match(/([a-z0-9*._+-]+@[a-z0-9*.-]+\.[a-z*]{2,})/i);
        if (maskMatch && maskMatch[1]) {
            const m = maskMatch[1].toLowerCase();
            if (m === active.email.toLowerCase() || matchMaskedEmail(m, active.email)) return active;
        }
        return active;
    }

    async function createAutoMailbox() {
        return await createByProvider(getProvider());
    }

    function stripEmailHtmlToText(raw) {
        const input = String(raw || '');
        if (!input) return '';
        let text = input;
        if (typeof DOMParser === 'function' && /<[a-z][\s\S]*>/i.test(input)) {
            try {
                const doc = new DOMParser().parseFromString(input, 'text/html');
                doc.querySelectorAll('style, script, head, title, meta, link, noscript').forEach((n) => n.remove());
                doc.querySelectorAll('br, p, div, tr, td, th, li, h1, h2, h3, h4, h5, h6').forEach((n) => n.append(' '));
                text = doc.body?.textContent || '';
            } catch (e) { text = input; }
        }
        return text
            .replace(/<!--[\s\S]*?-->/g, ' ')
            .replace(/<head[\s\S]*?<\/head>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/https?:\/\/[^\s"'<>]+/gi, ' ')
            .replace(/&#[0-9]{2,8};|&#x[0-9a-f]+;/gi, ' ')
            .replace(/#[0-9a-f]{3,8}\b/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/\\r\\n|\\n|\\r|\\t/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function collectReadableSegments(msg) {
        if (!msg) return { subject: '', plain: '', intro: '', htmlText: '' };
        if (typeof msg === 'string') {
            return { subject: '', plain: stripEmailHtmlToText(msg), intro: '', htmlText: '' };
        }
        const subject = typeof msg.subject === 'string' ? stripEmailHtmlToText(msg.subject) : '';
        const intro = [msg.intro, msg.snippet, msg.preview]
            .filter((x) => typeof x === 'string' && x.trim().length > 0)
            .map(stripEmailHtmlToText)
            .join(' ');
        const rawPlain = [msg.text, msg.body, msg.textBody, msg.text_body, msg.plain, msg.content]
            .filter((x) => typeof x === 'string' && x.trim().length > 0)
            .join(' ');
        const plain = stripEmailHtmlToText(rawPlain);
        const rawHtmlArr = Array.isArray(msg.html) ? msg.html.join(' ') : (typeof msg.html === 'string' ? msg.html : '');
        const rawHtml = [rawHtmlArr, typeof msg.htmlBody === 'string' ? msg.htmlBody : '', typeof msg.html_body === 'string' ? msg.html_body : '', typeof msg.bodyHtml === 'string' ? msg.bodyHtml : ''].filter(Boolean).join(' ');
        const htmlText = stripEmailHtmlToText(rawHtml);
        return { subject, plain, intro, htmlText };
    }

    function extractOtpCandidatesFromMsg(msg) {
        const { subject, plain, intro, htmlText } = collectReadableSegments(msg);
        const found = [];
        const push = (c) => {
            const clean = String(c || '').trim();
            if (/^[0-9]{6}$/.test(clean) && !found.includes(clean)) found.push(clean);
        };

        const scanSeg = (seg) => {
            if (!seg) return;
            const subjLead = seg.matchAll(/(?<![0-9])([0-9]{6})\s+(?:is\s+your|is\s+the)\s+(?:instagram|meta|confirmation|verification|security)?\s*code/gi);
            for (const m of subjLead) push(m[1]);

            const labeled = seg.matchAll(/(?:confirmation|verification|security|one[- ]time|otp|passcode|your\s+code|enter\s+this\s+code|enter\s+code|code)\s*(?:is|:|-|=)?\s*([0-9]{6}|[0-9]{3}[\s\-\u00A0]+[0-9]{3})(?![0-9])/gi);
            for (const m of labeled) push(m[1].replace(/\D/g, ''));

            const spaced6 = seg.matchAll(/(?<![0-9])([0-9]\s+[0-9]\s+[0-9]\s+[0-9]\s+[0-9]\s+[0-9])(?![0-9])/g);
            for (const m of spaced6) push(m[1].replace(/\D/g, ''));

            const split3x3 = seg.matchAll(/(?<![0-9])([0-9]{3}[\s\-\u00A0]+[0-9]{3})(?![0-9])/g);
            for (const m of split3x3) push(m[1].replace(/\D/g, ''));

            const raw6 = seg.matchAll(/(?<![0-9])([0-9]{6})(?![0-9])/g);
            for (const m of raw6) push(m[1]);
        };

        // Strictly prioritize clean subject & plain text first, then intro, then sanitized visible HTML
        scanSeg(subject);
        scanSeg(plain);
        scanSeg(intro);
        scanSeg(htmlText);
        return found;
    }

    function parseMsgTimestamp(m) {
        const raw = m?.createdAt || m?.created_at || m?.date || m?.receivedAt || m?.received_at || m?.sentAt || m?.sent_at || m?.updatedAt || m?.updated_at || m?.time || m?.timestamp || 0;
        if (typeof raw === 'number' && Number.isFinite(raw)) {
            return raw > 0 && raw < 1e12 ? raw * 1000 : raw;
        }
        const str = String(raw || '').trim();
        if (/^\d{10,13}$/.test(str)) {
            const n = Number(str);
            return n < 1e12 ? n * 1000 : n;
        }
        return Date.parse(str) || 0;
    }

    function sortNewestMessages(arr) {
        if (!Array.isArray(arr)) return [];
        return [...arr]
            .filter((x) => x && typeof x === 'object')
            .sort((a, b) => parseMsgTimestamp(b) - parseMsgTimestamp(a));
    }

    async function fetchMailboxOtp(box, ignoreOtps = []) {
        if (!box || !box.email) return '';
        const skip = new Set([
            ...(Array.isArray(ignoreOtps) ? ignoreOtps : []),
            ...(Array.isArray(box.rejectedOtps) ? box.rejectedOtps : [])
        ].map((x) => String(x || '').trim()).filter(Boolean));

        const pickFromMessages = (msgs) => {
            const cleanMsgs = (Array.isArray(msgs) ? msgs : []).filter((m) => m && typeof m === 'object');
            const allOrdered = [];
            for (const m of cleanMsgs) {
                const cands = extractOtpCandidatesFromMsg(m);
                if (cands.length > 0) {
                    const primary = cands[0];
                    recordOtpInBox(box, primary, {
                        used: Array.isArray(box.usedOtps) && box.usedOtps.includes(primary),
                        rejected: Array.isArray(box.rejectedOtps) && box.rejectedOtps.includes(primary),
                        source: m?.subject ? String(m.subject).slice(0, 18) : 'Inbox'
                    });
                    cands.forEach((c) => { if (!allOrdered.includes(c)) allOrdered.push(c); });
                }
            }
            const nextFresh = allOrdered.find((c) => !skip.has(c)) || '';
            if (nextFresh) {
                box.runningOtp = nextFresh;
                box.lastInboxDebug = cleanMsgs.length + ' mail(s) · OTP ' + nextFresh;
            } else if (!cleanMsgs.length) {
                box.lastInboxDebug = '0 mails in inbox (' + (box.provider || 'api') + ')';
            } else {
                const topSubj = String(cleanMsgs[0]?.subject || 'No subject').slice(0, 26);
                box.lastInboxDebug = cleanMsgs.length + ' mail(s) [' + topSubj + '] — waiting new OTP';
            }
            saveMailboxState(box);
            scheduleRender();
            return nextFresh;
        };

        if (box.provider === 'custom') {
            const tpl = (getStore(STORAGE_KEYS.CUSTOM_INBOX_URL, '') || '').trim();
            if (!tpl) throw new Error('Settings-এ Custom Inbox URL দিন');
            const url = tpl.replace(/\{\{email\}\}/gi, encodeURIComponent(box.email));
            const auth = box.authKey || (getStore(STORAGE_KEYS.CUSTOM_AUTH, '') || '').trim();
            const headers = auth ? { Authorization: auth } : {};
            const res = await apiHttp(url, 'GET', headers);
            if (res.status === 204) return pickFromMessages([]);
            const msgs = Array.isArray(res.data)
                ? sortNewestMessages(res.data)
                : (Array.isArray(res.data?.messages) ? sortNewestMessages(res.data.messages) : [res.data]);
            return pickFromMessages(msgs);
        }

        if (box.provider === 'getnada') {
            const res = await apiHttp('https://inboxes.com/api/v2/inbox/' + encodeURIComponent(box.email), 'GET');
            const rawMsgs = Array.isArray(res.data?.msgs) ? res.data.msgs : [];
            const list = sortNewestMessages(rawMsgs.map((m) => ({
                ...m,
                subject: m?.s || m?.subject || '',
                createdAt: m?.cr || m?.createdAt || 0
            }))).slice(0, 6);
            const enriched = [];
            for (const msg of list) {
                if (msg?.uid) {
                    const cacheKey = 'gn:' + msg.uid;
                    if (msgDetailCache.has(cacheKey)) {
                        enriched.push(msgDetailCache.get(cacheKey));
                        continue;
                    }
                    try {
                        const detail = await apiHttp('https://inboxes.com/api/v2/message/' + encodeURIComponent(msg.uid), 'GET');
                        if (detail?.data && typeof detail.data === 'object') {
                            const merged = {
                                ...msg,
                                subject: detail.data.s || msg.subject,
                                text: detail.data.text || '',
                                html: detail.data.html || ''
                            };
                            if (merged.text || merged.html || merged.subject) msgDetailCache.set(cacheKey, merged);
                            enriched.push(merged);
                            continue;
                        }
                    } catch (e) {}
                }
                enriched.push(msg);
            }
            return pickFromMessages(enriched);
        }

        if (box.provider === 'tempmailplus') {
            const res = await apiHttp('https://tempmail.plus/api/mails?email=' + encodeURIComponent(box.email) + '&epin=', 'GET');
            const rawList = Array.isArray(res.data?.mail_list) ? res.data.mail_list : [];
            const list = sortNewestMessages(rawList).slice(0, 6);
            const enriched = [];
            for (const msg of list) {
                if (msg?.mail_id) {
                    const cacheKey = 'tp:' + msg.mail_id;
                    if (msgDetailCache.has(cacheKey)) {
                        enriched.push(msgDetailCache.get(cacheKey));
                        continue;
                    }
                    try {
                        const detail = await apiHttp(
                            'https://tempmail.plus/api/mails/' + encodeURIComponent(msg.mail_id) + '?email=' + encodeURIComponent(box.email) + '&epin=',
                            'GET'
                        );
                        if (detail?.data && typeof detail.data === 'object') {
                            const merged = { ...msg, ...detail.data };
                            if (merged.text || merged.html || merged.subject) msgDetailCache.set(cacheKey, merged);
                            enriched.push(merged);
                            continue;
                        }
                    } catch (e) {}
                }
                enriched.push(msg);
            }
            return pickFromMessages(enriched);
        }

        if (box.provider === 'mailtm') {
            const refreshMailTmToken = async () => {
                if (!box.mailPass) return '';
                const tokRes = await apiHttp('https://api.mail.tm/token', 'POST', {}, { address: box.email, password: box.mailPass });
                const fresh = String(tokRes.data?.token || '');
                if (fresh) {
                    box.authKey = fresh;
                    saveMailboxState(box);
                }
                return fresh;
            };
            let tok = box.authKey || '';
            if (!tok) tok = await refreshMailTmToken();
            if (!tok) return '';

            let res;
            try {
                res = await apiHttp('https://api.mail.tm/messages', 'GET', { Authorization: 'Bearer ' + tok });
            } catch (err) {
                if (String(err?.message || '').includes('401') && box.mailPass) {
                    tok = await refreshMailTmToken();
                    if (!tok) throw err;
                    res = await apiHttp('https://api.mail.tm/messages', 'GET', { Authorization: 'Bearer ' + tok });
                } else {
                    throw err;
                }
            }
            const rawList = Array.isArray(res.data)
                ? res.data
                : (Array.isArray(res.data?.['hydra:member']) ? res.data['hydra:member'] : []);
            const list = sortNewestMessages(rawList).slice(0, 6);
            const enriched = [];
            for (const msg of list) {
                if (msg?.id) {
                    const cacheKey = 'tm:' + msg.id;
                    if (msgDetailCache.has(cacheKey)) {
                        enriched.push(msgDetailCache.get(cacheKey));
                        continue;
                    }
                    try {
                        const detail = await apiHttp('https://api.mail.tm/messages/' + encodeURIComponent(msg.id), 'GET', { Authorization: 'Bearer ' + tok });
                        if (detail?.data && typeof detail.data === 'object') {
                            const merged = { ...msg, ...detail.data };
                            const hasBody = Boolean(merged.text || merged.html || merged.intro || merged.subject);
                            if (hasBody) msgDetailCache.set(cacheKey, merged);
                            enriched.push(merged);
                            continue;
                        }
                    } catch (e) {}
                }
                enriched.push(msg);
            }
            return pickFromMessages(enriched);
        }

        if (box.provider === 'tempfish') {
            if (!box.authKey) return '';
            const res = await apiHttp(
                'https://api.tempmail.fish/emails/emails?emailAddress=' + encodeURIComponent(box.email),
                'GET',
                { Authorization: box.authKey }
            );
            const rawFish = Array.isArray(res.data)
                ? res.data
                : (Array.isArray(res.data?.emails)
                    ? res.data.emails
                    : (Array.isArray(res.data?.data?.emails) ? res.data.data.emails : []));
            const list = sortNewestMessages(rawFish);
            return pickFromMessages(list);
        }

        const headers = {};
        const tok = (getStore(STORAGE_KEYS.MAIL_CX_TOKEN, '') || '').trim();
        if (tok) headers['x-api-token'] = tok;
        const res = await apiHttp(
            'https://api.mail.cx/v1/inbox/' + encodeURIComponent(box.email) + '?limit=20',
            'GET',
            headers
        );
        if (res.status === 204) return pickFromMessages([]);
        const root = res.data || {};
        const rawEmails = Array.isArray(root.emails) ? root.emails : (Array.isArray(root) ? root : []);
        const emails = sortNewestMessages(rawEmails).slice(0, 6);
        const enriched = [];
        for (const msg of emails) {
            if (msg?.id) {
                const cacheKey = 'cx:' + msg.id;
                if (msgDetailCache.has(cacheKey)) {
                    enriched.push(msgDetailCache.get(cacheKey));
                    continue;
                }
                try {
                    const detail = await apiHttp('https://api.mail.cx/v1/email/' + encodeURIComponent(msg.id), 'GET', headers);
                    if (detail?.data && typeof detail.data === 'object') {
                        const merged = { ...msg, ...detail.data };
                        msgDetailCache.set(cacheKey, merged);
                        enriched.push(merged);
                        continue;
                    }
                } catch (e) {}
            }
            enriched.push(msg);
        }
        return pickFromMessages(enriched);
    }

    // ==================== 3 TOP BUTTON TASK ENGINES (STRICT 1-CLICK + REAL OTP + HUMAN FAST TYPE) ====================
    function startTask(mode, isChain = false, allowDirectJump = true) {
        setStore(STORAGE_KEYS.TASK_MODE, mode);
        setStore(STORAGE_KEYS.TASK_CHAIN, isChain ? 'true' : 'false');
        if (mode === 'del_num') removeStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED);
        acLastStepSig = '';
        acLastActionTs = 0;
        otpLastPollTs = 0;
        mailLastErrTs = 0;
        otpBlockedOnScreen = false;

        const host = window.location.hostname.toLowerCase();
        const onAc = host.includes('accountscenter');

        if (mode === 'email') {
            setTopBanner('📧 Add Email ON' + (onAc ? ' — Working in-page' : ' — Opening Accounts Center'));
            if (allowDirectJump && !onAc) {
                if (isChain) singleChainJump(STORAGE_KEYS.CHAIN_JUMPED_AC, 'https://accountscenter.instagram.com/personal_info/contact_points/');
                else window.location.assign('https://accountscenter.instagram.com/personal_info/contact_points/');
            }
        } else if (mode === 'del_num') {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            if (box && box.otpCode) {
                const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
                if (!used.includes(box.otpCode)) used.push(box.otpCode);
                box.usedOtps = used;
                recordOtpInBox(box, box.otpCode, { used: true, source: '1st OTP' });
                if (box.runningOtp === box.otpCode) box.runningOtp = '';
                saveMailboxState(box);
            }
            setTopBanner('📱 Del Meta Num ON' + (onAc ? ' — Working in-page' : ' — Opening Accounts Center'));
            if (allowDirectJump && !onAc) {
                if (isChain) singleChainJump(STORAGE_KEYS.CHAIN_JUMPED_AC, 'https://accountscenter.instagram.com/personal_info/contact_points/');
                else window.location.assign('https://accountscenter.instagram.com/personal_info/contact_points/');
            }
        } else if (mode === 'move') {
            setTopBanner('🔄 Move Account ON' + (onAc ? ' — Working in-page' : ' — Opening Accounts'));
            if (allowDirectJump && !onAc) {
                if (isChain) singleChainJump(STORAGE_KEYS.CHAIN_JUMPED_AC, 'https://accountscenter.instagram.com/accounts/');
                else window.location.assign('https://accountscenter.instagram.com/accounts/');
            }
        }
        scheduleRender();
    }

    function toggleTopButton(mode) {
        const curMode = getStore(STORAGE_KEYS.TASK_MODE, '');
        if (curMode === mode) {
            resetTaskSessionFlags();
            setTopBanner('⏹ ' + (mode === 'email' ? 'Add Email' : mode === 'del_num' ? 'Del Num' : 'Move Acc') + ' OFF');
            scheduleRender();
            return;
        }
        startTask(mode, false, true);
    }

    function completeCurrentTaskAndHandoff(doneMode) {
        captureInstagramCookies();
        if (doneMode === 'email') {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            if (box) {
                const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
                if (box.otpCode && !used.includes(box.otpCode)) used.push(box.otpCode);
                if (box.runningOtp && !used.includes(box.runningOtp)) used.push(box.runningOtp);
                box.usedOtps = used;
                if (box.otpCode) recordOtpInBox(box, box.otpCode, { used: true, source: 'Email ✓' });
                box.otpCode = '';
                box.runningOtp = '';
                saveMailboxState(box);
            }
        }
        if (doneMode === 'del_num') {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            if (box && box.delOtpCode) {
                recordOtpInBox(box, box.delOtpCode, { used: true, source: 'Del ✓' });
                box.delOtpCode = '';
                box.runningOtp = '';
                saveMailboxState(box);
            }
            removeStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED);
        }

        const isChain = getStore(STORAGE_KEYS.TASK_CHAIN, 'false') === 'true';
        if (doneMode === 'email') setStore(STORAGE_KEYS.CHAIN_DONE_EMAIL, 'true');
        if (doneMode === 'del_num') setStore(STORAGE_KEYS.CHAIN_DONE_DEL, 'true');
        if (doneMode === 'move') setStore(STORAGE_KEYS.CHAIN_DONE_MOVE, 'true');

        removeStore(STORAGE_KEYS.TASK_MODE);
        acLastStepSig = '';
        acLastActionTs = 0;
        otpBlockedOnScreen = false;

        if (isChain) {
            const wantDel = getStore(STORAGE_KEYS.CHK_DEL_NUM, 'false') === 'true';
            const wantMove = getStore(STORAGE_KEYS.CHK_MOVE, 'false') === 'true';
            const doneDel = getStore(STORAGE_KEYS.CHAIN_DONE_DEL, 'false') === 'true';
            const doneMove = getStore(STORAGE_KEYS.CHAIN_DONE_MOVE, 'false') === 'true';

            if (doneMode === 'email' && wantDel && !doneDel) {
                startTask('del_num', true, false);
                return;
            }
            if ((doneMode === 'email' || doneMode === 'del_num') && wantMove && !doneMove) {
                setStore(STORAGE_KEYS.TASK_MODE, 'move');
                setStore(STORAGE_KEYS.TASK_CHAIN, 'true');
                const accLink = findClickableContains([/^accounts$/i, /manage accounts/i]);
                if (accLink) {
                    smartTouchClick(accLink);
                } else if (!window.location.pathname.toLowerCase().includes('/accounts')) {
                    singleChainJump(STORAGE_KEYS.CHAIN_JUMPED_MOVE, 'https://accountscenter.instagram.com/accounts/');
                }
                setTopBanner('🔄 Auto-Chain → Move Account');
                scheduleRender();
                return;
            }

            const current = getActiveItem();
            if (current) {
                const uname = getStore(STORAGE_KEYS.LAST_SUCCESS_USER, '') || current.tgUser || current.email;
                recordCompletedAccount(uname, current.password || DEFAULT_PASSWORD, current.email);
                clearTelegramData(true);
                advanceQueueWithOutcome({
                    outcome: 'success',
                    reason: 'All numbers finished! 🎉',
                    keepHolding: true,
                    pauseAfter: true
                });
            } else {
                resetTaskSessionFlags();
                setStore(STORAGE_KEYS.IS_RUNNING, 'false');
                setStore(STORAGE_KEYS.HOLD_NEXT, 'true');
            }
            setTopBanner('🎉 All Ticked Tasks Done! Clear Data → Start Next');
            scheduleRender();
            return;
        }

        setTopBanner('✓ ' + (doneMode === 'email' ? 'Add Email' : doneMode === 'del_num' ? 'Del Meta Num' : 'Move Account') + ' Done (OFF)');
        scheduleRender();
    }

    function canRunStep(sig) {
        const now = Date.now();
        if (acLastStepSig === sig && now - acLastActionTs < CONFIG.AC_SAME_SCREEN_GUARD_MS) return false;
        if (now - acLastActionTs < CONFIG.AC_ACTION_COOLDOWN_MS) return false;
        return true;
    }

    function markStepDone(sig) {
        acLastStepSig = sig;
        acLastActionTs = Date.now();
    }

    function hasOtpErrorText(lower) {
        return (
            lower.includes("this code doesn't work") ||
            lower.includes("code doesn't work") ||
            lower.includes('incorrect code') ||
            lower.includes('entered too many times') ||
            lower.includes('please try again later') ||
            lower.includes('try a new one')
        );
    }

    function findDefaultContactRowInYourAccount() {
        const els = Array.from(document.querySelectorAll('a, button, [role="button"], [role="link"], div[tabindex="0"]'))
            .filter((el) => !el.closest('#ostad-ig-root') && isVisible(el));
        return els.find((el) => {
            const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!t) return false;
            if (/instagram|meta ai|add more|manage account|learn more|about your meta/i.test(t)) return false;
            return t.includes('@') || /\+?\d[\d\s()-]{6,}/.test(t);
        }) || null;
    }

    function findMetaHubProfileCard() {
        const els = Array.from(document.querySelectorAll('a, button, [role="button"], [role="link"], div[tabindex="0"]'))
            .filter((el) => !el.closest('#ostad-ig-root') && isVisible(el));
        return els.find((el) => {
            const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!t) return false;
            if (/learn more|about your meta|login and security|cross-profile|your information|ad preferences|meta pay|subscriptions|manage account/i.test(t)) return false;
            return /\d+\s+profile/i.test(t) || t.includes('@') || /\+?\d[\d\s()-]{6,}/.test(t);
        }) || null;
    }

    // 1) ADD EMAIL TASK (Single-Click + Clean Real OTP + Fast Human Typing)
    async function runAddEmailTask(bodyTxt) {
        const host = window.location.hostname.toLowerCase();
        const lower = (bodyTxt || '').toLowerCase();

        if (!host.includes('accountscenter')) {
            if (!hasActiveSpinner() && canRunStep('email-open-ac')) {
                const acLink = findClickableContains([/see more in accounts center/i, /^accounts center$/i]);
                if (acLink) {
                    markStepDone('email-open-ac');
                    setTopBanner('Opening Accounts Center...');
                    executeClick(acLink, 450);
                }
            }
            return;
        }

        // E1: Completion Screen
        if (
            lower.includes("you've added your email") ||
            lower.includes('you’ve added your email') ||
            lower.includes('email address added') ||
            (lower.includes('added') && lower.includes('email') && findButtonByText(['Close', 'Done', 'OK']))
        ) {
            const closeBtn = findButtonByText(['Close', 'Done', 'OK']);
            if (closeBtn && canRunStep('email-done')) {
                markStepDone('email-done');
                smartTouchClick(closeBtn);
            }
            completeCurrentTaskAndHandoff('email');
            return;
        }

        const visibleInputs = Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"])')).filter((el) => !el.closest('#ostad-ig-root') && isVisible(el));
        const codeInput = visibleInputs.find((inp) => {
            const info = (inp.placeholder || inp.getAttribute('aria-label') || inp.name || '').toLowerCase();
            return inp.type !== 'email' && inp.type !== 'password' && (
                info.includes('code') || info.includes('otp') || info.includes('confirm') ||
                inp.inputMode === 'numeric' || inp.maxLength === 6 ||
                lower.includes('confirmation code') || lower.includes('enter the code') ||
                lower.includes('we sent a code') || lower.includes('check your email')
            );
        });

        // E2: Confirmation Code Page ("Enter your confirmation code" / "Check your email")
        if (codeInput && (
            lower.includes('confirmation code') || lower.includes('enter code') ||
            lower.includes('enter the code') || lower.includes('we sent a code') ||
            lower.includes('we sent to') || lower.includes('check your email') ||
            lower.includes('confirm your email') || lower.includes('verify your email') ||
            lower.includes('security code') || lower.includes('sent a code') || lower.includes('6-digit')
        )) {
            let box = resolveMailboxForOtp(bodyTxt);

            // Detect Meta OTP error / rate-limit FIRST and immediately halt re-submitting failed code!
            if (hasOtpErrorText(lower)) {
                const badCode = normalizeDigits(codeInput.value) || (box && box.otpCode) || '';
                if (box && badCode) {
                    const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
                    const rej = Array.isArray(box.rejectedOtps) ? box.rejectedOtps : [];
                    if (!used.includes(badCode)) used.push(badCode);
                    if (!rej.includes(badCode)) rej.push(badCode);
                    box.usedOtps = used;
                    box.rejectedOtps = rej;
                    if (box.otpCode === badCode) box.otpCode = '';
                    if (box.runningOtp === badCode) box.runningOtp = '';
                    recordOtpInBox(box, badCode, { used: true, rejected: true, source: 'Rejected' });
                    saveMailboxState(box);
                    scheduleRender();
                }
                if (lower.includes('too many times') || lower.includes('try again later')) {
                    otpBlockedOnScreen = true;
                    setTopBanner('⛔ Too many tries! নতুন মেইল জেনারেট বা কিছুক্ষণ পর চেষ্টা করুন');
                    return;
                }
            }

            if (otpBlockedOnScreen) return;

            if (isManualOtpMode()) {
                if (canRunStep('manual-otp-hint')) {
                    markStepDone('manual-otp-hint');
                    setTopBanner('🔑 Manual OTP: কোড বসিয়ে Continue দিন (অথবা 📥 OTP চাপুন)');
                }
                return;
            }

            if (!box || !box.email) {
                if (canRunStep('email-no-box')) {
                    markStepDone('email-no-box');
                    setTopBanner('⚠ আগে 📧 Mail দিয়ে ইমেইল তৈরি করুন বা ম্যানুয়ালি OTP দিন');
                }
                return;
            }

            const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
            const rej = Array.isArray(box.rejectedOtps) ? box.rejectedOtps : [];
            if (!box.otpCode || rej.includes(box.otpCode)) {
                const now = Date.now();
                if (!otpPollBusy && now - otpLastPollTs >= CONFIG.OTP_POLL_INTERVAL_MS) {
                    otpPollBusy = true;
                    otpLastPollTs = now;
                    setTopBanner('📥 Checking ' + box.email + '...');
                    try {
                        const code = await fetchMailboxOtp(box, used);
                        if (code && !rej.includes(code)) {
                            box.otpCode = code;
                            box.runningOtp = code;
                            recordOtpInBox(box, code, { used: false, source: '1st OTP' });
                            saveMailboxState(box);
                            scheduleRender();
                            setTopBanner('📩 OTP Received (' + code + ') — Filling...');
                        } else if (box.lastInboxDebug) {
                            setTopBanner('⏳ ' + box.lastInboxDebug);
                        }
                    } catch (err) {
                        box.lastInboxDebug = 'Err: ' + (err?.message || 'retry');
                        saveMailboxState(box);
                        setTopBanner('⚠ OTP API: ' + (err?.message || 'retry'));
                    } finally {
                        otpPollBusy = false;
                    }
                }
                if (!box.otpCode || rej.includes(box.otpCode)) return;
            }

            const submitKey = 'email|' + box.otpCode;
            if (submittedOtps.has(submitKey)) return;

            if (normalizeDigits(codeInput.value) !== box.otpCode) {
                isProcessing = true;
                setTopBanner('📩 OTP (' + box.otpCode + ') — Instant Fill...');
                await instantFill(codeInput, box.otpCode);
                isProcessing = false;
            }

            const nextBtn = findButtonByText(['Continue', 'Next', 'Confirm', 'Submit']);
            if (nextBtn && canRunStep('email-otp-next-' + box.otpCode)) {
                markStepDone('email-otp-next-' + box.otpCode);
                submittedOtps.add(submitKey);
                if (!used.includes(box.otpCode)) used.push(box.otpCode);
                box.usedOtps = used;
                recordOtpInBox(box, box.otpCode, { used: true, source: '1st OTP' });
                saveMailboxState(box);
                scheduleRender();
                setTopBanner('✓ OTP (' + box.otpCode + ') → Continue (1x)');
                executeClick(nextBtn, 260);
            }
            return;
        }

        // E3: Add Email Input Page -> Generate 1 real email, instant-fill cleanly, click Next 1 time only!
        if (lower.includes('add an email') || lower.includes('add email') || lower.includes('enter email') || lower.includes('what is your email')) {
            const emailInput = visibleInputs.find((inp) => inp.type !== 'password');
            if (emailInput) {
                let box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
                if (!box || !box.email || (Array.isArray(box.usedOtps) && box.usedOtps.length > 0)) {
                    if (mailCreateBusy || (mailLastErrTs && Date.now() - mailLastErrTs < 2000)) return;
                    mailCreateBusy = true;
                    setTopBanner('🎲 Generating ' + getProvider() + ' email...');
                    try {
                        box = await createAutoMailbox();
                        mailLastErrTs = 0;
                        setTopBanner('📧 Email Ready: ' + box.email);
                    } catch (err) {
                        mailLastErrTs = Date.now();
                        setTopBanner('⚠ Email API: ' + (err?.message || 'failed'));
                        mailCreateBusy = false;
                        return;
                    }
                    mailCreateBusy = false;
                }

                if (emailInput.value.trim() !== box.email) {
                    isProcessing = true;
                    await instantFill(emailInput, box.email);
                    isProcessing = false;
                }

                const accountChecks = Array.from(document.querySelectorAll('input[type="checkbox"], [role="checkbox"]')).filter((el) => !el.closest('#ostad-ig-root') && isVisible(el));
                const anyChecked = accountChecks.some((el) => el.checked || el.getAttribute('aria-checked') === 'true');
                if (accountChecks.length > 0 && !anyChecked && canRunStep('email-pick-acc')) {
                    markStepDone('email-pick-acc');
                    smartTouchClick(accountChecks[0]);
                    await sleep(90);
                }

                const emailSubmitKey = box.email + '|' + window.location.pathname;
                if (submittedEmails.has(emailSubmitKey)) return;

                const nextBtn = findButtonByText(['Next', 'Continue', 'Save', 'Submit']);
                if (nextBtn && canRunStep('email-submit-' + box.email)) {
                    markStepDone('email-submit-' + box.email);
                    submittedEmails.add(emailSubmitKey);
                    setTopBanner('📧 Submitting ' + box.email + ' (1x)...');
                    executeClick(nextBtn, 280);
                }
                return;
            }
        }

        // E4: In-Page Accounts Center Navigation (Wait for spinner, single clean click)
        if (hasActiveSpinner() || !canRunStep('email-nav')) return;
        const addEmailBtn = findClickableContains([/^add email address$/i, /^add an email address$/i, /^add email$/i, /add email/i]);
        if (addEmailBtn) {
            markStepDone('email-nav');
            setTopBanner('Clicking Add Email...');
            executeClick(addEmailBtn, 420);
            return;
        }
        const addNewContactBtn = findClickableContains([/^add new contact info$/i, /^add new contact$/i, /add new contact/i]);
        if (addNewContactBtn) {
            markStepDone('email-nav');
            setTopBanner('Opening Add New Contact...');
            executeClick(addNewContactBtn, 420);
            return;
        }
        if (lower.includes('default contact info') || lower.includes('add or edit contact info')) {
            const editContact = findClickableContains([/add or edit contact info/i]);
            if (editContact) {
                markStepDone('email-nav');
                setTopBanner('Opening Contact Info...');
                executeClick(editContact, 420);
                return;
            }
        }
        if (lower.includes('your account') && (lower.includes('this is your default contact info') || lower.includes('helps you recognize your account'))) {
            const defRow = findDefaultContactRowInYourAccount();
            if (defRow) {
                markStepDone('email-nav');
                setTopBanner('Opening Default Contact Info...');
                executeClick(defRow, 420);
                return;
            }
        }
        if (lower.includes('meta account') && (lower.includes('control how your account works') || lower.includes('profile'))) {
            const card = findMetaHubProfileCard();
            if (card) {
                markStepDone('email-nav');
                setTopBanner('Opening Meta Account...');
                executeClick(card, 420);
                return;
            }
        }
        const contactNavBtn = findClickableContains([/^contact info$/i, /^contact information$/i, /contact info/i]);
        if (contactNavBtn) {
            markStepDone('email-nav');
            setTopBanner('Opening Contact Info...');
            executeClick(contactNavBtn, 420);
            return;
        }
        const personalBtn = findClickableContains([/^personal details$/i, /personal details/i]);
        if (personalBtn) {
            markStepDone('email-nav');
            setTopBanner('Opening Personal Details...');
            executeClick(personalBtn, 420);
        }
    }

    // 2) DELETE META NUMBER TASK (2026 9-Step Flow + Single-Click + Fast Human Type + 2nd Real Auto-OTP)
    async function runDelNumTask(bodyTxt) {
        const host = window.location.hostname.toLowerCase();
        const lower = (bodyTxt || '').toLowerCase();

        if (!host.includes('accountscenter')) {
            if (!hasActiveSpinner() && canRunStep('del-open-ac')) {
                const acLink = findClickableContains([/see more in accounts center/i, /^accounts center$/i]);
                if (acLink) {
                    markStepDone('del-open-ac');
                    setTopBanner('Opening Accounts Center...');
                    executeClick(acLink, 450);
                }
            }
            return;
        }

        // D1: Completion Check
        if (
            lower.includes('deleted your phone') ||
            lower.includes('phone number deleted') ||
            lower.includes('number deleted') ||
            lower.includes("you've deleted") ||
            lower.includes('you’ve deleted') ||
            lower.includes('removed your phone')
        ) {
            const doneBtn = findButtonByText(['Close', 'Done', 'OK']);
            if (doneBtn && canRunStep('del-done')) {
                markStepDone('del-done');
                smartTouchClick(doneBtn);
            }
            completeCurrentTaskAndHandoff('del_num');
            return;
        }

        const visibleInputs = Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"])')).filter((el) => !el.closest('#ostad-ig-root') && isVisible(el));

        // D2: Step 8/9 -> "Check your email" (2nd Real Auto-OTP Screen!)
        const codeInput = visibleInputs.find((inp) => {
            const info = (inp.placeholder || inp.getAttribute('aria-label') || inp.name || '').toLowerCase();
            return inp.type !== 'email' && inp.type !== 'password' && (
                info.includes('code') || info.includes('otp') || info.includes('confirm') ||
                inp.inputMode === 'numeric' || inp.maxLength === 6 ||
                lower.includes('check your email') || lower.includes('enter the code') ||
                lower.includes('confirmation code') || lower.includes('we sent')
            );
        });
        if (codeInput && (
            lower.includes('check your email') || lower.includes('enter the code') ||
            lower.includes('we sent') || lower.includes('confirmation code') || lower.includes('enter code') ||
            lower.includes('confirm your email') || lower.includes('verify your email') || lower.includes('security code')
        )) {
            let box = resolveMailboxForOtp(bodyTxt);

            if (hasOtpErrorText(lower)) {
                const badCode = normalizeDigits(codeInput.value) || (box && box.delOtpCode) || '';
                if (box && badCode) {
                    const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
                    const rej = Array.isArray(box.rejectedOtps) ? box.rejectedOtps : [];
                    if (!used.includes(badCode)) used.push(badCode);
                    if (!rej.includes(badCode)) rej.push(badCode);
                    box.usedOtps = used;
                    box.rejectedOtps = rej;
                    if (box.delOtpCode === badCode) box.delOtpCode = '';
                    if (box.runningOtp === badCode) box.runningOtp = '';
                    recordOtpInBox(box, badCode, { used: true, rejected: true, source: 'Rejected' });
                    saveMailboxState(box);
                    scheduleRender();
                }
                if (lower.includes('too many times') || lower.includes('try again later')) {
                    otpBlockedOnScreen = true;
                    setTopBanner('⛔ Too many tries! অপেক্ষা করুন বা ম্যানুয়াল দিন');
                    return;
                }
            }

            if (otpBlockedOnScreen) return;

            if (isManualOtpMode()) {
                if (canRunStep('del-manual-otp')) {
                    markStepDone('del-manual-otp');
                    setTopBanner('🔑 Manual OTP: ২য় কোড বসিয়ে Continue দিন (বা 📥 OTP চাপুন)');
                }
                return;
            }

            if (!box || !box.email) {
                if (canRunStep('del-no-box')) {
                    markStepDone('del-no-box');
                    setTopBanner('⚠ রানিং ইমেইল নেই — 📥 OTP বা ম্যানুয়ালি কোড দিন');
                }
                return;
            }

            const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
            const rej = Array.isArray(box.rejectedOtps) ? box.rejectedOtps : [];
            const delIgnore = (box.otpCode && !used.includes(box.otpCode)) ? [...used, box.otpCode] : used;
            if (!box.delOtpCode || delIgnore.includes(box.delOtpCode) || rej.includes(box.delOtpCode)) {
                const now = Date.now();
                if (!otpPollBusy && now - otpLastPollTs >= CONFIG.OTP_POLL_INTERVAL_MS) {
                    otpPollBusy = true;
                    otpLastPollTs = now;
                    setTopBanner('📥 Checking 2nd OTP for ' + box.email + '...');
                    try {
                        const code = await fetchMailboxOtp(box, delIgnore);
                        if (code && !rej.includes(code) && !delIgnore.includes(code)) {
                            box.delOtpCode = code;
                            box.runningOtp = code;
                            recordOtpInBox(box, code, { used: false, source: '2nd OTP' });
                            saveMailboxState(box);
                            scheduleRender();
                            setTopBanner('📩 2nd OTP Received (' + code + ') — Filling...');
                        } else if (box.lastInboxDebug) {
                            setTopBanner('⏳ 2nd OTP: ' + box.lastInboxDebug);
                        }
                    } catch (err) {
                        box.lastInboxDebug = 'Err: ' + (err?.message || 'retry');
                        saveMailboxState(box);
                        setTopBanner('⚠ 2nd OTP API: ' + (err?.message || 'retry'));
                    } finally {
                        otpPollBusy = false;
                    }
                }
                if (!box.delOtpCode || used.includes(box.delOtpCode) || rej.includes(box.delOtpCode)) return;
            }

            const submitKey = 'del|' + box.delOtpCode;
            if (submittedOtps.has(submitKey)) return;

            if (normalizeDigits(codeInput.value) !== box.delOtpCode) {
                isProcessing = true;
                setTopBanner('📩 2nd OTP (' + box.delOtpCode + ') — Instant Fill...');
                await instantFill(codeInput, box.delOtpCode);
                isProcessing = false;
            }

            const contBtn = findButtonByText(['Continue', 'Next', 'Confirm', 'Submit']);
            if (contBtn && canRunStep('del-otp-sub-' + box.delOtpCode)) {
                markStepDone('del-otp-sub-' + box.delOtpCode);
                submittedOtps.add(submitKey);
                if (!used.includes(box.delOtpCode)) used.push(box.delOtpCode);
                box.usedOtps = used;
                recordOtpInBox(box, box.delOtpCode, { used: true, source: '2nd OTP' });
                saveMailboxState(box);
                scheduleRender();
                setStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED, 'true');
                setTopBanner('✓ 2nd OTP (' + box.delOtpCode + ') → Continue (1x)');
                executeClick(contBtn, 260);
            }
            return;
        }

        // D3: Step 7 -> "For your security, please re-enter your password" (Instant Fill + Single Continue!)
        const passInput = Array.from(document.querySelectorAll('input[type="password"]')).find((el) => !el.closest('#ostad-ig-root') && isVisible(el));
        if (passInput) {
            const pwd = getActivePassword();
            if (passInput.value !== pwd) {
                isProcessing = true;
                setTopBanner('🔐 Instant Password (' + pwd + ')...');
                await instantFill(passInput, pwd);
                isProcessing = false;
            }
            const subBtn = findButtonByText(['Continue', 'Submit', 'Next', 'Confirm', 'Delete']);
            if (subBtn && canRunStep('del-pass-sub')) {
                markStepDone('del-pass-sub');
                setStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED, 'true');
                setTopBanner('🔐 Password OK → Continue (1x)');
                executeClick(subBtn, 260);
            }
            return;
        }

        if (hasActiveSpinner()) return;

        // D4: Step 6 -> "Delete mobile number?" Confirmation Screen / Dialog
        const isDeleteConfirmText =
            lower.includes('delete mobile number?') ||
            lower.includes('delete number?') ||
            lower.includes('no longer be able to use this mobile number') ||
            lower.includes('may not be able to delete it');

        if (isDeleteConfirmText) {
            const confirmDelBtn = findButtonByText(['Delete', 'Delete mobile number', 'Delete number', 'Delete phone number', 'Confirm', 'Remove']);
            if (confirmDelBtn && canRunStep('del-modal-confirm')) {
                markStepDone('del-modal-confirm');
                setStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED, 'true');
                setTopBanner('🗑 Clicking Delete (1x)...');
                executeClick(confirmDelBtn, 260);
                return;
            }
        }

        const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"]')).filter((d) => !d.closest('#ostad-ig-root') && isVisible(d));
        for (const dlg of dialogs) {
            const dBtn = findButtonByText(['Delete', 'Delete number', 'Delete mobile number', 'Delete phone number', 'Confirm', 'Remove'], dlg);
            if (dBtn && canRunStep('del-modal-confirm')) {
                markStepDone('del-modal-confirm');
                setStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED, 'true');
                setTopBanner('🗑 Confirming Delete (1x)...');
                executeClick(dBtn, 260);
                return;
            }
        }

        // D5: Step 5 -> Phone Detail Screen ("Manage visibility" / "Delete mobile number")
        const delBtn = findClickableContains([/^delete mobile number$/i, /^delete number$/i, /^delete phone number$/i, /^delete from instagram$/i, /delete mobile number/i, /delete number/i]);
        if (delBtn && !isDeleteConfirmText) {
            if (canRunStep('del-btn')) {
                markStepDone('del-btn');
                setTopBanner('📱 Clicking Delete mobile number...');
                executeClick(delBtn, 240);
            }
            return;
        }

        // D6: Step 3 -> "Default contact info" -> Click "Add or edit contact info" (NEVER click radio rows!)
        if (lower.includes('default contact info') && (lower.includes('add or edit contact info') || lower.includes("won't change how you get notifications") || lower.includes('preview'))) {
            const editBtn = findClickableContains([/add or edit contact info/i, /edit contact info/i]);
            if (editBtn && canRunStep('del-edit-contact')) {
                markStepDone('del-edit-contact');
                setTopBanner('📱 Opening Add/Edit Contact Info...');
                executeClick(editBtn, 240);
            }
            return;
        }

        // D7: Step 4 -> "Contact info" List -> Click Phone Number Row (never email, never Default radio)
        if (lower.includes('contact info') && !lower.includes('default contact info') && (lower.includes('add new contact') || lower.includes('see notification preferences') || lower.includes('use this info to log in') || lower.includes('manage your mobile'))) {
            const active = getActiveItem();
            const targetDigits = active ? normalizeDigits(active.email).slice(-6) : '';
            const candidates = getClickableElements(document).filter((el) => {
                if (el.closest('#ostad-ig-root') || !isVisible(el)) return false;
                if (el.querySelector('input[type="radio"]') || el.closest('[role="radiogroup"]')) return false;
                const txt = (el.innerText || el.textContent || '').trim();
                if (!txt || txt.includes('@')) return false;
                if (/add new contact|see notification|who can see|contact info|personal details|add or edit/i.test(txt)) return false;
                return /\+?\d[\d\s()-]{6,}/.test(txt);
            });

            if (!candidates.length && getStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED, 'false') === 'true') {
                completeCurrentTaskAndHandoff('del_num');
                return;
            }

            let chosen = null;
            if (targetDigits.length >= 6) {
                chosen = candidates.find((el) => normalizeDigits(el.innerText || '').includes(targetDigits));
            }
            if (!chosen) chosen = candidates[0] || null;

            if (chosen && canRunStep('del-pick-row')) {
                markStepDone('del-pick-row');
                setTopBanner('📱 Opening Phone Number...');
                executeClick(chosen, 240);
            }
            return;
        }

        // D8: Step 2 -> "Your account" -> Click default contact info row
        if (lower.includes('your account') && (lower.includes('this is your default contact info') || lower.includes('helps you recognize your account'))) {
            const defRow = findDefaultContactRowInYourAccount();
            if (defRow && canRunStep('del-your-acc')) {
                markStepDone('del-your-acc');
                setTopBanner('📱 Opening Default Contact...');
                executeClick(defRow, 420);
            }
            return;
        }

        // D9: Step 1 -> "Meta Account" Hub (2 profiles card) OR Classic Accounts Center Hub
        if (!canRunStep('del-hub')) return;
        if (lower.includes('meta account') && (lower.includes('control how your account works') || lower.includes('profile'))) {
            const hubCard = findMetaHubProfileCard();
            if (hubCard) {
                markStepDone('del-hub');
                setTopBanner('📱 Opening Meta Account...');
                executeClick(hubCard, 420);
                return;
            }
        }
        const contactNav = findClickableContains([/^contact info$/i, /^contact information$/i, /contact info/i]);
        if (contactNav) {
            markStepDone('del-hub');
            setTopBanner('Opening Contact Info...');
            executeClick(contactNav, 420);
            return;
        }
        const personalBtn = findClickableContains([/^personal details$/i, /personal details/i]);
        if (personalBtn) {
            markStepDone('del-hub');
            setTopBanner('Opening Personal Details...');
            executeClick(personalBtn, 420);
        }
    }

    // 3) MOVE ACCOUNT TASK (Zero-Reload Bookmark-Safe: Accounts -> Remove IG row -> Continue -> Shipon25 Create Password -> Yes, remove -> All Set -> OFF)
    async function runMoveAccTask(bodyTxt) {
        const host = window.location.hostname.toLowerCase();
        const lower = (bodyTxt || '').toLowerCase();

        if (!host.includes('accountscenter')) {
            if (!hasActiveSpinner() && canRunStep('move-open-ac')) {
                const acLink = findClickableContains([/see more in accounts center/i, /^accounts center$/i]);
                if (acLink) {
                    markStepDone('move-open-ac');
                    setTopBanner('Opening Accounts Center...');
                    executeClick(acLink, 500);
                }
            }
            return;
        }

        // M1: Completion Check
        if (
            lower.includes("you're all set") ||
            lower.includes('you’re all set') ||
            lower.includes('has been removed') ||
            lower.includes('removed from your accounts center') ||
            (lower.includes('manage account') && !lower.includes('remove account'))
        ) {
            const doneBtn = findButtonByText(['Done', 'OK', 'Close']);
            if (doneBtn && canRunStep('move-done')) {
                markStepDone('move-done');
                smartTouchClick(doneBtn);
            }
            completeCurrentTaskAndHandoff('move');
            return;
        }

        // M2: Create Password / Enter Password Screen -> Instant Fill Shipon25 in ALL visible password fields!
        const passInputs = Array.from(document.querySelectorAll('input[type="password"]')).filter((el) => !el.closest('#ostad-ig-root') && isVisible(el));
        if (passInputs.length > 0) {
            const pwd = getActivePassword();
            const needFill = passInputs.some((inp) => inp.value !== pwd);
            if (needFill) {
                isProcessing = true;
                setTopBanner('🔐 Instant Password (' + pwd + ')...');
                for (const inp of passInputs) {
                    if (inp.value !== pwd) await instantFill(inp, pwd);
                }
                isProcessing = false;
                return;
            }
            const nextBtn = findButtonByText(['Next', 'Continue', 'Create password', 'Save', 'Confirm', 'Submit']);
            if (nextBtn && canRunStep('move-pass-next')) {
                markStepDone('move-pass-next');
                setTopBanner('🔐 Password OK → Continuing (1x)...');
                executeClick(nextBtn, 280);
            }
            return;
        }

        if (hasActiveSpinner() || !canRunStep('move-step')) return;

        // M3: Final Move Confirmation -> Yes, remove [username] / Remove account
        const yesRemoveBtn = findClickableContains([/^yes,\s*remove/i, /yes,\s*remove/i]);
        if (yesRemoveBtn) {
            markStepDone('move-step');
            setTopBanner('🔄 Clicking Yes, Remove...');
            executeClick(yesRemoveBtn, 550);
            return;
        }

        const removeAccountBtn = findButtonByText(['Remove account', 'Remove']);
        const isWizardConfirm = lower.includes('remove') && (lower.includes('from your accounts center') || lower.includes('lose access') || lower.includes('separate'));
        if (removeAccountBtn && isWizardConfirm) {
            markStepDone('move-step');
            setTopBanner('🔄 Confirming Remove Account...');
            executeClick(removeAccountBtn, 550);
            return;
        }

        // M4: Wizard Continue / Next button
        if (lower.includes('accounts center') || lower.includes('move') || lower.includes('create a password') || lower.includes('log in with')) {
            const contBtn = findButtonByText(['Continue', 'Next', 'Confirm']);
            if (contBtn) {
                markStepDone('move-step');
                setTopBanner('🔄 Continuing Move...');
                executeClick(contBtn, 550);
                return;
            }
        }

        // M5: Accounts List (/accounts/) -> Find Remove button on Instagram row
        const expectedUser = (getStore(STORAGE_KEYS.LAST_SUCCESS_USER, '') || getStore(STORAGE_KEYS.TG_USER, '') || '').toLowerCase();
        const removeBtns = Array.from(document.querySelectorAll('button, [role="button"], a')).filter((el) => {
            if (el.closest('#ostad-ig-root') || !isVisible(el)) return false;
            return /^remove$/i.test((el.innerText || el.textContent || '').trim());
        });

        let targetRemove = null;
        if (expectedUser) {
            targetRemove = removeBtns.find((btn) => {
                const row = btn.closest('[role="listitem"], div')?.parentElement?.innerText || '';
                return row.toLowerCase().includes(expectedUser);
            });
        }
        if (!targetRemove) {
            targetRemove = removeBtns.find((btn) => {
                const row = btn.closest('[role="listitem"], div')?.parentElement?.innerText || '';
                return row.toLowerCase().includes('instagram');
            }) || removeBtns[0] || null;
        }

        if (targetRemove) {
            markStepDone('move-step');
            setTopBanner('🔄 Clicking Remove on IG Account...');
            executeClick(targetRemove, 550);
            return;
        }

        const accNav = findClickableContains([/^accounts$/i, /^manage accounts$/i]);
        if (accNav) {
            markStepDone('move-step');
            setTopBanner('Opening Accounts...');
            executeClick(accNav, 500);
        }
    }

    // ==================== v18.4 CLEAN UI (3 TOP BUTTONS + FIXED SETTINGS TAP + MOVABLE KB-SAFE HUB) ====================
    function escHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function setTopBanner(msg) {
        if (!document.body) return;
        const cleanMsg = String(msg || '');
        if (cleanMsg === lastBannerMsg) return;
        lastBannerMsg = cleanMsg;
        let bar = document.getElementById('ostad-ig-banner');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'ostad-ig-banner';
            document.body.appendChild(bar);
        }
        let msgEl = bar.querySelector('.osb-msg');
        if (!msgEl) {
            bar.innerHTML = '<span class="osb-dot"></span><span class="osb-title">' + SCRIPT_TITLE + '</span><span class="osb-sep">•</span><span class="osb-msg"></span>';
            msgEl = bar.querySelector('.osb-msg');
        }
        if (msgEl) msgEl.textContent = cleanMsg;
        if (!bar.classList.contains('osb-show')) {
            bar.classList.add('osb-show');
        }
    }

    function getSafeViewportSize() {
        const vw = Math.max(window.innerWidth || 360, 320);
        const curH = Math.max(window.innerHeight || 560, 320);
        const vv = window.visualViewport;
        const vvH = vv && vv.height ? Math.round(vv.height) : curH;
        const kbShrunk = Boolean(vv && baseViewportHeight > 420 && vvH < baseViewportHeight * 0.75);
        if (!kbShrunk && curH >= 360) {
            baseViewportHeight = curH;
        }
        const vh = kbShrunk ? Math.max(vvH, 320) : curH;
        return { vw, vh, kbShrunk };
    }

    function clampToBaseViewport(targetEl, left, top) {
        const { vw, vh } = getSafeViewportSize();
        const w = targetEl.offsetWidth || 64;
        const h = targetEl.offsetHeight || 42;
        return {
            left: Math.round(Math.min(Math.max(6, left), Math.max(6, vw - w - 6))),
            top: Math.round(Math.min(Math.max(46, top), Math.max(46, vh - h - 10)))
        };
    }

    function applyDockPosition(targetEl, left, top) {
        if (!targetEl) return;
        const pos = clampToBaseViewport(targetEl, left, top);
        targetEl.style.left = pos.left + 'px';
        targetEl.style.top = pos.top + 'px';
        targetEl.style.right = 'auto';
        targetEl.style.bottom = 'auto';
        return pos;
    }

    function keepBottomControlsInViewport() {
        const { vw, vh, kbShrunk } = getSafeViewportSize();
        const setFab = document.getElementById('ostad-set-fab');
        const bottomHub = document.getElementById('ostad-bottom-hub');
        const modeFab = document.getElementById('ostad-mode-fab');

        const ensureAnchor = (el, savedKey, defaultLeft, defaultTopFromBottom) => {
            if (!el) return;
            el.classList.remove('os-kb-tuck');
            el.style.opacity = '1';
            el.style.visibility = 'visible';
            el.style.pointerEvents = 'auto';
            if (kbShrunk) return;
            const saved = getJSON(savedKey, null);
            const h = el.offsetHeight || 42;
            const w = el.offsetWidth || 64;
            const prefLeft = saved && typeof saved.left === 'number' ? saved.left : defaultLeft(w);
            const prefTop = saved && typeof saved.top === 'number' ? saved.top : Math.max(46, vh - h - defaultTopFromBottom);
            applyDockPosition(el, prefLeft, prefTop);
        };

        ensureAnchor(setFab, STORAGE_KEYS.UI_SET_POS, () => 10, 14);
        ensureAnchor(bottomHub, STORAGE_KEYS.UI_START_POS, (w) => Math.max(60, vw - w - 10), 14);
        ensureAnchor(modeFab, STORAGE_KEYS.UI_MODE_POS, (w) => Math.max(60, vw - w - 8), Math.round(vh * 0.42));
    }

    function makeDraggable(targetEl, handleEl, storageKey, onTap) {
        if (!targetEl || !handleEl) return;
        let dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0, suppressClickUntil = 0;

        targetEl.addEventListener('click', (e) => {
            if (Date.now() < suppressClickUntil) {
                e.stopPropagation();
                e.preventDefault();
            }
        }, true);

        handleEl.addEventListener('pointerdown', (e) => {
            const hitInteractive = e.target && e.target.closest('input, textarea, select');
            if (hitInteractive) return;
            const r = targetEl.getBoundingClientRect();
            dragging = true;
            moved = false;
            sx = e.clientX;
            sy = e.clientY;
            ox = r.left;
            oy = r.top;
        });

        window.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (!moved && Math.hypot(dx, dy) > 10) moved = true;
            if (moved) {
                e.preventDefault();
                applyDockPosition(targetEl, ox + dx, oy + dy);
            }
        }, { passive: false });

        const finishPointer = () => {
            if (!dragging) return;
            dragging = false;
            if (moved) {
                suppressClickUntil = Date.now() + 360;
                const r = targetEl.getBoundingClientRect();
                setJSON(storageKey, { left: Math.round(r.left), top: Math.round(r.top) });
            }
        };

        window.addEventListener('pointerup', finishPointer);
        window.addEventListener('pointercancel', () => { dragging = false; });

        if (onTap) {
            handleEl.addEventListener('click', (e) => {
                if (Date.now() < suppressClickUntil) return;
                e.stopPropagation();
                onTap();
            });
        }
    }

    function initUI() {
        if (!document.body || document.getElementById('ostad-ig-root')) return;
        baseViewportHeight = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0, 560);

        const style = document.createElement('style');
        style.textContent = `
            #ostad-ig-root * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
            #ostad-ig-banner {
                position: fixed; top: 48px; left: 50%; transform: translateX(-50%) translateY(-10px);
                z-index: 2147483645; pointer-events: none; display: inline-flex; align-items: center; gap: 6px;
                padding: 4px 12px; background: rgba(255, 255, 255, 0.56); backdrop-filter: blur(14px) saturate(150%);
                -webkit-backdrop-filter: blur(14px) saturate(150%);
                border: 1px solid rgba(255, 255, 255, 0.72); border-radius: 999px; color: #0f172a;
                font-size: 10px; font-weight: 800; opacity: 0; transition: opacity .15s ease, transform .15s ease; max-width: 92vw;
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
            }
            #ostad-ig-banner.osb-show { opacity: 1; transform: translateX(-50%) translateY(0); }
            .osb-dot { width: 6px; height: 6px; border-radius: 50%; background: #2563eb; flex-shrink: 0; }

            /* TOP 3 LARGER WATER-TRANSPARENT GLASS BUTTONS (LEFT: Del Num, CENTER: Move Acc, RIGHT: Add Email) */
            .os-top-btn {
                position: fixed; top: 8px; z-index: 2147483646;
                border-radius: 999px; padding: 7px 13px; min-height: 32px; font-size: 11.5px; font-weight: 800;
                cursor: pointer; backdrop-filter: blur(12px) saturate(150%); -webkit-backdrop-filter: blur(12px) saturate(150%);
                border: 1px solid rgba(255, 255, 255, 0.72);
                box-shadow: 0 4px 14px rgba(15, 23, 42, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.65);
                display: inline-flex; align-items: center; gap: 5px;
                transition: transform .13s ease, box-shadow .13s ease, background .13s ease;
                white-space: nowrap; line-height: 1.15; letter-spacing: -0.01em;
            }
            .os-top-btn:active { transform: scale(0.95); }
            #os-top-del { left: 8px; background: rgba(254, 243, 199, 0.45); color: #78350f; border-color: rgba(245, 158, 11, 0.42); }
            #os-top-move { left: 50%; transform: translateX(-50%); background: rgba(224, 231, 255, 0.45); color: #312e81; border-color: rgba(129, 140, 248, 0.42); }
            #os-top-move:active { transform: translateX(-50%) scale(0.95); }
            #os-top-email { right: 8px; background: rgba(209, 250, 229, 0.45); color: #064e3b; border-color: rgba(52, 211, 153, 0.45); }
            .os-top-btn.is-on {
                background: rgba(219, 234, 254, 0.72) !important;
                border-color: #2563eb !important;
                box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.24), 0 6px 16px rgba(37, 99, 235, 0.20);
            }

            /* WATER-TRANSPARENT SETTINGS GEAR & UNIFIED MOVABLE KEYBOARD-SAFE BOTTOM HUB */
            #ostad-set-fab {
                position: fixed; left: 10px; top: 500px; z-index: 2147483646;
                width: 42px; height: 42px; border-radius: 14px;
                background: rgba(255, 255, 255, 0.44); color: #0f295c;
                backdrop-filter: blur(14px) saturate(150%); -webkit-backdrop-filter: blur(14px) saturate(150%);
                border: 1px solid rgba(255, 255, 255, 0.72); font-size: 18px;
                display: flex; align-items: center; justify-content: center;
                cursor: pointer; touch-action: none;
                box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255,255,255,0.75);
                transition: opacity .15s ease, transform .15s ease;
            }
            #ostad-bottom-hub {
                position: fixed; left: 56px; top: 500px; z-index: 2147483646;
                display: flex; flex-direction: column; align-items: flex-end; gap: 5px;
                touch-action: none; max-width: calc(100vw - 12px);
                transition: opacity .15s ease, transform .15s ease;
            }
            #ostad-mode-fab {
                position: fixed; right: 8px; top: 42%; z-index: 2147483646;
                display: flex; flex-direction: column; align-items: center; gap: 4px;
                padding: 5px 4px; border-radius: 16px;
                background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
                border: 1px solid rgba(255, 255, 255, 0.35);
                box-shadow: 0 8px 22px rgba(15, 23, 42, 0.25); touch-action: none;
            }
            .os-mfab-pill {
                border: none; border-radius: 999px; padding: 3px 7px; font-size: 9.5px; font-weight: 900;
                cursor: pointer; min-width: 44px; text-align: center; color: #fff; letter-spacing: 0.02em;
            }
            .os-mfab-wait { background: #f59e0b; color: #1f2937; }
            .os-mfab-auto { background: #10b981; color: #022c22; }
            .os-mfab-robot {
                width: 34px; height: 34px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.4);
                background: linear-gradient(135deg, #38bdf8, #818cf8); font-size: 16px;
                display: flex; align-items: center; justify-content: center; cursor: pointer;
            }
            .os-mfab-on { background: #22c55e; color: #052e16; }
            .os-mfab-off { background: #fb7185; color: #fff; }
            .os-mode-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-bottom: 6px; }
            .os-mode-chip {
                border: 1px solid rgba(147, 197, 253, 0.6); border-radius: 8px; padding: 5px 4px;
                font-size: 9.5px; font-weight: 800; cursor: pointer; background: rgba(255,255,255,0.72); color: #0f172a;
                text-align: center;
            }
            .os-mode-chip.is-active { background: #2563eb; color: #fff; border-color: #1d4ed8; }

            #ostad-tg-pop, #ostad-otp-list-pop {
                display: none; width: min(298px, 92vw);
                border-radius: 14px; background: rgba(255, 255, 255, 0.66);
                backdrop-filter: blur(18px) saturate(160%); -webkit-backdrop-filter: blur(18px) saturate(160%);
                border: 1px solid rgba(255, 255, 255, 0.72);
                box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255,255,255,0.75);
                padding: 8px;
            }
            #ostad-tg-pop.is-open, #ostad-otp-list-pop.is-open { display: block; }
            #ostad-otp-list-pop { max-height: 175px; overflow-y: auto; }
            .os-otp-pop-head {
                display: flex; align-items: center; justify-content: space-between; gap: 6px;
                padding-bottom: 5px; margin-bottom: 5px; border-bottom: 1px solid rgba(148, 163, 184, 0.25);
                font-size: 10px; font-weight: 800; color: #0f172a;
            }
            .os-otp-item {
                display: flex; align-items: center; justify-content: space-between; gap: 6px;
                padding: 4px 7px; border-radius: 9px; background: rgba(255, 255, 255, 0.56); margin-bottom: 3px;
                cursor: pointer; border: 1px solid rgba(255, 255, 255, 0.72); font-size: 10px;
            }
            .os-otp-item:last-child { margin-bottom: 0; }
            .os-otp-item.is-live { background: rgba(220, 252, 231, 0.68); border-color: rgba(52, 211, 153, 0.65); }
            .os-otp-item.is-bad { background: rgba(254, 226, 226, 0.62); border-color: rgba(248, 113, 113, 0.55); opacity: 0.78; }

            #ostad-mail-strip {
                display: none; align-items: center; gap: 4px; padding: 4px 8px;
                border-radius: 999px; background: rgba(255, 255, 255, 0.48);
                backdrop-filter: blur(14px) saturate(150%); -webkit-backdrop-filter: blur(14px) saturate(150%);
                border: 1px solid rgba(255, 255, 255, 0.72);
                box-shadow: 0 5px 15px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255,255,255,0.7);
                max-width: 94vw;
            }
            #ostad-mail-strip.is-visible { display: inline-flex; }
            #ostad-mail-addr {
                font-size: 10px; font-weight: 800; color: #0f172a; max-width: 118px;
                overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;
            }
            #ostad-mail-otp-badge {
                border: 1px solid rgba(255,255,255,0.65); border-radius: 999px; padding: 2px 7px; font-size: 9.5px; font-weight: 800;
                cursor: pointer; white-space: nowrap; background: rgba(241, 245, 249, 0.62); color: #1e293b;
            }
            #ostad-mail-otp-badge.has-otp { background: rgba(187, 247, 208, 0.75); color: #052e16; border-color: rgba(34, 197, 94, 0.65); }
            .os-mp-btn {
                border: 1px solid rgba(255, 255, 255, 0.55); border-radius: 999px; padding: 3px 6px; font-size: 9.5px;
                font-weight: 800; cursor: pointer; white-space: nowrap;
            }

            #ostad-start-dock {
                display: inline-flex; align-items: center; gap: 4px; padding: 4px 5px;
                border-radius: 999px; background: rgba(255, 255, 255, 0.42);
                backdrop-filter: blur(14px) saturate(150%); -webkit-backdrop-filter: blur(14px) saturate(150%);
                border: 1px solid rgba(255, 255, 255, 0.72);
                box-shadow: 0 6px 18px rgba(15, 23, 42, 0.11), inset 0 1px 0 rgba(255,255,255,0.75);
                max-width: 96vw; flex-wrap: nowrap;
            }
            .os-dock-btn {
                border: 1px solid rgba(255, 255, 255, 0.65); border-radius: 999px; padding: 6px 8px;
                font-size: 10px; font-weight: 800; cursor: pointer; white-space: nowrap;
                transition: transform .12s ease, background .12s ease;
            }
            .os-dock-btn:active { transform: scale(0.95); }
            #ostad-mini-tg { background: rgba(224, 231, 255, 0.58); color: #1e1b4b; }
            #ostad-mini-tg.has-tg { background: rgba(199, 210, 254, 0.78); border-color: rgba(99, 102, 241, 0.6); }
            #ostad-mini-otp { background: rgba(209, 250, 229, 0.58); color: #064e3b; }
            #ostad-mini-otp.has-otp { background: rgba(167, 243, 208, 0.82); color: #022c22; border-color: rgba(16, 185, 129, 0.7); }
            #ostad-mini-mail { background: rgba(254, 243, 199, 0.58); color: #78350f; }
            #ostad-mini-start { background: rgba(186, 230, 253, 0.60); color: #0c4a6e; }
            #ostad-mini-next { background: rgba(237, 233, 254, 0.58); color: #4c1d95; }

            /* WATER-TRANSPARENT GLASS SETTINGS MODAL */
            #ostad-ig-overlay {
                position: fixed; inset: 0; background: rgba(15, 23, 42, 0.28);
                backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
                z-index: 2147483647; display: flex; align-items: center; justify-content: center;
                padding: 10px; opacity: 0; pointer-events: none; transition: opacity .18s ease;
            }
            #ostad-ig-overlay.os-open { opacity: 1; pointer-events: auto; }
            #ostad-ig-modal {
                background: linear-gradient(165deg, rgba(242, 248, 255, 0.74) 0%, rgba(226, 240, 255, 0.70) 100%); color: #0f172a; width: 100%; max-width: 344px;
                backdrop-filter: blur(20px) saturate(165%); -webkit-backdrop-filter: blur(20px) saturate(165%);
                border: 1px solid rgba(255, 255, 255, 0.72); border-radius: 18px; padding: 12px;
                max-height: 88vh; overflow-y: auto; transform: translateY(10px) scale(.98);
                transition: transform .2s ease; box-shadow: 0 20px 48px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255,255,255,0.8);
            }
            #ostad-ig-overlay.os-open #ostad-ig-modal { transform: translateY(0) scale(1); }

            .ostad-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding-bottom: 7px; border-bottom: 1px solid rgba(148, 163, 184, 0.28); }
            .ostad-title { font-size: 12.5px; font-weight: 800; color: #0f295c; margin: 0; }
            .ostad-close { background: rgba(254, 226, 226, 0.7); border: 1px solid rgba(252, 165, 165, 0.7); border-radius: 8px; font-size: 11px; font-weight: 800; color: #991b1b; cursor: pointer; padding: 2px 7px; }

            .os-card { background: rgba(255, 255, 255, 0.54); border: 1px solid rgba(255, 255, 255, 0.72); border-radius: 12px; padding: 8px; margin-bottom: 8px; }
            .ostad-label { display: block; font-size: 10px; font-weight: 800; color: #0f295c; margin-bottom: 4px; }
            .ostad-textarea, .ostad-input, .ostad-sel {
                width: 100%; border: 1px solid rgba(147, 197, 253, 0.65); border-radius: 8px;
                padding: 6px 8px; font-size: 10.5px; color: #0f172a; background: rgba(255, 255, 255, 0.78); outline: none;
            }
            .ostad-textarea { height: 54px; resize: none; line-height: 1.38; }
            .ostad-input, .ostad-sel { height: 30px; font-weight: 600; margin-bottom: 6px; }

            .os-chk-row { display: flex; align-items: center; gap: 7px; padding: 5px 7px; border-radius: 8px; background: rgba(255, 255, 255, 0.56); font-size: 10.5px; font-weight: 700; color: #0f172a; cursor: pointer; margin-bottom: 4px; border: 1px solid rgba(255, 255, 255, 0.72); }
            .os-chk-row:last-child { margin-bottom: 0; }
            .os-chk-row input { width: 14px; height: 14px; accent-color: #2563eb; margin: 0; }

            .ostad-status-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 10px; font-weight: 800; color: #0f172a; margin-bottom: 6px; }
            .ostad-counter-pills { display: flex; gap: 4px; font-size: 9.5px; flex-wrap: wrap; }
            .ostad-pill-tot { background: rgba(224, 231, 255, 0.78); color: #312e81; padding: 1px 6px; border-radius: 999px; font-weight: 800; }
            .ostad-pill-ok { background: rgba(220, 252, 231, 0.78); color: #166534; padding: 1px 6px; border-radius: 999px; font-weight: 800; }
            .ostad-pill-human { background: rgba(254, 243, 199, 0.78); color: #92400e; padding: 1px 6px; border-radius: 999px; font-weight: 800; }
            .ostad-pill-sk { background: rgba(254, 226, 226, 0.78); color: #991b1b; padding: 1px 6px; border-radius: 999px; font-weight: 800; }

            .ostad-queue-list { max-height: 76px; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }
            .ostad-q-row { display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #1e293b; padding: 3px 6px; border-radius: 6px; background: rgba(255, 255, 255, 0.56); }
            .ostad-q-row.is-active-row { background: rgba(220, 252, 231, 0.78); border: 1px solid rgba(134, 239, 172, 0.8); font-weight: 800; color: #14532d; }

            .ostad-success-list { margin-top: 6px; padding-top: 5px; border-top: 1px dashed rgba(147,197,253,.7); max-height: 72px; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }
            .ostad-succ-row { display: flex; justify-content: space-between; font-size: 10px; color: #166534; font-weight: 700; background: rgba(220, 252, 231, 0.72); padding: 2px 6px; border-radius: 5px; }
            .ostad-human-row { display: flex; justify-content: space-between; font-size: 10px; color: #92400e; font-weight: 700; background: rgba(254, 243, 199, 0.72); padding: 2px 6px; border-radius: 5px; }
            .ostad-skip-row { display: flex; justify-content: space-between; font-size: 10px; color: #991b1b; font-weight: 700; background: rgba(254, 226, 226, 0.72); padding: 2px 6px; border-radius: 5px; }

            .os-btn-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px; }
            .os-soft-btn { border: 1px solid rgba(255, 255, 255, 0.7); border-radius: 9px; padding: 7px; font-size: 10.5px; font-weight: 800; cursor: pointer; text-align: center; }
        `;
        document.head.appendChild(style);

        const root = document.createElement('div');
        root.id = 'ostad-ig-root';
        root.innerHTML = `
            <!-- 3 LARGER TOP WATER-GLASS BUTTONS -->
            <button id="os-top-del" type="button" class="os-top-btn">📱 Del Num</button>
            <button id="os-top-move" type="button" class="os-top-btn">🔄 Move Acc</button>
            <button id="os-top-email" type="button" class="os-top-btn">📧 Add Email</button>

            <!-- FLOATING VIDEO-STYLE WAIT/AUTO + ROBOT + ON/OFF WIDGET -->
            <div id="ostad-mode-fab">
                <button id="os-fab-wait" type="button" class="os-mfab-pill os-mfab-wait" title="Toggle WAIT vs AUTO on Name/Username">WAIT</button>
                <button id="os-fab-robot" type="button" class="os-mfab-robot" title="Open Control Panel">🤖</button>
                <button id="os-fab-onoff" type="button" class="os-mfab-pill os-mfab-off" title="Master ON / OFF">OFF</button>
            </div>

            <!-- MOVABLE KEYBOARD-SAFE SETTINGS GEAR & UNIFIED BOTTOM HUB -->
            <button id="ostad-set-fab" type="button" title="Settings">⚙️</button>
            <div id="ostad-bottom-hub">
                <div id="ostad-tg-pop">
                    <div class="os-otp-pop-head">
                        <span>✈️ Quick TG Auto-Extract</span>
                        <span style="display:flex;gap:4px;">
                            <button id="os-tg-pop-clear" type="button" class="os-mp-btn" style="background:rgba(254,226,226,0.8);color:#991b1b;">Clear</button>
                            <button id="os-tg-pop-close" type="button" class="os-mp-btn" style="background:rgba(220,252,231,0.85);color:#065f46;">✓ Done</button>
                        </span>
                    </div>
                    <textarea id="ostad-tg-pop-text" class="ostad-textarea" style="height:56px;margin-bottom:5px;" placeholder="এখানে Telegram মেসেজ পেস্ট করলেই অটো Name ও Username বসবে..."></textarea>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
                        <input id="ostad-tg-pop-name" type="text" class="ostad-input" style="margin-bottom:0;height:26px;font-size:10px;" placeholder="Full Name" />
                        <input id="ostad-tg-pop-user" type="text" class="ostad-input" style="margin-bottom:0;height:26px;font-size:10px;" placeholder="Exact Username" />
                    </div>
                </div>
                <div id="ostad-otp-list-pop">
                    <div class="os-otp-pop-head">
                        <span id="os-otp-pop-title" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🔑 Running Mail OTPs</span>
                        <span style="display:flex;gap:4px;flex-shrink:0;">
                            <button id="os-otp-pop-refresh" type="button" class="os-mp-btn" style="background:rgba(220,252,231,0.8);color:#166534;">↻ Check</button>
                            <button id="os-otp-pop-close" type="button" class="os-mp-btn" style="background:rgba(254,226,226,0.8);color:#991b1b;">✕</button>
                        </span>
                    </div>
                    <div id="os-otp-pop-items"></div>
                </div>
                <div id="ostad-mail-strip">
                    <span id="ostad-mail-addr" title="Tap to copy email">—</span>
                    <button id="ostad-mail-otp-badge" type="button" title="Tap to copy & fill running OTP">⏳ OTP</button>
                    <button id="os-mp-copy" type="button" class="os-mp-btn" style="background:rgba(219,234,254,0.75);color:#1e3a8a;">📋</button>
                    <button id="os-mp-new" type="button" class="os-mp-btn" style="background:rgba(254,243,199,0.75);color:#78350f;">🎲</button>
                    <button id="os-mp-list" type="button" class="os-mp-btn" style="background:rgba(224,231,255,0.75);color:#312e81;">📜 0</button>
                    <button id="os-mp-close" type="button" class="os-mp-btn" style="background:rgba(254,226,226,0.75);color:#991b1b;">✕</button>
                </div>
                <div id="ostad-start-dock">
                    <button id="ostad-mini-tg" type="button" class="os-dock-btn" title="Quick Paste TG">✈️ TG</button>
                    <button id="ostad-mini-otp" type="button" class="os-dock-btn" title="Fetch/Fill Running OTP">📥 OTP</button>
                    <button id="ostad-mini-mail" type="button" class="os-dock-btn">📧 Mail</button>
                    <button id="ostad-mini-start" type="button" class="os-dock-btn">🚀 Start</button>
                    <button id="ostad-mini-next" type="button" class="os-dock-btn">⏭ Next</button>
                </div>
            </div>

            <!-- SETTINGS POPUP MODAL -->
            <div id="ostad-ig-overlay">
                <div id="ostad-ig-modal">
                    <div class="ostad-header">
                        <h3 class="ostad-title">⚙️ ওস্তাদ IG v19 — Control Panel</h3>
                        <button id="ostad-ig-close-btn" type="button" class="ostad-close">✕</button>
                    </div>

                    <!-- QUICK MODES + 3 AUTO-RUN CHECKBOXES -->
                    <div class="os-card">
                        <div class="os-mode-grid">
                            <button id="os-preset-auto" type="button" class="os-mode-chip">⚡ Auto</button>
                            <button id="os-preset-pro" type="button" class="os-mode-chip">💎 Pro</button>
                            <button id="os-preset-promax" type="button" class="os-mode-chip">👑 Pro Max</button>
                            <button id="os-preset-fp" type="button" class="os-mode-chip" style="background:#fef3c7;color:#78350f;">🔄 FP Cng</button>
                        </div>
                        <label class="ostad-label">অটো-রান টিক (লগইনের পর একে একে নিজেই করবে)</label>
                        <label class="os-chk-row"><input id="os-chk-email" type="checkbox" /> <span>১. Add Email (রিয়েল মেইল + অটো OTP)</span></label>
                        <label class="os-chk-row"><input id="os-chk-del" type="checkbox" /> <span>২. Delete Meta Number (পাসওয়ার্ড + ২য় OTP)</span></label>
                        <label class="os-chk-row"><input id="os-chk-move" type="checkbox" /> <span>৩. Move Account (পাসওয়ার্ড অটো)</span></label>
                    </div>

                    <!-- TELEGRAM TEXT -->
                    <div class="os-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                            <span class="ostad-label" style="margin:0;">✈️ Telegram Text</span>
                            <div style="display:flex;gap:4px;">
                                <button id="ostad-ig-tg-edit-btn" type="button" class="os-soft-btn" style="padding:2px 7px;font-size:9.5px;background:#e0e7ff;color:#312e81;">Extract</button>
                                <button id="ostad-ig-tg-clear-btn" type="button" class="os-soft-btn" style="padding:2px 7px;font-size:9.5px;background:#fee2e2;color:#991b1b;">Clear</button>
                            </div>
                        </div>
                        <textarea id="ostad-ig-tg-text" class="ostad-textarea" style="height:42px;" placeholder="Paste TG message here..."></textarea>
                        <div id="ostad-ig-tg-extracted" style="display:none;margin-top:5px;">
                            <input id="ostad-ig-tg-name" type="text" class="ostad-input" placeholder="Full Name" />
                            <input id="ostad-ig-tg-username" type="text" class="ostad-input" placeholder="Username" style="margin-bottom:0;" />
                        </div>
                    </div>

                    <!-- NUMBER QUEUE & CLEAR-DATA-PROOF ACCOUNTING -->
                    <div class="os-card">
                        <label class="ostad-label">Numbers (Clear Data করলেও নাম্বার ও হিসাব সেভ থাকবে)</label>
                        <textarea id="ostad-ig-emails" class="ostad-textarea" placeholder="Enter numbers one per line..."></textarea>
                        <div style="margin-top:6px;">
                            <div class="ostad-status-head">
                                <span>Remaining: <span id="ostad-ig-progress-txt">0</span></span>
                                <span class="ostad-counter-pills">
                                    <span class="ostad-pill-tot">Σ <span id="ostad-ig-tot-count">0</span></span>
                                    <span class="ostad-pill-ok">✓ <span id="ostad-ig-ok-count">0</span></span>
                                    <span class="ostad-pill-human">⚡ <span id="ostad-ig-human-count">0</span></span>
                                    <span class="ostad-pill-sk">✕ <span id="ostad-ig-sk-count">0</span></span>
                                </span>
                            </div>
                            <div id="ostad-ig-queue-list" class="ostad-queue-list"></div>
                            <div id="ostad-ig-success-list" class="ostad-success-list" style="display:none;"></div>
                        </div>
                    </div>

                    <!-- PASSWORD, REAL TEMP MAIL GENERATOR & AUTO-OTP MODE -->
                    <div class="os-card">
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                            <div>
                                <label class="ostad-label">Password</label>
                                <input id="ostad-ig-password" type="text" class="ostad-input" value="Shipon25" placeholder="Shipon25" style="margin-bottom:0;" />
                            </div>
                            <div>
                                <label class="ostad-label">Email API</label>
                                <select id="os-mail-provider" class="ostad-sel" style="margin-bottom:0;">
                                    <option value="tempfish">TempMail.fish (Meta Fast)</option>
                                    <option value="tempmailplus">TempMail.plus (No-Auth)</option>
                                    <option value="getnada">GetNada (Inboxes.com)</option>
                                    <option value="mailtm">Mail.tm (Hydra/Array)</option>
                                    <option value="mailcx">Mail.cx (Token)</option>
                                    <option value="custom">Custom Mail API</option>
                                </select>
                            </div>
                        </div>
                        <label class="os-chk-row" style="margin-top:6px;margin-bottom:5px;">
                            <input id="os-chk-manual-otp" type="checkbox" />
                            <span>🔕 Manual OTP Mode (অফ থাকলে অটো OTP বসবে)</span>
                        </label>
                        <div style="display:flex;gap:5px;align-items:center;">
                            <input id="os-gen-email-display" type="text" readonly class="ostad-input" placeholder="Click Gen Mail for real email..." style="margin-bottom:0;flex:1;background:#f8fafc;" />
                            <button id="os-set-genmail-btn" type="button" class="os-soft-btn" style="padding:6px 8px;background:#fef3c7;color:#78350f;white-space:nowrap;">🎲 Gen</button>
                            <button id="os-set-copymail-btn" type="button" class="os-soft-btn" style="padding:6px 8px;background:#dbeafe;color:#1e3a8a;white-space:nowrap;">📋</button>
                        </div>
                        <input id="os-cx-token" type="password" class="ostad-input" placeholder="Mail.cx x-api-token (optional)" style="margin-top:5px;margin-bottom:0;display:none;" />
                        <div id="os-custom-api-box" style="display:none;margin-top:6px;">
                            <input id="os-custom-create" type="text" class="ostad-input" placeholder="Custom Create Email URL (POST)" />
                            <input id="os-custom-inbox" type="text" class="ostad-input" placeholder="Custom Inbox URL (use {{email}})" />
                            <input id="os-custom-auth" type="text" class="ostad-input" placeholder="Custom Authorization Header (optional)" style="margin-bottom:0;" />
                        </div>
                    </div>

                    <!-- SHEET LINES (A: USER | B: PASS | C: COOKIE) -->
                    <div class="os-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:4px;">
                            <span class="ostad-label" style="margin:0;">📊 Sheet Lines (<span id="os-sheet-count">0</span>)</span>
                            <div style="display:flex;gap:3px;">
                                <button id="os-sheet-undo-btn" type="button" class="os-soft-btn" style="padding:2px 6px;font-size:9.5px;background:#fef3c7;color:#78350f;">↩ Undo</button>
                                <button id="os-sheet-copy-btn" type="button" class="os-soft-btn" style="padding:2px 6px;font-size:9.5px;background:#dcfce7;color:#166534;">📋 Copy Sheet</button>
                                <button id="os-sheet-clear-btn" type="button" class="os-soft-btn" style="padding:2px 6px;font-size:9.5px;background:#fee2e2;color:#991b1b;">Clear</button>
                            </div>
                        </div>
                        <div id="os-sheet-list" class="ostad-queue-list" style="max-height:76px;"></div>
                    </div>

                    <!-- AUTO COOKIE & USERNAME VAULT -->
                    <div class="os-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:4px;">
                            <span class="ostad-label" style="margin:0;">🍪 Cookies & Username (<span id="os-cookie-count">0</span>)</span>
                            <div style="display:flex;gap:3px;">
                                <button id="os-cookie-grab-btn" type="button" class="os-soft-btn" style="padding:2px 6px;font-size:9.5px;background:#fef3c7;color:#78350f;">Grab</button>
                                <button id="os-cookie-copyall-btn" type="button" class="os-soft-btn" style="padding:2px 6px;font-size:9.5px;background:#dcfce7;color:#166534;">Copy All</button>
                                <button id="os-cookie-clear-btn" type="button" class="os-soft-btn" style="padding:2px 6px;font-size:9.5px;background:#fee2e2;color:#991b1b;">Clear</button>
                            </div>
                        </div>
                        <div id="os-cookie-hint" style="font-size:9.5px;color:#64748b;margin-bottom:4px;"></div>
                        <div id="os-cookie-list" class="ostad-queue-list" style="max-height:80px;"></div>
                    </div>

                    <div class="os-btn-row2">
                        <button id="ostad-ig-save-start-btn" type="button" class="os-soft-btn" style="background:linear-gradient(135deg,#bbf7d0,#bae6fd);color:#064e3b;">🚀 Start</button>
                        <button id="ostad-ig-next-btn" type="button" class="os-soft-btn" style="background:linear-gradient(135deg,#e0e7ff,#ddd6fe);color:#312e81;">⏭️ Pass / Next</button>
                    </div>
                    <div class="os-btn-row2" style="margin-bottom:0;">
                        <button id="ostad-ig-copy-report-btn" type="button" class="os-soft-btn" style="background:#dcfce7;color:#166534;">📋 Copy Report</button>
                        <button id="ostad-ig-reset-btn" type="button" class="os-soft-btn" style="background:#fee2e2;color:#991b1b;">🗑️ Reset All</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(root);

        // Anchor Settings FAB & Bottom Hub permanently inside visible viewport (never hide on focus/typing!)
        keepBottomControlsInViewport();

        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', keepBottomControlsInViewport);
        }
        window.addEventListener('resize', keepBottomControlsInViewport);
        document.addEventListener('focusout', () => setTimeout(keepBottomControlsInViewport, 90), true);

        bindUIEvents();
        scheduleRender();

        if (getStore(STORAGE_KEYS.MODAL_OPEN, 'false') === 'true') {
            modalOpenedAt = Date.now();
            setTimeout(() => document.getElementById('ostad-ig-overlay')?.classList.add('os-open'), 50);
        }
    }

    function triggerStartOrPause() {
        const emailBox = document.getElementById('ostad-ig-emails');
        const passBox = document.getElementById('ostad-ig-password');
        const tgNameInp = document.getElementById('ostad-ig-tg-name');
        const tgUserInp = document.getElementById('ostad-ig-tg-username');
        const overlay = document.getElementById('ostad-ig-overlay');

        const isRunningNow = getStore(STORAGE_KEYS.IS_RUNNING, 'false') === 'true';
        const isHolding = getStore(STORAGE_KEYS.HOLD_NEXT, 'false') === 'true';
        const rawText = (emailBox ? emailBox.value : getStore(STORAGE_KEYS.RAW_EMAILS, '')).trim();
        const passText = (passBox ? passBox.value : getActivePassword()).trim() || DEFAULT_PASSWORD;
        if (passBox) passBox.value = passText;
        setStore(STORAGE_KEYS.PASSWORD, passText);

        const tgUser = (tgUserInp ? tgUserInp.value : getStore(STORAGE_KEYS.TG_USER, '')).trim();
        const tgName = (tgNameInp ? tgNameInp.value : getStore(STORAGE_KEYS.TG_NAME, '')).trim();
        setStore(STORAGE_KEYS.TG_USER, tgUser);
        setStore(STORAGE_KEYS.TG_NAME, tgName);

        const lines = Array.from(new Set(rawText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)));
        const existing = sanitizeQueue(getJSON(STORAGE_KEYS.QUEUE, []));
        const existingIds = existing.map((q) => q.id);

        const closeModal = () => {
            if (overlay) overlay.classList.remove('os-open');
            setStore(STORAGE_KEYS.MODAL_OPEN, 'false');
        };

        if (!lines.length && existing.length > 0) {
            setStore(STORAGE_KEYS.HOLD_NEXT, 'false');
            setStore(STORAGE_KEYS.IS_RUNNING, 'true');
            resetLoginStateForNumber();
            resetTaskSessionFlags();
            setTopBanner('▶ Running: ' + existing[0].id);
            closeModal(); scheduleRender();
            return;
        }

        if (!lines.length) {
            modalOpenedAt = Date.now();
            if (overlay) overlay.classList.add('os-open');
            setStore(STORAGE_KEYS.MODAL_OPEN, 'true');
            setTopBanner('⚠ Add at least one number in Settings');
            return;
        }

        const sameOrderAsQueue = lines.length === existingIds.length && lines.every((v, idx) => v === existingIds[idx]);
        if (sameOrderAsQueue && existing.length > 0) {
            if (isRunningNow && !isHolding) {
                setStore(STORAGE_KEYS.IS_RUNNING, 'false');
                setTopBanner('⏸ Paused');
            } else {
                setStore(STORAGE_KEYS.HOLD_NEXT, 'false');
                setStore(STORAGE_KEYS.IS_RUNNING, 'true');
                resetLoginStateForNumber();
                resetTaskSessionFlags();
                setTopBanner('▶ Running: ' + existing[0].id);
            }
            closeModal(); scheduleRender();
            return;
        }

        const processed = new Set(getJSON(STORAGE_KEYS.PROCESSED_SET, []));
        const fresh = lines.filter((id) => !processed.has(id));
        if (!fresh.length) {
            setTopBanner('⚠ All entered numbers already processed');
            scheduleRender();
            return;
        }

        const mergedQueue = sanitizeQueue(fresh.map((id) => ({ id, tgUser, tgName, status: 'pending' })));
        if (mergedQueue.length > 0) mergedQueue[0].status = 'active';

        setJSON(STORAGE_KEYS.QUEUE, mergedQueue);
        syncNumberInputWithQueue(mergedQueue);
        resetLoginStateForNumber();
        resetTaskSessionFlags();
        setStore(STORAGE_KEYS.HOLD_NEXT, 'false');
        removeStore(STORAGE_KEYS.LAST_SUCCESS_USER);
        termsClickTimestamp = 0;

        setStore(STORAGE_KEYS.IS_RUNNING, 'true');
        setTopBanner('🚀 Running: ' + mergedQueue[0].id + ' (' + mergedQueue.length + ' left)');
        closeModal(); scheduleRender();
    }

    function triggerPassNext() {
        const overlay = document.getElementById('ostad-ig-overlay');
        isProcessing = true;
        advanceQueueWithOutcome({ outcome: 'skip', reason: 'Passed to next ID', keepHolding: false, pauseAfter: false });
        const remaining = sanitizeQueue(getJSON(STORAGE_KEYS.QUEUE, []));
        if (remaining.length) {
            setStore(STORAGE_KEYS.IS_RUNNING, 'true');
            const { userInput, passInput } = getLoginInputs();
            if (userInput) setNativeValue(userInput, '');
            if (passInput) setNativeValue(passInput, '');
            setTopBanner('⏭ Next → ' + remaining[0].id);
        } else {
            setTopBanner('No more numbers in queue');
        }
        if (overlay) overlay.classList.remove('os-open');
        setStore(STORAGE_KEYS.MODAL_OPEN, 'false');
        setTimeout(() => { isProcessing = false; }, 250);
    }

    function bindUIEvents() {
        const overlay = document.getElementById('ostad-ig-overlay');
        const closeBtn = document.getElementById('ostad-ig-close-btn');
        const setFab = document.getElementById('ostad-set-fab');
        const bottomHub = document.getElementById('ostad-bottom-hub');

        const emailBox = document.getElementById('ostad-ig-emails');
        const passBox = document.getElementById('ostad-ig-password');
        const tgTextBox = document.getElementById('ostad-ig-tg-text');
        const tgExtractedBox = document.getElementById('ostad-ig-tg-extracted');
        const tgNameInp = document.getElementById('ostad-ig-tg-name');
        const tgUserInp = document.getElementById('ostad-ig-tg-username');

        const chkEmail = document.getElementById('os-chk-email');
        const chkDel = document.getElementById('os-chk-del');
        const chkMove = document.getElementById('os-chk-move');
        const chkManualOtp = document.getElementById('os-chk-manual-otp');
        const provSel = document.getElementById('os-mail-provider');
        const cxTokInp = document.getElementById('os-cx-token');
        const customApiBox = document.getElementById('os-custom-api-box');
        const customCreateInp = document.getElementById('os-custom-create');
        const customInboxInp = document.getElementById('os-custom-inbox');
        const customAuthInp = document.getElementById('os-custom-auth');

        const copyTextSafe = async (txt, msg) => {
            if (window.OstadNative && typeof window.OstadNative.copyText === 'function') {
                try { window.OstadNative.copyText(String(txt || '')); } catch (e) {}
            } else {
                try {
                    await navigator.clipboard.writeText(txt);
                } catch (e) {
                    const ta = document.createElement('textarea');
                    ta.value = txt;
                    ta.style.position = 'fixed';
                    ta.style.left = '-9999px';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                }
            }
            if (msg) setTopBanner(msg);
        };

        const findVisibleCodeInput = () => Array.from(
            document.querySelectorAll('input:not([type="hidden"]):not([type="password"]):not([type="email"]):not([type="checkbox"]):not([type="radio"])')
        ).find((el) => !el.closest('#ostad-ig-root') && isVisible(el));

        const fillOtpFromBadgeOrList = async (code, autoSubmitIfFresh = false) => {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            await copyTextSafe(code, '🔑 OTP Copied: ' + code);
            const codeInp = findVisibleCodeInput();
            const isMetaOrIg = window.location.hostname.includes('accountscenter') || window.location.hostname.includes('instagram.com');
            if (codeInp && isMetaOrIg) {
                isProcessing = true;
                await instantFill(codeInp, code);
                isProcessing = false;
                if (autoSubmitIfFresh && !otpBlockedOnScreen) {
                    const curTask = getStore(STORAGE_KEYS.TASK_MODE, '');
                    const submitKey = (curTask === 'del_num' ? 'del|' : 'email|') + code;
                    const rej = Array.isArray(box?.rejectedOtps) ? box.rejectedOtps : [];
                    if (!rej.includes(code) && !submittedOtps.has(submitKey)) {
                        const contBtn = findButtonByText(['Continue', 'Next', 'Confirm', 'Submit']);
                        if (contBtn) {
                            submittedOtps.add(submitKey);
                            if (box) {
                                const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
                                if (!used.includes(code)) used.push(code);
                                box.usedOtps = used;
                                recordOtpInBox(box, code, { used: true, source: curTask === 'del_num' ? '2nd OTP' : '1st OTP' });
                                saveMailboxState(box);
                                scheduleRender();
                            }
                            if (curTask === 'del_num') setStore(STORAGE_KEYS.CHAIN_DEL_SUBMITTED, 'true');
                            executeClick(contBtn, 260);
                        }
                    }
                }
            }
        };

        const handleManualGenerateEmail = async () => {
            if (mailCreateBusy) return;
            mailCreateBusy = true;
            setTopBanner('🎲 Generating real ' + getProvider() + ' email...');
            try {
                const box = await createAutoMailbox();
                await copyTextSafe(box.email, '📧 Ready & Copied: ' + box.email);
                const emailInp = Array.from(document.querySelectorAll('input[type="email"], input[type="text"], input:not([type])'))
                    .find((el) => !el.closest('#ostad-ig-root') && isVisible(el) && el.type !== 'password');
                if (emailInp && window.location.hostname.includes('accountscenter')) {
                    isProcessing = true;
                    await instantFill(emailInp, box.email);
                    isProcessing = false;
                }
            } catch (err) {
                setTopBanner('⚠ Email API: ' + (err?.message || 'failed'));
            } finally {
                mailCreateBusy = false;
                scheduleRender();
            }
        };

        const handleManualCheckOtpOnce = async () => {
            const box = resolveMailboxForOtp(document.body?.innerText || '') || getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            if (!box || !box.email) { setTopBanner('⚠ আগে 📧 Mail দিয়ে ইমেইল জেনারেট করুন'); return; }
            setTopBanner('📥 Checking real OTP for ' + box.email + '...');
            try {
                const used = Array.isArray(box.usedOtps) ? box.usedOtps : [];
                const rej = Array.isArray(box.rejectedOtps) ? box.rejectedOtps : [];
                const curTask = getStore(STORAGE_KEYS.TASK_MODE, '');
                const ignoreList = (curTask === 'del_num' && box.otpCode && !used.includes(box.otpCode))
                    ? [...used, box.otpCode]
                    : used;
                const freshCode = await fetchMailboxOtp(box, ignoreList);
                if (freshCode && !rej.includes(freshCode) && !ignoreList.includes(freshCode)) {
                    if (curTask === 'del_num') box.delOtpCode = freshCode;
                    else box.otpCode = freshCode;
                    box.runningOtp = freshCode;
                    recordOtpInBox(box, freshCode, { used: false, source: curTask === 'del_num' ? '2nd OTP' : '1st OTP' });
                    saveMailboxState(box);
                    scheduleRender();
                    await fillOtpFromBadgeOrList(freshCode, true);
                    return;
                }
                const isLiveFallback = (c) => Boolean(c && !rej.includes(c) && !ignoreList.includes(c));
                const fallbackRunning = isLiveFallback(box.runningOtp)
                    ? box.runningOtp
                    : ((Array.isArray(box.otpHistory) ? box.otpHistory : []).find((h) => h && !h.rejected && !h.used && isLiveFallback(h.code))?.code || '');
                if (fallbackRunning) {
                    await fillOtpFromBadgeOrList(fallbackRunning, false);
                } else {
                    const hasUsedOnly = (Array.isArray(box.otpHistory) ? box.otpHistory : []).some((h) => h && h.used);
                    setTopBanner(hasUsedOnly
                        ? ('⏳ এখনো নতুন (২য়) OTP আসেনি — একটু পর চাপুন (' + (box.lastInboxDebug || 'inbox') + ')')
                        : ('📭 ' + (box.lastInboxDebug || 'এখনো নতুন OTP আসেনি — একটু পর চাপুন')));
                }
            } catch (err) {
                setTopBanner('⚠ OTP Check: ' + (err?.message || 'error'));
            }
        };

        // Top 3 Action Buttons (Instant 1-Tap)
        document.getElementById('os-top-del').onclick = () => toggleTopButton('del_num');
        document.getElementById('os-top-move').onclick = () => toggleTopButton('move');
        document.getElementById('os-top-email').onclick = () => toggleTopButton('email');

        // Movable Bottom Hub buttons (TG Quick-Paste / OTP / Mail / Start / Next + Running Mail Strip + OTP List Popup)
        const tgPopText = document.getElementById('ostad-tg-pop-text');
        const tgPopName = document.getElementById('ostad-tg-pop-name');
        const tgPopUser = document.getElementById('ostad-tg-pop-user');

        const syncTgAllFields = (rawVal, autoNotify = false) => {
            setStore(STORAGE_KEYS.TG_RAW, rawVal);
            if (tgTextBox && tgTextBox.value !== rawVal) tgTextBox.value = rawVal;
            if (tgPopText && tgPopText.value !== rawVal) tgPopText.value = rawVal;
            const { name, user } = extractTelegramFields(rawVal);
            let hit = false;
            if (name) {
                setStore(STORAGE_KEYS.TG_NAME, name);
                if (tgNameInp) tgNameInp.value = name;
                if (tgPopName) tgPopName.value = name;
                hit = true;
            }
            if (user) {
                setStore(STORAGE_KEYS.TG_USER, user);
                if (tgUserInp) tgUserInp.value = user;
                if (tgPopUser) tgPopUser.value = user;
                hit = true;
            }
            if (hit && tgExtractedBox) tgExtractedBox.style.display = 'block';
            if (autoNotify && hit) setTopBanner('✈️ Auto-Extracted: ' + (user || name));
            scheduleRender();
            return hit;
        };

        document.getElementById('ostad-mini-tg').onclick = () => {
            tgPopOpen = !tgPopOpen;
            if (tgPopOpen) otpListOpen = false;
            scheduleRender();
            if (tgPopOpen && tgPopText) setTimeout(() => tgPopText.focus(), 40);
        };
        document.getElementById('os-tg-pop-close').onclick = () => {
            tgPopOpen = false;
            scheduleRender();
        };
        document.getElementById('os-tg-pop-clear').onclick = () => {
            clearTelegramData(true);
            if (tgPopText) tgPopText.value = '';
            if (tgPopName) tgPopName.value = '';
            if (tgPopUser) tgPopUser.value = '';
            if (tgPopText) tgPopText.focus();
            setTopBanner('🧹 Telegram cleared');
            scheduleRender();
        };
        if (tgPopText) {
            tgPopText.oninput = () => syncTgAllFields(tgPopText.value, true);
            tgPopText.addEventListener('paste', () => setTimeout(() => syncTgAllFields(tgPopText.value, true), 15));
        }
        if (tgPopName) {
            tgPopName.oninput = () => {
                const v = cleanZeroWidth(tgPopName.value);
                setStore(STORAGE_KEYS.TG_NAME, v);
                if (tgNameInp) tgNameInp.value = v;
                scheduleRender();
            };
        }
        if (tgPopUser) {
            tgPopUser.oninput = () => {
                const v = cleanZeroWidth(tgPopUser.value).replace(/^@+/, '');
                setStore(STORAGE_KEYS.TG_USER, v);
                if (tgUserInp) tgUserInp.value = v;
                scheduleRender();
            };
        }

        document.getElementById('ostad-mini-otp').onclick = handleManualCheckOtpOnce;
        document.getElementById('ostad-mini-mail').onclick = handleManualGenerateEmail;
        document.getElementById('ostad-mini-start').onclick = triggerStartOrPause;
        document.getElementById('ostad-mini-next').onclick = triggerPassNext;
        makeDraggable(bottomHub, bottomHub, STORAGE_KEYS.UI_START_POS);

        document.getElementById('ostad-mail-addr').onclick = () => {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            if (box?.email) copyTextSafe(box.email, '📋 Copied: ' + box.email);
        };
        document.getElementById('ostad-mail-otp-badge').onclick = () => {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            const rej = Array.isArray(box?.rejectedOtps) ? box.rejectedOtps : [];
            const used = Array.isArray(box?.usedOtps) ? box.usedOtps : [];
            const code = box?.runningOtp && !rej.includes(box.runningOtp) && !used.includes(box.runningOtp) ? box.runningOtp : '';
            if (code) fillOtpFromBadgeOrList(code, false);
            else handleManualCheckOtpOnce();
        };
        document.getElementById('os-mp-copy').onclick = () => {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            if (box?.email) copyTextSafe(box.email, '📋 Copied: ' + box.email);
        };
        document.getElementById('os-mp-new').onclick = handleManualGenerateEmail;
        document.getElementById('os-mp-list').onclick = () => {
            otpListOpen = !otpListOpen;
            if (otpListOpen) tgPopOpen = false;
            scheduleRender();
        };
        document.getElementById('os-otp-pop-close').onclick = () => {
            otpListOpen = false;
            scheduleRender();
        };
        document.getElementById('os-otp-pop-refresh').onclick = handleManualCheckOtpOnce;
        document.getElementById('os-otp-pop-items').onclick = (e) => {
            const row = e.target && e.target.closest('[data-otp-code]');
            if (!row) return;
            const code = row.getAttribute('data-otp-code');
            if (code) fillOtpFromBadgeOrList(code, false);
        };
        document.getElementById('os-mp-close').onclick = () => {
            mailPillDismissed = true;
            otpListOpen = false;
            scheduleRender();
        };
        document.getElementById('os-set-genmail-btn').onclick = handleManualGenerateEmail;
        document.getElementById('os-set-copymail-btn').onclick = () => {
            const box = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
            if (box?.email) copyTextSafe(box.email, '📋 Copied: ' + box.email);
            else setTopBanner('⚠ আগে 🎲 Gen চাপুন');
        };

        const openModal = () => {
            modalOpenedAt = Date.now();
            overlay.classList.add('os-open');
            setStore(STORAGE_KEYS.MODAL_OPEN, 'true');
            lastRenderSig = '';
            scheduleRender();
        };
        const closeModal = () => {
            overlay.classList.remove('os-open');
            setStore(STORAGE_KEYS.MODAL_OPEN, 'false');
        };

        makeDraggable(setFab, setFab, STORAGE_KEYS.UI_SET_POS, openModal);
        const modeFab = document.getElementById('ostad-mode-fab');
        const waitFabBtn = document.getElementById('os-fab-wait');
        const robotFabBtn = document.getElementById('os-fab-robot');
        const onOffFabBtn = document.getElementById('os-fab-onoff');
        if (modeFab && robotFabBtn) {
            makeDraggable(modeFab, robotFabBtn, STORAGE_KEYS.UI_MODE_POS, openModal);
        }
        if (waitFabBtn) {
            waitFabBtn.onclick = () => {
                const next = getStore(STORAGE_KEYS.WAIT_MODE, 'wait') === 'wait' ? 'auto' : 'wait';
                setStore(STORAGE_KEYS.WAIT_MODE, next);
                setTopBanner(next === 'wait' ? '⏸ WAIT Mode ON (Name/User-এ অপেক্ষা করবে)' : '⚡ AUTO Mode ON');
                scheduleRender();
            };
        }
        if (onOffFabBtn) {
            onOffFabBtn.onclick = triggerStartOrPause;
        }
        closeBtn.onclick = closeModal;
        overlay.onclick = (e) => {
            if (e.target === overlay && Date.now() - modalOpenedAt > 450) closeModal();
        };

        // Hydrate inputs
        const currentQueue = sanitizeQueue(getJSON(STORAGE_KEYS.QUEUE, []));
        const savedRaw = currentQueue.length
            ? currentQueue.map((q) => q.id).join('\n')
            : getStore(STORAGE_KEYS.RAW_EMAILS, '');
        if (savedRaw) emailBox.value = savedRaw;

        const syncProviderFields = () => {
            const pv = provSel.value;
            cxTokInp.style.display = pv === 'mailcx' ? 'block' : 'none';
            customApiBox.style.display = pv === 'custom' ? 'block' : 'none';
        };

        passBox.value = getActivePassword();
        chkEmail.checked = getStore(STORAGE_KEYS.CHK_EMAIL, 'false') === 'true';
        chkDel.checked = getStore(STORAGE_KEYS.CHK_DEL_NUM, 'false') === 'true';
        chkMove.checked = getStore(STORAGE_KEYS.CHK_MOVE, 'false') === 'true';
        chkManualOtp.checked = isManualOtpMode();
        provSel.value = getProvider();
        cxTokInp.value = getStore(STORAGE_KEYS.MAIL_CX_TOKEN, '');
        customCreateInp.value = getStore(STORAGE_KEYS.CUSTOM_CREATE_URL, '');
        customInboxInp.value = getStore(STORAGE_KEYS.CUSTOM_INBOX_URL, '');
        customAuthInp.value = getStore(STORAGE_KEYS.CUSTOM_AUTH, '');
        syncProviderFields();

        const sTgRaw = getStore(STORAGE_KEYS.TG_RAW, '');
        const sTgName = getStore(STORAGE_KEYS.TG_NAME, '');
        const sTgUser = getStore(STORAGE_KEYS.TG_USER, '');
        if (sTgRaw) {
            tgTextBox.value = sTgRaw;
            if (tgPopText) tgPopText.value = sTgRaw;
        }
        if (sTgName) {
            tgNameInp.value = sTgName;
            if (tgPopName) tgPopName.value = sTgName;
        }
        if (sTgUser) {
            tgUserInp.value = sTgUser;
            if (tgPopUser) tgPopUser.value = sTgUser;
        }
        if (sTgName || sTgUser) tgExtractedBox.style.display = 'block';

        chkEmail.onchange = () => setStore(STORAGE_KEYS.CHK_EMAIL, chkEmail.checked ? 'true' : 'false');
        chkDel.onchange = () => setStore(STORAGE_KEYS.CHK_DEL_NUM, chkDel.checked ? 'true' : 'false');
        chkMove.onchange = () => setStore(STORAGE_KEYS.CHK_MOVE, chkMove.checked ? 'true' : 'false');
        chkManualOtp.onchange = () => setStore(STORAGE_KEYS.MANUAL_OTP, chkManualOtp.checked ? 'true' : 'false');
        provSel.onchange = () => {
            setStore(STORAGE_KEYS.MAIL_PROVIDER, provSel.value);
            syncProviderFields();
        };
        cxTokInp.oninput = () => setStore(STORAGE_KEYS.MAIL_CX_TOKEN, cxTokInp.value.trim());
        customCreateInp.oninput = () => setStore(STORAGE_KEYS.CUSTOM_CREATE_URL, customCreateInp.value.trim());
        customInboxInp.oninput = () => setStore(STORAGE_KEYS.CUSTOM_INBOX_URL, customInboxInp.value.trim());
        customAuthInp.oninput = () => setStore(STORAGE_KEYS.CUSTOM_AUTH, customAuthInp.value.trim());

        const applyChainPreset = (e, d, m, label) => {
            chkEmail.checked = e;
            chkDel.checked = d;
            chkMove.checked = m;
            setStore(STORAGE_KEYS.CHK_EMAIL, e ? 'true' : 'false');
            setStore(STORAGE_KEYS.CHK_DEL_NUM, d ? 'true' : 'false');
            setStore(STORAGE_KEYS.CHK_MOVE, m ? 'true' : 'false');
            setTopBanner(label);
            scheduleRender();
        };
        document.getElementById('os-preset-auto').onclick = () => applyChainPreset(false, false, false, '⚡ Mode: Auto Login');
        document.getElementById('os-preset-pro').onclick = () => applyChainPreset(true, false, true, '💎 Mode: Pro (Email + Move)');
        document.getElementById('os-preset-promax').onclick = () => applyChainPreset(true, true, true, '👑 Mode: Pro Max (Email + Del + Move)');
        document.getElementById('os-preset-fp').onclick = () => {
            if (window.OstadNative && typeof window.OstadNative.rotateAndClearToLogin === 'function') {
                setTopBanner('🔄 Changing FP & Clearing WebView Data...');
                window.OstadNative.rotateAndClearToLogin();
            } else {
                setTopBanner('🔄 Opening Login / Logout...');
                window.location.replace('https://www.instagram.com/accounts/logout/');
            }
        };

        document.getElementById('os-sheet-undo-btn').onclick = () => {
            const lines = getJSON(STORAGE_KEYS.SHEET_LINES, []);
            if (!lines.length) { setTopBanner('⚠ Sheet empty'); return; }
            const removed = lines.pop();
            setJSON(STORAGE_KEYS.SHEET_LINES, lines);
            setTopBanner('↩ Undo Sheet: @' + (removed?.user || 'row'));
            scheduleRender();
        };
        document.getElementById('os-sheet-copy-btn').onclick = () => {
            const lines = getJSON(STORAGE_KEYS.SHEET_LINES, []);
            if (!lines.length) { setTopBanner('⚠ No Sheet Lines yet'); return; }
            const tsv = lines.map((r) => [r.user || '', r.pass || '', r.cookie || ''].join('\t')).join('\n');
            copyTextSafe(tsv, '📊 Copied ' + lines.length + ' Sheet Line(s) (A|B|C)');
        };
        document.getElementById('os-sheet-clear-btn').onclick = () => {
            setJSON(STORAGE_KEYS.SHEET_LINES, []);
            scheduleRender();
            setTopBanner('🗑 Sheet Lines cleared');
        };

        document.getElementById('os-cookie-grab-btn').onclick = async () => {
            const entry = await captureInstagramCookies();
            if (entry) {
                setTopBanner(entry.hasSessionId ? ('🍪 Full Cookie grabbed: @' + entry.username) : ('🍪 Partial cookie saved'));
            } else {
                setTopBanner('⚠ No cookies found on this page');
            }
        };
        document.getElementById('os-cookie-copyall-btn').onclick = () => {
            const list = getJSON(STORAGE_KEYS.SAVED_COOKIES, []);
            if (!list.length) { setTopBanner('⚠ No saved cookies yet'); return; }
            const txt = list.map((c) => c.username + ' | ' + c.cookies).join('\n');
            copyTextSafe(txt, '📋 All Cookies (' + list.length + ') copied');
        };
        document.getElementById('os-cookie-clear-btn').onclick = () => {
            setJSON(STORAGE_KEYS.SAVED_COOKIES, []);
            scheduleRender();
            setTopBanner('🗑 Cookie Vault cleared');
        };
        document.getElementById('os-cookie-list').onclick = (e) => {
            const btn = e.target && e.target.closest('button[data-ck-act]');
            if (!btn) return;
            const act = btn.getAttribute('data-ck-act');
            const idx = Number(btn.getAttribute('data-ck-idx'));
            const list = getJSON(STORAGE_KEYS.SAVED_COOKIES, []);
            const item = list[idx];
            if (!item) return;
            if (act === 'user') copyTextSafe(item.username, '📋 Copied user: @' + item.username);
            else if (act === 'cookie') copyTextSafe(item.cookies, '🍪 Copied cookies for @' + item.username);
        };

        emailBox.oninput = () => {
            setStore(STORAGE_KEYS.RAW_EMAILS, emailBox.value);
            const lines = Array.from(new Set(emailBox.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)));
            const processed = new Set(getJSON(STORAGE_KEYS.PROCESSED_SET, []));
            const fresh = lines.filter((id) => !processed.has(id));
            const newQ = sanitizeQueue(fresh.map((id) => ({ id, status: 'pending' })));
            setJSON(STORAGE_KEYS.QUEUE, newQ);
            setJSON(STORAGE_KEYS.ORIGINAL_LIST, newQ.map((q) => q.id));
            scheduleRender();
        };
        tgTextBox.oninput = () => syncTgAllFields(tgTextBox.value, false);
        tgTextBox.addEventListener('paste', () => setTimeout(() => syncTgAllFields(tgTextBox.value, true), 15));
        passBox.oninput = () => setStore(STORAGE_KEYS.PASSWORD, passBox.value.trim() || DEFAULT_PASSWORD);
        tgNameInp.oninput = () => {
            const v = cleanZeroWidth(tgNameInp.value);
            setStore(STORAGE_KEYS.TG_NAME, v);
            if (tgPopName) tgPopName.value = v;
        };
        tgUserInp.oninput = () => {
            const v = cleanZeroWidth(tgUserInp.value).replace(/^@+/, '');
            setStore(STORAGE_KEYS.TG_USER, v);
            if (tgPopUser) tgPopUser.value = v;
        };

        document.getElementById('ostad-ig-tg-clear-btn').onclick = () => {
            clearTelegramData(true);
            if (tgPopText) tgPopText.value = '';
            if (tgPopName) tgPopName.value = '';
            if (tgPopUser) tgPopUser.value = '';
            tgTextBox.focus();
            setTopBanner('🧹 Telegram cleared');
            scheduleRender();
        };

        document.getElementById('ostad-ig-tg-edit-btn').onclick = () => {
            const raw = tgTextBox.value;
            if (!raw.trim()) { setTopBanner('⚠ TG text empty'); return; }
            if (syncTgAllFields(raw, false)) {
                setTopBanner('✓ TG extracted — Click Start');
            } else {
                setTopBanner("⚠ 'Full name:' / 'Login:' not found");
            }
        };

        document.getElementById('ostad-ig-save-start-btn').onclick = triggerStartOrPause;
        document.getElementById('ostad-ig-next-btn').onclick = triggerPassNext;

        document.getElementById('ostad-ig-copy-report-btn').onclick = async () => {
            const succ = getJSON(STORAGE_KEYS.SUCCESS_LOG, []);
            const hum = getJSON(STORAGE_KEYS.HUMAN_LOG, []);
            const skip = getJSON(STORAGE_KEYS.SKIPPED_LOG, []);
            const rem = sanitizeQueue(getJSON(STORAGE_KEYS.QUEUE, [])).map((q) => q.id);

            const report = [
                '✓ Success (' + succ.length + '):',
                succ.length ? succ.join('\n') : 'None',
                '',
                '⚡ Human (' + hum.length + '):',
                hum.length ? hum.join('\n') : 'None',
                '',
                '✕ Skipped (' + skip.length + '):',
                skip.length ? skip.join('\n') : 'None',
                '',
                '⏳ Remaining (' + rem.length + '):',
                rem.length ? rem.join('\n') : 'None'
            ].join('\n');

            try {
                await navigator.clipboard.writeText(report);
                setTopBanner('📋 Report copied');
            } catch (e) {
                const ta = document.createElement('textarea');
                ta.value = report;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
                setTopBanner('📋 Report copied');
            }
        };

        document.getElementById('ostad-ig-reset-btn').onclick = () => {
            Object.values(STORAGE_KEYS).forEach((k) => {
                try { localStorage.removeItem(k); } catch (e) {}
            });
            gmSnapshotCache = {};
            if (typeof GM_setValue === 'function') {
                try { GM_setValue(GM_LEDGER_KEY, ''); } catch (e) {}
            }
            window.name = '';
            setStore(STORAGE_KEYS.PASSWORD, DEFAULT_PASSWORD);
            setStore(STORAGE_KEYS.MANUAL_OTP, 'false');
            emailBox.value = '';
            clearTelegramData(true);
            if (tgPopText) tgPopText.value = '';
            if (tgPopName) tgPopName.value = '';
            if (tgPopUser) tgPopUser.value = '';
            passBox.value = DEFAULT_PASSWORD;
            chkEmail.checked = chkDel.checked = chkMove.checked = false;
            chkManualOtp.checked = isManualOtpMode();
            termsClickTimestamp = 0;
            otpListOpen = false;
            tgPopOpen = false;
            mailPillDismissed = false;
            lastRenderSig = '';
            setTopBanner('🗑 All reset');
            scheduleRender();
        };
    }

    function renderUIState() {
        const queue = sanitizeQueue(getJSON(STORAGE_KEYS.QUEUE, []));
        const origList = getJSON(STORAGE_KEYS.ORIGINAL_LIST, []);
        const successLogs = getJSON(STORAGE_KEYS.SUCCESS_LOG, []);
        const skippedLogs = getJSON(STORAGE_KEYS.SKIPPED_LOG, []);
        const humanLogs = getJSON(STORAGE_KEYS.HUMAN_LOG, []);
        const isRunning = getStore(STORAGE_KEYS.IS_RUNNING, 'false') === 'true';
        const isHolding = getStore(STORAGE_KEYS.HOLD_NEXT, 'false') === 'true';
        const taskMode = getStore(STORAGE_KEYS.TASK_MODE, '');
        const activeBox = getJSON(STORAGE_KEYS.ACTIVE_MAILBOX, null);
        const savedCookies = getJSON(STORAGE_KEYS.SAVED_COOKIES, []);
        const sheetLines = getJSON(STORAGE_KEYS.SHEET_LINES, []);
        const waitMode = getStore(STORAGE_KEYS.WAIT_MODE, 'wait');
        const chkE = getStore(STORAGE_KEYS.CHK_EMAIL, 'false') === 'true';
        const chkD = getStore(STORAGE_KEYS.CHK_DEL_NUM, 'false') === 'true';
        const chkM = getStore(STORAGE_KEYS.CHK_MOVE, 'false') === 'true';
        const tgUserVal = (getStore(STORAGE_KEYS.TG_USER, '') || '').trim();
        const tgNameVal = (getStore(STORAGE_KEYS.TG_NAME, '') || '').trim();

        const otpHistory = Array.isArray(activeBox?.otpHistory) ? activeBox.otpHistory : [];
        const rejectedSet = new Set(Array.isArray(activeBox?.rejectedOtps) ? activeBox.rejectedOtps : []);
        const usedSet = new Set(Array.isArray(activeBox?.usedOtps) ? activeBox.usedOtps : []);
        const runningOtp = activeBox?.runningOtp && !rejectedSet.has(activeBox.runningOtp) && !usedSet.has(activeBox.runningOtp)
            ? activeBox.runningOtp
            : (otpHistory.find((o) => o && !o.rejected && !o.used && !usedSet.has(o.code))?.code || '');

        const sig = JSON.stringify([
            queue.map((q) => q.id), origList.length, successLogs, skippedLogs, humanLogs,
            isRunning, isHolding, taskMode, waitMode, chkE, chkD, chkM,
            activeBox?.email || '', runningOtp,
            otpHistory.map((o) => [o.code, o.used, o.rejected, o.source]),
            mailPillDismissed, otpListOpen, tgPopOpen, tgUserVal, tgNameVal,
            savedCookies.length, savedCookies[0]?.username || '',
            sheetLines.length, sheetLines[sheetLines.length - 1]?.user || ''
        ]);
        if (sig === lastRenderSig) return;
        lastRenderSig = sig;

        const waitFabBtn = document.getElementById('os-fab-wait');
        const onOffFabBtn = document.getElementById('os-fab-onoff');
        if (waitFabBtn) {
            waitFabBtn.textContent = waitMode === 'wait' ? 'WAIT' : 'AUTO';
            waitFabBtn.className = 'os-mfab-pill ' + (waitMode === 'wait' ? 'os-mfab-wait' : 'os-mfab-auto');
        }
        if (onOffFabBtn) {
            onOffFabBtn.textContent = isRunning ? 'ON' : 'OFF';
            onOffFabBtn.className = 'os-mfab-pill ' + (isRunning ? 'os-mfab-on' : 'os-mfab-off');
        }
        const presetAuto = document.getElementById('os-preset-auto');
        const presetPro = document.getElementById('os-preset-pro');
        const presetProMax = document.getElementById('os-preset-promax');
        if (presetAuto) presetAuto.classList.toggle('is-active', !chkE && !chkD && !chkM);
        if (presetPro) presetPro.classList.toggle('is-active', chkE && !chkD && chkM);
        if (presetProMax) presetProMax.classList.toggle('is-active', chkE && chkD && chkM);

        // Update Quick TG Popup & Dock Button
        const tgPop = document.getElementById('ostad-tg-pop');
        const miniTgBtn = document.getElementById('ostad-mini-tg');
        if (tgPop) tgPop.classList.toggle('is-open', Boolean(tgPopOpen));
        if (miniTgBtn) {
            miniTgBtn.classList.toggle('has-tg', Boolean(tgUserVal));
            miniTgBtn.textContent = tgUserVal ? ('✈️ ' + tgUserVal.slice(0, 7)) : '✈️ TG';
        }
        const tgPopName = document.getElementById('ostad-tg-pop-name');
        const tgPopUser = document.getElementById('ostad-tg-pop-user');
        if (tgPopName && document.activeElement !== tgPopName) tgPopName.value = tgNameVal;
        if (tgPopUser && document.activeElement !== tgPopUser) tgPopUser.value = tgUserVal;

        // Update Running Mail Strip, Running OTP Badge, Backup OTP Button & OTP History List Popup
        const mailStrip = document.getElementById('ostad-mail-strip');
        const mailAddrEl = document.getElementById('ostad-mail-addr');
        const otpBadge = document.getElementById('ostad-mail-otp-badge');
        const mpListBtn = document.getElementById('os-mp-list');
        const miniOtpBtn = document.getElementById('ostad-mini-otp');
        const otpPop = document.getElementById('ostad-otp-list-pop');
        const otpPopTitle = document.getElementById('os-otp-pop-title');
        const otpPopItems = document.getElementById('os-otp-pop-items');
        const setMailDisp = document.getElementById('os-gen-email-display');

        if (setMailDisp) setMailDisp.value = activeBox?.email || '';
        if (mailStrip && mailAddrEl) {
            if (activeBox && activeBox.email && !mailPillDismissed) {
                mailAddrEl.textContent = '📧 ' + activeBox.email;
                mailStrip.classList.add('is-visible');
            } else {
                mailStrip.classList.remove('is-visible');
            }
        }
        if (otpBadge) {
            otpBadge.textContent = runningOtp ? ('🔑 ' + runningOtp) : '⏳ OTP';
            otpBadge.classList.toggle('has-otp', Boolean(runningOtp));
        }
        if (mpListBtn) {
            mpListBtn.textContent = '📜 ' + otpHistory.length;
        }
        if (miniOtpBtn) {
            miniOtpBtn.textContent = runningOtp ? ('🔑 OTP: ' + runningOtp) : '📥 OTP';
            miniOtpBtn.classList.toggle('has-otp', Boolean(runningOtp));
        }
        if (otpPop && otpPopItems) {
            otpPop.classList.toggle('is-open', Boolean(otpListOpen && activeBox && activeBox.email));
            if (otpPopTitle) otpPopTitle.textContent = '🔑 ' + (activeBox?.email || 'Running Mail');
            if (!otpHistory.length) {
                const dbg = activeBox?.lastInboxDebug ? ('<div style="font-size:9px;color:#475569;margin-top:2px;">' + escHtml(activeBox.lastInboxDebug) + '</div>') : '';
                otpPopItems.innerHTML = '<div style="font-size:10px;color:#64748b;text-align:center;padding:6px;">এই রানিং মেইলে এখনো OTP আসেনি' + dbg + '</div>';
            } else {
                otpPopItems.innerHTML = otpHistory.map((item) => {
                    const isBad = Boolean(item.rejected || rejectedSet.has(item.code));
                    const isLive = !isBad && item.code === runningOtp;
                    const badge = isBad
                        ? '<span style="color:#b91c1c;font-weight:800;">✕ Bad</span>'
                        : (item.used
                            ? '<span style="color:#475569;font-weight:800;">✓ Used</span>'
                            : '<span style="color:#059669;font-weight:800;">● Live</span>');
                    return '<div class="os-otp-item ' + (isBad ? 'is-bad' : (isLive ? 'is-live' : '')) + '" data-otp-code="' + escHtml(item.code) + '">' +
                        '<span style="font-family:monospace;font-weight:900;font-size:11px;color:#0f172a;">' + escHtml(item.code) + '</span>' +
                        '<span style="color:#64748b;font-size:9px;">' + escHtml(item.source || '') + ' · ' + escHtml(item.receivedAt || '') + '</span>' +
                        badge +
                    '</div>';
                }).join('');
            }
        }

        // Keep bottom hub & Settings gear permanently anchored inside visible viewport
        keepBottomControlsInViewport();

        // Update Top 3 Buttons active glow & text
        const bDel = document.getElementById('os-top-del');
        const bMove = document.getElementById('os-top-move');
        const bEmail = document.getElementById('os-top-email');
        if (bDel) {
            bDel.classList.toggle('is-on', taskMode === 'del_num');
            bDel.textContent = taskMode === 'del_num' ? '📱 Deleting...' : '📱 Del Num';
        }
        if (bMove) {
            bMove.classList.toggle('is-on', taskMode === 'move');
            bMove.textContent = taskMode === 'move' ? '🔄 Moving...' : '🔄 Move Acc';
        }
        if (bEmail) {
            bEmail.classList.toggle('is-on', taskMode === 'email');
            bEmail.textContent = taskMode === 'email' ? '📧 Adding...' : '📧 Add Email';
        }

        const passBox = document.getElementById('ostad-ig-password');
        if (passBox && document.activeElement !== passBox) passBox.value = getActivePassword();

        const startBtn = document.getElementById('ostad-ig-save-start-btn');
        const miniStart = document.getElementById('ostad-mini-start');
        let startLabel = '🚀 Start';
        if (isHolding && queue.length > 0) startLabel = '▶ Start (' + queue[0].id.slice(-8) + ')';
        else if (isRunning) startLabel = '⏸ Pause';
        else if (queue.length > 0) startLabel = '🚀 Start (' + queue[0].id.slice(-6) + ')';
        if (startBtn) startBtn.textContent = startLabel;
        if (miniStart) miniStart.textContent = startLabel;

        const totalCount = Math.max(origList.length, queue.length + successLogs.length + humanLogs.length + skippedLogs.length);
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = String(v); };
        setTxt('ostad-ig-progress-txt', queue.length);
        setTxt('ostad-ig-tot-count', totalCount);
        setTxt('ostad-ig-ok-count', successLogs.length);
        setTxt('ostad-ig-human-count', humanLogs.length);
        setTxt('ostad-ig-sk-count', skippedLogs.length);

        const qList = document.getElementById('ostad-ig-queue-list');
        if (qList) {
            qList.innerHTML = '';
            if (!queue.length) {
                qList.innerHTML = '<div style="font-size:10px;color:#64748b;text-align:center;padding:4px;">No numbers in queue</div>';
            } else {
                queue.forEach((item, i) => {
                    const row = document.createElement('div');
                    const isFirst = i === 0 || item.status === 'active';
                    row.className = 'ostad-q-row' + (isFirst ? ' is-active-row' : '');
                    row.innerHTML = '<span>' + (i + 1) + '. ' + escHtml(item.id) + '</span><span>' + (isFirst ? '● Active' : '○ Wait') + '</span>';
                    qList.appendChild(row);
                });
            }
        }

        const succList = document.getElementById('ostad-ig-success-list');
        if (succList) {
            if (!successLogs.length && !skippedLogs.length && !humanLogs.length) {
                succList.style.display = 'none';
                succList.innerHTML = '';
            } else {
                succList.style.display = 'flex';
                succList.innerHTML = '';
                successLogs.forEach((n) => {
                    const r = document.createElement('div');
                    r.className = 'ostad-succ-row';
                    r.innerHTML = '<span>' + escHtml(n) + '</span><span>✓</span>';
                    succList.appendChild(r);
                });
                humanLogs.forEach((n) => {
                    const r = document.createElement('div');
                    r.className = 'ostad-human-row';
                    r.innerHTML = '<span>' + escHtml(n) + '</span><span>⚡ Human</span>';
                    succList.appendChild(r);
                });
                skippedLogs.forEach((n) => {
                    if (humanLogs.includes(n) || successLogs.includes(n)) return;
                    const r = document.createElement('div');
                    r.className = 'ostad-skip-row';
                    r.innerHTML = '<span>' + escHtml(n) + '</span><span>✕</span>';
                    succList.appendChild(r);
                });
            }
        }

        // Render Sheet Lines (A: User | B: Pass | C: Cookie)
        setTxt('os-sheet-count', sheetLines.length);
        const sheetListEl = document.getElementById('os-sheet-list');
        if (sheetListEl) {
            sheetListEl.innerHTML = '';
            if (!sheetLines.length) {
                sheetListEl.innerHTML = '<div style="font-size:10px;color:#64748b;text-align:center;padding:4px;">Copy Cookies বা অ্যাকাউন্ট শেষ হলে এখানে A|B|C যুক্ত হবে</div>';
            } else {
                sheetLines.slice().reverse().forEach((ln, idx) => {
                    const row = document.createElement('div');
                    row.className = 'ostad-q-row';
                    row.innerHTML =
                        '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font-weight:700;">' +
                        (sheetLines.length - idx) + '. @' + escHtml(ln.user) + ' | ' + escHtml(ln.pass) +
                        '</span><span style="color:#166534;font-size:9px;font-weight:800;">✓ ' + escHtml(ln.ts || '') + '</span>';
                    sheetListEl.appendChild(row);
                });
            }
        }

        // Render Auto Cookie & Username Vault
        setTxt('os-cookie-count', savedCookies.length);
        const cookieHint = document.getElementById('os-cookie-hint');
        if (cookieHint) {
            const hasNative = Boolean(window.OstadNative && typeof window.OstadNative.getFullCookies === 'function');
            const hasGmCookie = (typeof GM_cookie !== 'undefined' && GM_cookie && typeof GM_cookie.list === 'function') ||
                                (typeof GM !== 'undefined' && GM && GM.cookie && typeof GM.cookie.list === 'function');
            cookieHint.textContent = hasNative
                ? '✓ Native CookieManager সক্রিয় (HttpOnly sessionid অটো কপি ও Sheet Line-এ সেভ হবে)'
                : hasGmCookie
                    ? '✓ GM_cookie সক্রিয় (HttpOnly sessionid অটো কপি হবে)'
                    : 'ℹ Via Browser-এ বিল্ট-ইন কুকি কপি অপশন আছে (অটো ভল্ট APK/Tampermonkey-তে)';
        }
        const cookieList = document.getElementById('os-cookie-list');
        if (cookieList) {
            cookieList.innerHTML = '';
            if (!savedCookies.length) {
                cookieList.innerHTML = '<div style="font-size:10px;color:#64748b;text-align:center;padding:4px;">লগইন হলেই ইউজারনেম এখানে সেভ হবে</div>';
            } else {
                savedCookies.forEach((entry, idx) => {
                    const row = document.createElement('div');
                    row.className = 'ostad-q-row';
                    row.style.gap = '4px';
                    const badge = entry.hasSessionId
                        ? '<span style="color:#166534;font-size:9px;font-weight:800;">✓ sessionid</span>'
                        : '<span style="color:#92400e;font-size:9px;font-weight:800;">partial</span>';
                    row.innerHTML =
                        '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font-weight:700;">@' +
                        escHtml(entry.username || 'ig') + ' ' + badge +
                        '</span>' +
                        '<span style="display:flex;gap:3px;flex-shrink:0;">' +
                        '<button type="button" data-ck-act="user" data-ck-idx="' + idx + '" style="border:none;border-radius:5px;padding:2px 5px;font-size:9px;font-weight:800;background:#e0e7ff;color:#312e81;cursor:pointer;">📋 User</button>' +
                        '<button type="button" data-ck-act="cookie" data-ck-idx="' + idx + '" style="border:none;border-radius:5px;padding:2px 5px;font-size:9px;font-weight:800;background:#dcfce7;color:#166534;cursor:pointer;">🍪 Cookie</button>' +
                        '</span>';
                    cookieList.appendChild(row);
                });
            }
        }
    }

    // ==================== MASTER FLOW (DISCIPLINED LINE-BY-LINE EXECUTION) ====================
    async function runMasterFlow() {
        initUI();
        scheduleRender();

        if (isProcessing) return;
        const bodyTxt = document.body ? document.body.innerText : '';

        // PRIORITY 1: If a Top Button or Auto-Chain Task ('email' | 'del_num' | 'move') is active, run ONLY that task!
        const taskMode = getStore(STORAGE_KEYS.TASK_MODE, '');
        if (taskMode === 'email') {
            await runAddEmailTask(bodyTxt);
            return;
        }
        if (taskMode === 'del_num') {
            await runDelNumTask(bodyTxt);
            return;
        }
        if (taskMode === 'move') {
            await runMoveAccTask(bodyTxt);
            return;
        }

        // PRIORITY 2: Classic v18 Instagram Login & Signup Flow
        const isRunning = getStore(STORAGE_KEYS.IS_RUNNING, 'false') === 'true';
        const isHolding = getStore(STORAGE_KEYS.HOLD_NEXT, 'false') === 'true';

        const { userInput: chkUser, passInput: chkPass } = getLoginInputs();
        if (isHolding && chkUser && chkPass && isRunning) {
            setStore(STORAGE_KEYS.HOLD_NEXT, 'false');
            scheduleRender();
        }

        if (!isRunning) return;
        const current = getActiveItem();

        // 1. Human Challenge -> Mark ⚡ Human, remove from queue, and hold
        if (isHumanChallengeText(bodyTxt)) {
            if (current && getStore(STORAGE_KEYS.HUMAN_FLAGGED_FOR_ACTIVE, '') !== current.email) {
                setStore(STORAGE_KEYS.HUMAN_FLAGGED_FOR_ACTIVE, current.email);
                isProcessing = true;
                advanceQueueWithOutcome({
                    outcome: 'human',
                    reason: 'Finished with Human checks',
                    keepHolding: true,
                    pauseAfter: true
                });
                setTimeout(() => { isProcessing = false; }, 500);
            }
            return;
        }

        // 2. Login Success Detection -> Either Auto-Chain Ticked Tasks OR Classic v18 ✓ Success & Hold
        const isHomeFeed =
            bodyTxt.includes('Suggested for you') ||
            (window.location.pathname === '/' &&
                document.querySelector('svg[aria-label="Home"], svg[aria-label="Direct message"], nav'));
        const isSaveLogin =
            bodyTxt.includes('Save your login info') || bodyTxt.includes("We'll save the login info");

        if (isHomeFeed || isSaveLogin) {
            if (!isHolding) {
                let finalUser = current
                    ? current.tgUser || (current.email.includes('@') ? current.email.split('@')[0] : current.email)
                    : 'unknown';
                const m = bodyTxt.match(/for\s+([a-zA-Z0-9._]+)\s+so/);
                if (m && m[1]) finalUser = m[1];
                setStore(STORAGE_KEYS.LAST_SUCCESS_USER, finalUser);
                captureInstagramCookies(finalUser);

                const wantEmail = getStore(STORAGE_KEYS.CHK_EMAIL, 'false') === 'true';
                const wantDel = getStore(STORAGE_KEYS.CHK_DEL_NUM, 'false') === 'true';
                const wantMove = getStore(STORAGE_KEYS.CHK_MOVE, 'false') === 'true';

                if (wantEmail || wantDel || wantMove) {
                    // Start strict sequential Auto-Chain! Keep active queue number intact until final ticked task finishes!
                    clearTelegramData(true);
                    setStore(STORAGE_KEYS.CHAIN_DONE_EMAIL, 'false');
                    setStore(STORAGE_KEYS.CHAIN_DONE_DEL, 'false');
                    setStore(STORAGE_KEYS.CHAIN_DONE_MOVE, 'false');
                    if (wantEmail) startTask('email', true);
                    else if (wantDel) startTask('del_num', true);
                    else if (wantMove) startTask('move', true);
                    return;
                }

                // No checkboxes ticked -> Classic v18 immediate Success + TG clear + Hold
                if (current) recordCompletedAccount(finalUser, current.password || DEFAULT_PASSWORD, current.email);
                clearTelegramData(true);
                advanceQueueWithOutcome({
                    outcome: 'success',
                    reason: 'All numbers finished! 🎉',
                    keepHolding: true,
                    pauseAfter: false
                });
                setStore(STORAGE_KEYS.HOLD_NEXT, 'true');
                scheduleRender();
            }
            setTopBanner('✓ Success — TG cleared, Start for next');
            return;
        }

        if (isHolding) {
            setTopBanner('⏸ Holding — click Start for next');
            return;
        }

        if (!current) {
            setTopBanner('🎉 All numbers completed');
            setStore(STORAGE_KEYS.IS_RUNNING, 'false');
            scheduleRender();
            return;
        }

        // 3. No Instagram profile sheet
        if (isNoInstagramProfileSheet(bodyTxt)) {
            setStore(STORAGE_KEYS.META_SHEET_LOCKED, 'true');
            setTopBanner('Clicking Meta account card...');
            const clickables = Array.from(document.querySelectorAll('div[role="button"], [tabindex="0"], button'));
            let card = clickables.find((el) => {
                if (el.closest('#ostad-ig-root')) return false;
                const t = (el.innerText || '').trim();
                if (!t) return false;
                return (t.includes('@') || t.includes(current.email.substring(0, 5))) &&
                       !t.includes('Find another account') &&
                       !t.includes('Create new account');
            });
            if (!card) {
                const orDiv = Array.from(document.querySelectorAll('div, span')).find(
                    (el) => (el.innerText || '').trim() === 'OR'
                );
                if (orDiv && orDiv.parentElement) {
                    card = orDiv.parentElement.querySelector('div[role="button"], div[tabindex="0"]');
                }
            }
            if (card) executeClick(card, 650);
            return;
        }

        // 4. Find account popup
        if (isFindAccountPopup(bodyTxt)) {
            setStore(STORAGE_KEYS.MAX_LOGIN_CLICKS, '2');
        }

        // 5. Create username (Supports BOTH ✈️ TG Exact Username OR direct paste from floating Telegram with Green ✓ auto-Next!)
        if (bodyTxt.includes('Create a username') || bodyTxt.includes('Choose username')) {
            const userInp =
                document.querySelector('input[name="username"]') ||
                document.querySelector('input[autocomplete="username"]') ||
                document.querySelector('input[aria-label*="Username" i]') ||
                document.querySelector('form input[type="text"]');
            if (!userInp) return;

            const desiredUser = (current.tgUser || '').trim();
            const currentTyped = (userInp.value || '').trim();

            if (desiredUser) {
                if (currentTyped !== desiredUser) {
                    isProcessing = true;
                    setTopBanner('Exact Username: ' + desiredUser);
                    const ok = await instantFill(userInp, desiredUser);
                    if (ok) {
                        setStore(STORAGE_KEYS.LAST_TYPED_USER, desiredUser);
                        setStore(STORAGE_KEYS.LAST_TYPED_TS, String(Date.now()));
                    }
                    isProcessing = false;
                    return;
                }
            } else {
                if (currentTyped.length < 3) {
                    setTopBanner('⏸ WAIT: Username পেস্ট করুন (TG / বক্সে)');
                    return;
                }
            }

            if (hasUsernameErrorNearInput(userInp)) {
                setTopBanner('⚠ Username unavailable — change username');
                return;
            }

            const effectiveUser = desiredUser || currentTyped;
            if (getStore(STORAGE_KEYS.LAST_TYPED_USER, '') !== effectiveUser) {
                setStore(STORAGE_KEYS.LAST_TYPED_USER, effectiveUser);
                setStore(STORAGE_KEYS.LAST_TYPED_TS, String(Date.now()));
            }
            if (!desiredUser && effectiveUser) {
                setStore(STORAGE_KEYS.LAST_SUCCESS_USER, effectiveUser);
            }

            const nextBtn = findButtonByText(['Next', 'Continue']);
            if (!nextBtn) return;

            const ready = isUsernameAvailableAndReady(userInp, nextBtn);
            if (!ready) { setTopBanner('Checking ✓ for ' + effectiveUser + '...'); return; }

            if ((userInp.value || '').trim() !== effectiveUser) return;

            const lastClick = getNum(STORAGE_KEYS.LAST_USER_NEXT_CLICK_TS, 0);
            if (lastClick && Date.now() - lastClick < CONFIG.SAME_USER_CLICK_GUARD_MS) return;

            setStore(STORAGE_KEYS.LAST_USER_NEXT_CLICK_TS, String(Date.now()));
            setTopBanner('✓ Username OK (' + effectiveUser + ') → Next');
            executeClick(nextBtn, 320);
            return;
        }

        // 6. What's your name? (WAIT pauses if empty so user can paste from Telegram; AUTO or filled proceeds)
        if (
            bodyTxt.includes("What's your name?") ||
            bodyTxt.includes('Whats your name') ||
            bodyTxt.includes('Add your name') ||
            bodyTxt.includes('Full name')
        ) {
            const nameInp = findFullNameInput();
            if (nameInp && current.tgName && nameInp.value.trim() !== current.tgName) {
                isProcessing = true;
                setTopBanner('Instant Full Name: ' + current.tgName);
                await instantFill(nameInp, current.tgName);
                isProcessing = false;
                return;
            }
            if (nameInp && !current.tgName && !nameInp.value.trim() && getStore(STORAGE_KEYS.WAIT_MODE, 'wait') === 'wait') {
                setTopBanner('⏸ WAIT: Full Name পেস্ট করুন (বা AUTO চাপুন)');
                return;
            }
            const nextBtn = findButtonByText(['Next', 'Continue']);
            const lastNameClick = getNum(STORAGE_KEYS.LAST_NAME_NEXT_CLICK_TS, 0);
            if (nextBtn && (!lastNameClick || Date.now() - lastNameClick > CONFIG.SAME_USER_CLICK_GUARD_MS)) {
                setStore(STORAGE_KEYS.LAST_NAME_NEXT_CLICK_TS, String(Date.now()));
                setTopBanner('Full Name OK — Next');
                executeClick(nextBtn, 480);
                return;
            }
        }

        // 7. Agree terms
        if (bodyTxt.includes('Agree to Instagram') || bodyTxt.includes('I agree')) {
            const agreeBtn = findButtonByText(['I agree']);
            if (agreeBtn) {
                if (!termsClickTimestamp) {
                    termsClickTimestamp = Date.now();
                    setTopBanner("Clicking 'I agree'...");
                    executeClick(agreeBtn, 450);
                    return;
                } else if (Date.now() - termsClickTimestamp > CONFIG.TERMS_TIMEOUT_MS) {
                    setTopBanner('Terms timeout — reloading');
                    termsClickTimestamp = 0;
                    window.location.reload();
                    return;
                }
            }
        } else {
            termsClickTimestamp = 0;
        }

        // 8. Finish profile
        if (bodyTxt.includes('Finish creating your Instagram profile') || bodyTxt.includes('Allow and create')) {
            const allowBtn = findButtonByText(['Allow and create']);
            if (allowBtn) { setTopBanner("'Allow and create'..."); executeClick(allowBtn, 650); return; }
        }

        // 9. Login (Instant Number + Instant Password + immediate Log in click)
        const { userInput, passInput } = getLoginInputs();
        if (userInput && passInput) {
            if (getStore(STORAGE_KEYS.META_SHEET_LOCKED, 'false') === 'true') return;

            const needUser = userInput.value.trim() !== current.email;
            const needPass = passInput.value !== current.password;

            if (needUser || needPass) {
                isProcessing = true;
                setTopBanner('Instant Fill: ' + current.email);
                if (needUser) await instantFill(userInput, current.email);
                if (needPass) await instantFill(passInput, current.password);
                isProcessing = false;
                return;
            }

            const clicksDone = getNum(STORAGE_KEYS.LOGIN_CLICKS, 0);
            const maxClicks = getNum(STORAGE_KEYS.MAX_LOGIN_CLICKS, 1);
            const lastClickTs = getNum(STORAGE_KEYS.LAST_LOGIN_CLICK_TS, 0);

            if (!needUser && !needPass && clicksDone < maxClicks) {
                const loginBtn =
                    document.querySelector('button[type="submit"]') ||
                    findButtonByText(['Log in', 'Log In']);
                if (loginBtn && (!lastClickTs || Date.now() - lastClickTs > CONFIG.LOGIN_CLICK_COOLDOWN_MS)) {
                    const next = clicksDone + 1;
                    setStore(STORAGE_KEYS.LOGIN_CLICKS, String(next));
                    setStore(STORAGE_KEYS.LAST_LOGIN_CLICK_TS, String(Date.now()));
                    setTopBanner('Log In (' + next + '/' + maxClicks + ')...');
                    if (loginBtn.hasAttribute('disabled')) loginBtn.removeAttribute('disabled');
                    executeClick(loginBtn, 650);
                    return;
                }
            }
        } else if (
            bodyTxt.includes('Log in or sign up') ||
            bodyTxt.includes('Share everyday moments') ||
            window.location.pathname.includes('/logout')
        ) {
            const lastLanding = getNum(STORAGE_KEYS.LAST_LANDING_CLICK_TS, 0);
            if (!lastLanding || Date.now() - lastLanding > CONFIG.LANDING_CLICK_COOLDOWN_MS) {
                setStore(STORAGE_KEYS.LAST_LANDING_CLICK_TS, String(Date.now()));
                let enterLogin = findButtonByText(['Log in', 'Log In', 'Log in or sign up']);
                if (!enterLogin) enterLogin = document.querySelector('a[href*="/accounts/login/"]');
                if (enterLogin) { setTopBanner('Opening login form...'); executeClick(enterLogin, 600); }
                else if (window.location.pathname.includes('/logout')) {
                    window.location.replace('https://www.instagram.com/accounts/login/');
                }
            }
        }
    }

    async function loop() {
        if (!busy) {
            busy = true;
            try { await runMasterFlow(); } catch (e) {}
            finally { busy = false; }
        }
        setTimeout(loop, CONFIG.LOOP_DELAY);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(loop, 150));
    } else {
        setTimeout(loop, 150);
    }
})();
