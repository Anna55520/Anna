/* U9 Profile Page 5 - Settings
   Preferences are stored in this browser for this first phase. */
(function () {
  "use strict";
  const STORAGE_KEY = "u9_profile_settings_v1";
  const defaults = {
    language: "en", appearance: "system",
    notifications: { messages: true, account: true, promotions: false },
    privacy: { profileVisible: true }
  };
  const root = document.getElementById("u9-settings-root");
  if (!root) return;
  const home = document.getElementById("u9-settings-home");
  const detail = document.getElementById("u9-settings-detail");
  const title = document.getElementById("u9-settings-detail-title");
  const content = document.getElementById("u9-settings-detail-content");
  const back = document.getElementById("u9-settings-back");
  const feedback = document.getElementById("u9-settings-feedback");
  const languageSummary = document.getElementById("u9-settings-language-summary");
  const themeSummary = document.getElementById("u9-settings-theme-summary");

  function readSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return {
        ...defaults, ...(saved || {}),
        notifications: { ...defaults.notifications, ...((saved || {}).notifications || {}) },
        privacy: { ...defaults.privacy, ...((saved || {}).privacy || {}) }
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
      feedback.textContent = message || "Preference saved on this device.";
    } catch (error) {
      console.error("U9 Settings: could not save preferences.", error);
      feedback.textContent = "Could not save this preference in this browser.";
    }
  }
  function updateSummaries() {
    languageSummary.textContent = settings.language === "zh" ? "中文" : "English";
    themeSummary.textContent = ({ system: "System", light: "Light", dark: "Dark" })[settings.appearance] || "System";
  }
  function showHome() {
    home.hidden = false; detail.hidden = true; feedback.textContent = "";
  }
  function show(view, heading, markup) {
    home.hidden = true; detail.hidden = false;
    title.textContent = heading; content.innerHTML = markup;
    content.dataset.view = view; feedback.textContent = "";
  }
  function safe(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
  }
  function checkbox(key, heading, description, checked) {
    return `<label class="u9-settings-option"><input type="checkbox" data-setting="${key}" ${checked ? "checked" : ""}><span class="u9-settings-option-copy"><span class="u9-settings-option-title">${heading}</span><span class="u9-settings-option-description">${description}</span></span></label>`;
  }
  const views = {
    language() {
      show("language", "Language", `<div class="u9-settings-panel"><label class="u9-settings-field"><span class="u9-settings-label">Display language</span><select class="u9-settings-select" data-setting="language"><option value="en" ${settings.language==="en"?"selected":""}>English</option><option value="zh" ${settings.language==="zh"?"selected":""}>中文</option></select><span class="u9-settings-help">This saves your language preference. Website-wide translation is not connected yet.</span></label></div>`);
    },
    appearance() {
      show("appearance", "Appearance", `<div class="u9-settings-panel"><label class="u9-settings-field"><span class="u9-settings-label">Theme</span><select class="u9-settings-select" data-setting="appearance"><option value="system" ${settings.appearance==="system"?"selected":""}>Use system setting</option><option value="light" ${settings.appearance==="light"?"selected":""}>Light</option><option value="dark" ${settings.appearance==="dark"?"selected":""}>Dark</option></select><span class="u9-settings-help">Your choice is saved on this device. Site-wide theme styling still needs to be connected.</span></label></div>`);
    },
    notifications() {
      show("notifications", "Notifications", `<div class="u9-settings-panel">${checkbox("notifications.messages","Messages","Notifications about messages and chats.",settings.notifications.messages)}${checkbox("notifications.account","Account updates","Important account and security updates.",settings.notifications.account)}${checkbox("notifications.promotions","Promotions","News, offers and promotional updates.",settings.notifications.promotions)}</div><div class="u9-settings-panel"><p class="u9-settings-note">These preferences are saved locally. They do not yet control push notifications or server-side notifications.</p></div>`);
    },
    privacy() {
      show("privacy", "Privacy", `<div class="u9-settings-panel">${checkbox("privacy.profileVisible","Profile visibility","Allow other U9 users to view your profile.",settings.privacy.profileVisible)}</div><div class="u9-settings-panel"><p class="u9-settings-note">This preference is saved locally only. It will not change profile visibility until backend privacy rules are implemented.</p></div>`);
    },
    sessions() {
      const ua = navigator.userAgent || "";
      const browser = /Edg\//.test(ua)?"Microsoft Edge":/Chrome\//.test(ua)?"Google Chrome":/Firefox\//.test(ua)?"Mozilla Firefox":/Safari\//.test(ua)?"Safari":"Other browser";
      show("sessions", "Devices & Sessions", `<div class="u9-settings-panel"><div class="u9-settings-info-row"><span class="u9-settings-info-label">Current device</span><span class="u9-settings-info-value">This device</span></div><div class="u9-settings-info-row"><span class="u9-settings-info-label">Platform</span><span class="u9-settings-info-value">${safe(navigator.platform || "Unknown")}</span></div><div class="u9-settings-info-row"><span class="u9-settings-info-label">Browser</span><span class="u9-settings-info-value">${safe(browser)}</span></div></div><div class="u9-settings-panel"><p class="u9-settings-note">This page currently shows this browser only. Viewing all active sessions and signing out other devices requires a session-management API.</p></div>`);
    },
    about() {
      show("about", "About U9", `<div class="u9-settings-panel"><div class="u9-settings-info-row"><span class="u9-settings-info-label">Application</span><span class="u9-settings-info-value">U9</span></div><div class="u9-settings-info-row"><span class="u9-settings-info-label">Version</span><span class="u9-settings-info-value">1.0.0</span></div></div><div class="u9-settings-panel"><p class="u9-settings-note">U9 — account, shopping and community platform.</p></div>`);
    }
  };

  root.addEventListener("click", event => {
    const button = event.target.closest("[data-settings-view]");
    if (button && views[button.dataset.settingsView]) views[button.dataset.settingsView]();
  });
  back.addEventListener("click", showHome);
  content.addEventListener("change", event => {
    const target = event.target, key = target.dataset.setting;
    if (!key) return;
    if (key === "language") {
      settings.language = target.value; save("Language preference saved."); return;
    }
    if (key === "appearance") {
      settings.appearance = target.value;
      document.documentElement.dataset.u9Appearance = settings.appearance;
      save("Appearance preference saved."); return;
    }
    const parts = key.split(".");
    if (parts.length === 2 && settings[parts[0]] && parts[1] in settings[parts[0]]) {
      settings[parts[0]][parts[1]] = target.checked;
      save("Preference saved.");
    }
  });
  document.documentElement.dataset.u9Appearance = settings.appearance;
  updateSummaries();
})();
