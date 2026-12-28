/* =================================================
   U9 PROFILE PAGE 5 - SETTINGS

   Uses the existing Profile Modal Header.
   Child setting pages change the shared header title.
   The existing header back button returns to Settings.
================================================= */
(function () {
  "use strict";

  const page = document.getElementById("U9-profile-page5");
  const root = document.getElementById("u9-settings-root");
  const home = document.getElementById("u9-settings-home");
  const detail = document.getElementById("u9-settings-detail");
  const content = document.getElementById("u9-settings-detail-content");
  const feedback = document.getElementById("u9-settings-feedback");
  const headerTitle = document.getElementById("U9-profile-modal-title");
  const headerClose = document.getElementById("U9-profile-modal-close");
  const headerCloseIcon = document.getElementById("U9-profile-modal-close-icon");
  const backIconPath = "SSVG/account/back.svg";

  if (!page || !root || !home || !detail || !content) return;

  const STORAGE_KEY = "u9_profile_settings_v1";
  const defaults = {
    language: "en",
    appearance: "system",
    notifications: { messages: true, account: true, promotions: false },
    privacy: { profileVisible: true }
  };
  let subpage = null;

  function isPageVisible() {
    return page.style.display !== "none" && getComputedStyle(page).display !== "none";
  }

  function setHeader(title, isSubpage) {
    if (headerTitle) headerTitle.textContent = title;
    if (headerCloseIcon) headerCloseIcon.src = backIconPath;
    if (headerClose) headerClose.setAttribute("aria-label", isSubpage ? "Back" : "Close");
  }

  function readSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || {};
      return {
        ...defaults,
        ...saved,
        notifications: { ...defaults.notifications, ...(saved.notifications || {}) },
        privacy: { ...defaults.privacy, ...(saved.privacy || {}) }
      };
    } catch (error) {
      console.warn("U9 Settings: could not read local preferences.", error);
      return JSON.parse(JSON.stringify(defaults));
    }
  }

  let settings = readSettings();

  function save(message) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      updateSummaries();
      if (feedback) feedback.textContent = message || "Preference saved on this device.";
    } catch (error) {
      console.error("U9 Settings: could not save preferences.", error);
      if (feedback) feedback.textContent = "Could not save this preference in this browser.";
    }
  }

  function updateSummaries() {
    const languageSummary = document.getElementById("u9-settings-language-summary");
    const themeSummary = document.getElementById("u9-settings-theme-summary");
    if (languageSummary) languageSummary.textContent = settings.language === "zh" ? "中文" : "English";
    if (themeSummary) themeSummary.textContent = ({ system: "System", light: "Light", dark: "Dark" })[settings.appearance] || "System";
  }

  function showHome() {
    subpage = null;
    home.hidden = false;
    detail.hidden = true;
    content.innerHTML = "";
    if (feedback) feedback.textContent = "";
    setHeader("Settings", false);
  }

  function show(view, heading, markup) {
    subpage = view;
    home.hidden = true;
    detail.hidden = false;
    content.innerHTML = markup;
    content.dataset.view = view;
    if (feedback) feedback.textContent = "";
    setHeader(heading, true);
  }

  function safe(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function checkbox(key, heading, description, checked) {
    return `<label class="u9-settings-option"><input type="checkbox" data-setting="${key}" ${checked ? "checked" : ""}><span class="u9-settings-option-copy"><span class="u9-settings-option-title">${heading}</span><span class="u9-settings-option-description">${description}</span></span></label>`;
  }

  const views = {
    language() {
      show("language", "Language", `<div class="u9-settings-panel"><label class="u9-settings-field"><span class="u9-settings-label">Display language</span><select class="u9-settings-select" data-setting="language"><option value="en" ${settings.language === "en" ? "selected" : ""}>English</option><option value="zh" ${settings.language === "zh" ? "selected" : ""}>中文</option></select><span class="u9-settings-help">This saves your language preference. Website-wide translation is not connected yet.</span></label></div>`);
    },
    appearance() {
      show("appearance", "Appearance", `<div class="u9-settings-panel"><label class="u9-settings-field"><span class="u9-settings-label">Theme</span><select class="u9-settings-select" data-setting="appearance"><option value="system" ${settings.appearance === "system" ? "selected" : ""}>Use system setting</option><option value="light" ${settings.appearance === "light" ? "selected" : ""}>Light</option><option value="dark" ${settings.appearance === "dark" ? "selected" : ""}>Dark</option></select><span class="u9-settings-help">Your choice is saved on this device. Site-wide theme styling still needs to be connected.</span></label></div>`);
    },
    notifications() {
      show("notifications", "Notifications", `<div class="u9-settings-panel">${checkbox("notifications.messages", "Messages", "Notifications about messages and chats.", settings.notifications.messages)}${checkbox("notifications.account", "Account updates", "Important account and security updates.", settings.notifications.account)}${checkbox("notifications.promotions", "Promotions", "News, offers and promotional updates.", settings.notifications.promotions)}</div><div class="u9-settings-panel"><p class="u9-settings-note">These preferences are saved locally. They do not yet control push notifications or server-side notifications.</p></div>`);
    },
    privacy() {
      show("privacy", "Privacy", `<div class="u9-settings-panel">${checkbox("privacy.profileVisible", "Profile visibility", "Allow other U9 users to view your profile.", settings.privacy.profileVisible)}</div><div class="u9-settings-panel"><p class="u9-settings-note">This preference is saved locally only. It will not change profile visibility until backend privacy rules are implemented.</p></div>`);
    },
    sessions() {
      const ua = navigator.userAgent || "";
      const browser = /Edg\//.test(ua) ? "Microsoft Edge" : /Chrome\//.test(ua) ? "Google Chrome" : /Firefox\//.test(ua) ? "Mozilla Firefox" : /Safari\//.test(ua) ? "Safari" : "Other browser";
      show("sessions", "Devices & Sessions", `<div class="u9-settings-panel"><div class="u9-settings-info-row"><span class="u9-settings-info-label">Current device</span><span class="u9-settings-info-value">This device</span></div><div class="u9-settings-info-row"><span class="u9-settings-info-label">Platform</span><span class="u9-settings-info-value">${safe(navigator.platform || "Unknown")}</span></div><div class="u9-settings-info-row"><span class="u9-settings-info-label">Browser</span><span class="u9-settings-info-value">${safe(browser)}</span></div></div><div class="u9-settings-panel"><p class="u9-settings-note">This page currently shows this browser only. Viewing all active sessions and signing out other devices requires a session-management API.</p></div>`);
    },
    about() {
      show("about", "About U9", `<div class="u9-settings-panel"><div class="u9-settings-info-row"><span class="u9-settings-info-label">Application</span><span class="u9-settings-info-value">U9</span></div><div class="u9-settings-info-row"><span class="u9-settings-info-label">Version</span><span class="u9-settings-info-value">1.0.0</span></div></div><div class="u9-settings-panel"><p class="u9-settings-note">U9 — account, shopping and community platform.</p></div>`);
    }
  };

  root.addEventListener("click", function (event) {
    const button = event.target.closest("[data-settings-view]");
    if (button && views[button.dataset.settingsView]) views[button.dataset.settingsView]();
  });

  if (headerClose) {
    headerClose.addEventListener("click", function (event) {
      if (subpage && isPageVisible()) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        showHome();
      }
    }, true);
  }

  content.addEventListener("change", function (event) {
    const target = event.target;
    const key = target.dataset.setting;
    if (!key) return;
    if (key === "language") {
      settings.language = target.value;
      save("Language preference saved.");
      return;
    }
    if (key === "appearance") {
      settings.appearance = target.value;
      document.documentElement.dataset.u9Appearance = settings.appearance;
      save("Appearance preference saved.");
      return;
    }
    const parts = key.split(".");
    if (parts.length === 2 && settings[parts[0]] && parts[1] in settings[parts[0]]) {
      settings[parts[0]][parts[1]] = target.checked;
      save("Preference saved.");
    }
  });

  document.documentElement.dataset.u9Appearance = settings.appearance;
  updateSummaries();
  setHeader("Settings", false);
})();
