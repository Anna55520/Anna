/* =================================================
   U9 LANGUAGE SYSTEM
   English (en) / Simplified Chinese (zh)
   Shared by static HTML and JavaScript-rendered UI.
================================================= */
(function (window, document) {
  "use strict";

  const STORAGE_KEY = "u9_profile_settings_v1";

  const dictionary = {
    en: {
      profile: "Profile", settings: "Settings", deposits: "Deposits", withdrawal: "Withdrawal",
      preferences: "Preferences", account: "Account", information: "Information",
      language: "Language", languageDescription: "Choose your display language", displayLanguage: "Display language",
      appearance: "Appearance", appearanceDescription: "Light or dark theme", theme: "Theme",
      notifications: "Notifications", notificationsDescription: "Manage your notification preferences",
      privacy: "Privacy", privacyDescription: "Control profile visibility",
      sessions: "Devices & Sessions", sessionsDescription: "Review this device and sign-in information",
      about: "About U9", aboutDescription: "Version and information about U9",
      english: "English", chinese: "中文", system: "Use system setting", light: "Light", dark: "Dark",
      messages: "Messages", messagesDescription: "Notifications about messages and chats.",
      accountUpdates: "Account updates", accountUpdatesDescription: "Important account and security updates.",
      promotions: "Promotions", promotionsDescription: "News, offers and promotional updates.",
      profileVisibility: "Profile visibility", profileVisibilityDescription: "Allow other U9 users to view your profile.",
      currentDevice: "Current device", thisDevice: "This device", platform: "Platform", browser: "Browser",
      application: "Application", version: "Version", aboutText: "U9 — account, shopping and community platform.",
      saved: "Preference saved.", languageSaved: "Language preference saved.", appearanceSaved: "Appearance preference saved.",
      localOnly: "This preference is saved on this device only.",
      notificationLocal: "These preferences are saved locally. They do not yet control push notifications or server-side notifications.",
      privacyLocal: "This preference is saved locally only. It will not change profile visibility until backend privacy rules are implemented.",
      sessionLocal: "This page currently shows this browser only. Viewing all active sessions and signing out other devices requires a session-management API.",
      languageHelp: "Your language choice is saved on this device and applied across the currently translated U9 interface.",
      appearanceHelp: "Your choice is saved on this device. Full site-wide theme styling is not yet connected.",
      unknown: "Unknown", close: "Close", back: "Back"
    },
    zh: {
      profile: "个人资料", settings: "设置", deposits: "充值", withdrawal: "提现",
      preferences: "偏好设置", account: "账户", information: "信息",
      language: "语言", languageDescription: "选择你的显示语言", displayLanguage: "显示语言",
      appearance: "外观", appearanceDescription: "浅色或深色主题", theme: "主题",
      notifications: "通知", notificationsDescription: "管理你的通知偏好",
      privacy: "隐私", privacyDescription: "控制个人资料的可见性",
      sessions: "设备与登录会话", sessionsDescription: "查看此设备和登录信息",
      about: "关于 U9", aboutDescription: "U9 的版本和相关信息",
      english: "English", chinese: "简体中文", system: "跟随系统设置", light: "浅色", dark: "深色",
      messages: "消息", messagesDescription: "消息和聊天相关通知。",
      accountUpdates: "账户更新", accountUpdatesDescription: "重要的账户和安全更新。",
      promotions: "促销通知", promotionsDescription: "新闻、优惠和促销信息。",
      profileVisibility: "个人资料可见性", profileVisibilityDescription: "允许其他 U9 用户查看你的个人资料。",
      currentDevice: "当前设备", thisDevice: "此设备", platform: "平台", browser: "浏览器",
      application: "应用程序", version: "版本", aboutText: "U9 — 账户、购物和社区平台。",
      saved: "偏好设置已保存。", languageSaved: "语言偏好已保存。", appearanceSaved: "外观设置已保存。",
      localOnly: "此偏好仅保存在当前设备。",
      notificationLocal: "这些偏好目前仅保存在本地，尚未控制推送通知或服务器端通知。",
      privacyLocal: "此设置目前仅保存在本地。后端隐私规则完成前，不会改变个人资料的可见性。",
      sessionLocal: "此页面目前仅显示当前浏览器。查看所有有效会话并退出其他设备，需要接入会话管理 API。",
      languageHelp: "你的语言选择会保存在此设备，并应用于目前已接入翻译的 U9 界面。",
      appearanceHelp: "你的选择会保存在此设备。全站主题样式尚未完全接入。",
      unknown: "未知", close: "关闭", back: "返回"
    }
  };

  function getLanguage() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return saved.language === "zh" ? "zh" : "en";
    } catch (_) { return "en"; }
  }

  function t(key) {
    const lang = getLanguage();
    return (dictionary[lang] && dictionary[lang][key]) || dictionary.en[key] || key;
  }

  function apply(root) {
    const scope = root || document;
    document.documentElement.lang = getLanguage() === "zh" ? "zh-CN" : "en";
    scope.querySelectorAll("[data-i18n]").forEach(function (element) {
      const key = element.getAttribute("data-i18n");
      if (key) element.textContent = t(key);
    });
    scope.querySelectorAll("[data-i18n-aria-label]").forEach(function (element) {
      element.setAttribute("aria-label", t(element.getAttribute("data-i18n-aria-label")));
    });
    return getLanguage();
  }

  window.U9Language = { t: t, apply: apply, getLanguage: getLanguage, dictionary: dictionary };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { apply(); });
  else apply();
})(window, document);
