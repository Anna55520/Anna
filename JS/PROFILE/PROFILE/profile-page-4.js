/* =================================================
   U9 PROFILE PAGE 4 - SECURITY
   Uses existing /api/me endpoint and U9 auth helper.
================================================= */
(function () {
  "use strict";

  const page = document.getElementById("U9-profile-page4");
  const content = document.getElementById("U9-profile-page4-content");
  const headerTitle = document.getElementById("U9-profile-modal-title");
  const headerClose = document.getElementById("U9-profile-modal-close");
  const headerCloseIcon = document.getElementById("U9-profile-modal-close-icon");
  const backIconPath = "SSVG/account/back.svg";

  if (!page || !content) return;

  let subpage = null;
  let cachedUser = null;
  let loading = false;

  function isSecurityPageVisible() {
    return page.style.display !== "none" && getComputedStyle(page).display !== "none";
  }

  function setHeader(title, isSubpage) {
    if (headerTitle) headerTitle.textContent = title;
    if (headerCloseIcon) headerCloseIcon.src = backIconPath;
    if (headerClose) headerClose.setAttribute("aria-label", isSubpage ? "Back" : "Close");
  }

  function renderBlankSubpage(which) {
    subpage = which;
    const title = which === "kyc" ? "KYC Verification" : "Email Verification";
    setHeader(title, true);
    content.innerHTML = '<div class="u9-security-blank-page" aria-label="' + title + '"></div>';
  }

  function returnToSecurity() {
    subpage = null;
    setHeader("Security", false);
    renderSecurity();
  }

  // Capture the existing profile header back/close button while a Security
  // subpage is open, so it returns to Security instead of exiting Profile.
  if (headerClose) {
    headerClose.addEventListener("click", function (event) {
      if (subpage && isSecurityPageVisible()) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        returnToSecurity();
      }
    }, true);
  }

  async function loadUser() {
    if (loading) return cachedUser;
    loading = true;
    try {
      // Use the same authenticated user store as the existing Profile,
      // Deposit and Withdrawal modules. This avoids a separate /api/me
      // request with potentially different auth handling.
      const userStore = window.U9User;
      if (!userStore) {
        throw new Error("U9User is not available yet");
      }

      // header.js initializes U9User asynchronously. Do not reject the
      // page merely because its first authentication check is still running.
      // Calling refresh() runs the project's canonical /me session check.
      let user = null;
      if (typeof userStore.refresh === "function") {
        user = await userStore.refresh();
      }

      // If refresh did not return a user, accept the current authenticated
      // store value (for example, when another module already loaded it).
      if (!user && typeof userStore.get === "function") {
        const state = typeof userStore.getState === "function"
          ? userStore.getState()
          : null;
        const storedUser = userStore.get();
        if (storedUser && typeof storedUser === "object" &&
            (!state || state === "AUTHENTICATED")) {
          user = storedUser;
        }
      }
      if (!user || typeof user !== "object") {
        throw new Error("Authenticated user data is unavailable");
      }

      cachedUser = user;
      return cachedUser;
    } catch (error) {
      console.error("Security page: unable to load user status", error);
      // Keep the last authenticated user data if a refresh temporarily fails.
      if (cachedUser) return cachedUser;
      if (window.U9User && typeof window.U9User.get === "function") {
        const currentUser = window.U9User.get();
        if (currentUser && typeof currentUser === "object") {
          cachedUser = currentUser;
          return cachedUser;
        }
      }
      return null;
    } finally {
      loading = false;
    }
  }

  function svgIcon(kind) {
    // Inline SVGs keep this module self-contained and avoid adding asset files.
    if (kind === "kyc") {
      return '<svg class="u9-security-svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3.2 19 6v5.1c0 4.6-3 7.7-7 9.7-4-2-7-5.1-7-9.7V6l7-2.8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m8.7 12.1 2.2 2.2 4.4-4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    return '<svg class="u9-security-svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3.5" y="5.2" width="17" height="13.6" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="m4.5 7 7.5 5.5L19.5 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function rowMarkup(kind, label, verified) {
    const status = verified
      ? '<span class="u9-security-status is-verified">Verified</span>'
      : '<button type="button" class="u9-security-verify-button" data-security-verify="' + kind + '">Verify Now</button>';
    return '<div class="u9-security-row">' + svgIcon(kind) +
      '<span class="u9-security-label">' + label + '</span>' + status + '</div>';
  }

  function renderSecurity(user) {
    if (subpage) return;
    setHeader("Security", false);
    if (!user) {
      content.innerHTML = '<div class="u9-security-error">Unable to load security status. Please reopen Security and try again.</div>';
      return;
    }
    const kycVerified = user.kyc === true;
    const emailVerified = user.email_verified === true;
    content.innerHTML = '<div class="u9-security-list">' +
      rowMarkup("kyc", "KYC", kycVerified) +
      rowMarkup("email", "Email", emailVerified) +
      '</div>';
    content.querySelectorAll("[data-security-verify]").forEach(function (button) {
      button.addEventListener("click", function () {
        const target = button.getAttribute("data-security-verify");
        renderBlankSubpage(target === "kyc" ? "kyc" : "email");
      });
    });
  }

  async function renderSecurityFromApi() {
    content.innerHTML = '<div class="u9-security-loading">Loading security status...</div>';
    const user = await loadUser();
    renderSecurity(user);
  }

  // Load once initially. U9User.refresh() resolves the async session state.
  renderSecurityFromApi();
  document.addEventListener("click", function (event) {
    const button = event.target.closest("#U9-profile-button-4");
    if (button) {
      subpage = null;
      renderSecurityFromApi();
    }
  });

  // Refresh status when the profile page is made visible after an internal switch.
  const observer = new MutationObserver(function () {
    if (isSecurityPageVisible() && !subpage) {
      renderSecurityFromApi();
    }
  });
  observer.observe(page, { attributes: true, attributeFilter: ["style"] });
})();
