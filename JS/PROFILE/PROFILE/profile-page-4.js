
/* =================================================
   U9 PROFILE PAGE 4 - SECURITY

   KYC:
   - user.kyc

   EMAIL:
   - user.email
   - user.email_verified

   Uses existing U9User authentication store.
   No additional API request.
   No session refresh.
================================================= */
(function () {
  "use strict";

  const page = document.getElementById("U9-profile-page4");
  const content = document.getElementById("U9-profile-page4-content");

  const headerTitle = document.getElementById("U9-profile-modal-title");
  const headerClose = document.getElementById("U9-profile-modal-close");
  const headerCloseIcon = document.getElementById("U9-profile-modal-close-icon");

  const backIconPath = "SSVG/account/back.svg";
  const kycTemplate = document.getElementById("U9-kyc-page-template");

  if (!page || !content) return;

  let subpage = null;
  let cachedUser = null;
  let unsubscribe = null;

  // -------------------------------------------------
  // PAGE VISIBILITY
  // -------------------------------------------------

  function isSecurityPageVisible() {
    return (
      page.style.display !== "none" &&
      getComputedStyle(page).display !== "none"
    );
  }

  // -------------------------------------------------
  // HEADER
  // -------------------------------------------------

  function setHeader(title, isSubpage) {
    if (headerTitle) {
      headerTitle.textContent = title;
    }

    if (headerCloseIcon) {
      headerCloseIcon.src = backIconPath;
    }

    if (headerClose) {
      headerClose.setAttribute(
        "aria-label",
        isSubpage ? "Back" : "Close"
      );
    }
  }

  // -------------------------------------------------
  // ESCAPE HTML
  // -------------------------------------------------

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(
      /[&<>"']/g,
      function (char) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        }[char];
      }
    );
  }

  // -------------------------------------------------
  // GET CURRENT USER
  // -------------------------------------------------

  function getCurrentUser() {
    const userStore = window.U9User;

    if (!userStore || typeof userStore.get !== "function") {
      return null;
    }

    const user = userStore.get();

    return user && typeof user === "object"
      ? user
      : null;
  }

  // -------------------------------------------------
  // SVG ICONS
  // -------------------------------------------------

  function svgIcon(kind) {
    if (kind === "kyc") {
      return `
        <svg
          class="u9-security-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 3.2 19 6v5.1c0 4.6-3 7.7-7 9.7-4-2-7-5.1-7-9.7V6l7-2.8Z"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linejoin="round"
          />
          <path
            d="m8.7 12.1 2.2 2.2 4.4-4.5"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      `;
    }

    if (kind === "password") {
      return `
        <svg class="u9-security-svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="10" width="16" height="11" rx="2" stroke="currentColor" stroke-width="1.7"/>
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        </svg>
      `;
    }

    return `
      <svg
        class="u9-security-svg"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="3.5"
          y="5.2"
          width="17"
          height="13.6"
          rx="2"
          stroke="currentColor"
          stroke-width="1.7"
        />
        <path
          d="m4.5 7 7.5 5.5L19.5 7"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    `;
  }

  // -------------------------------------------------
  // STATUS / VERIFY BUTTON
  // -------------------------------------------------

  function statusMarkup(kind, verified) {
    if (verified) {
      return `
        <span class="u9-security-status is-verified">
          Verified
        </span>
      `;
    }

    return `
      <button
        type="button"
        class="u9-security-verify-button"
        data-security-verify="${kind}"
      >
        Verify Now
      </button>
    `;
  }

  // -------------------------------------------------
  // SECURITY ROWS
  // -------------------------------------------------

  function kycRowMarkup(verified) {
    return `
      <div class="u9-security-row">
        ${svgIcon("kyc")}

        <span class="u9-security-label">
          KYC
        </span>

        ${statusMarkup("kyc", verified)}
      </div>
    `;
  }

  function emailRowMarkup(email, verified) {
    return `
      <div class="u9-security-row">
        ${svgIcon("email")}

        <span class="u9-security-label u9-security-email">
          ${escapeHtml(email)}
        </span>

        ${statusMarkup("email", verified)}
      </div>
    `;
  }

  // -------------------------------------------------
  // EMAIL VERIFICATION API
  // -------------------------------------------------

  const emailApiUrl = "/api/email-api";
  let emailRequestBusy = false;
  let emailVerifyBusy = false;

  function getAuthHeaders() {
    const headers = {
      "Content-Type": "application/json"
    };

    try {
      const token = localStorage.getItem("u9_token");
      if (token) {
        headers.Authorization = "Bearer " + token;
      }
    } catch (error) {
      console.warn("U9 Email: Unable to read session token.", error);
    }

    return headers;
  }

  async function callEmailApi(payload) {
    const response = await fetch(emailApiUrl, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
      cache: "no-store",
      body: JSON.stringify(payload)
    });

    let result = {};
    try {
      result = await response.json();
    } catch (error) {
      result = {};
    }

    if (!response.ok || result.success === false || result.ok === false) {
      const message =
        result.error ||
        result.message ||
        (response.status === 404
          ? "Email verification service is not configured."
          : "Unable to process the request. Please try again.");
      throw new Error(message);
    }

    return result;
  }

  function emailMessage(message, type) {
    const element = content.querySelector("#u9-email-message");
    if (!element) return;

    element.textContent = message || "";
    element.className = "u9-email-message";
    if (type) element.classList.add(type);
  }

  function renderEmailSubpage() {
    subpage = "email";
    setHeader("Email Verification", true);

    const user = getCurrentUser() || cachedUser || {};
    const email = String(user.email || "");

    content.innerHTML = `
      <section class="u9-email-verification" aria-label="Email Verification">
        <div class="u9-email-card">
          <div class="u9-email-intro">
            <h2>Email Verification</h2>
            <p>Verify your registered email address to secure your U9 account.</p>
          </div>

          <div class="u9-email-address-block">
            <span class="u9-email-caption">Registered email</span>
            <strong class="u9-email-address">${escapeHtml(email || "No email address found")}</strong>
          </div>

          <div class="u9-email-instructions">
            Request a 6-digit verification code. The code will be sent to you by the U9 team.
            Enter the code below after you receive it.
          </div>

          <button
            type="button"
            class="u9-email-request-button"
            id="u9-email-request"
            ${emailRequestBusy || !email ? "disabled" : ""}
          >Request Verification Code</button>

          <form class="u9-email-code-form" id="u9-email-code-form">
            <label for="u9-email-code">6-digit verification code</label>
            <input
              id="u9-email-code"
              name="code"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              pattern="[0-9]{6}"
              maxlength="6"
              minlength="6"
              placeholder="Enter 6-digit code"
              aria-label="6-digit verification code"
              required
            >
            <button
              type="submit"
              class="u9-email-confirm-button"
              id="u9-email-confirm"
              ${emailVerifyBusy || !email ? "disabled" : ""}
            >Confirm Verification</button>
          </form>

          <p id="u9-email-message" class="u9-email-message" role="status" aria-live="polite"></p>
        </div>
      </section>
    `;

    const requestButton = content.querySelector("#u9-email-request");
    const verifyForm = content.querySelector("#u9-email-code-form");
    const codeInput = content.querySelector("#u9-email-code");

    if (codeInput) {
      codeInput.addEventListener("input", function () {
        this.value = this.value.replace(/\\D/g, "").slice(0, 6);
      });
    }

    if (requestButton) {
      requestButton.addEventListener("click", requestEmailCode);
    }

    if (verifyForm) {
      verifyForm.addEventListener("submit", verifyEmailCode);
    }
  }

  async function requestEmailCode() {
    if (emailRequestBusy) return;

    const button = content.querySelector("#u9-email-request");
    emailRequestBusy = true;

    if (button) {
      button.disabled = true;
      button.textContent = "Requesting...";
    }

    emailMessage("Requesting your verification code...", "");

    try {
      await callEmailApi({ action: "request" });
      emailMessage(
        "Your code has been requested. Please wait for the U9 team to send it to your registered email address.",
        "success"
      );
    } catch (error) {
      console.error("U9 Email: Request code failed.", error);
      emailMessage(error.message || "Unable to request a verification code.", "error");
    } finally {
      emailRequestBusy = false;
      const currentButton = content.querySelector("#u9-email-request");
      if (currentButton) {
        currentButton.disabled = !((getCurrentUser() || cachedUser || {}).email);
        currentButton.textContent = "Request Verification Code";
      }
    }
  }

  async function verifyEmailCode(event) {
    event.preventDefault();
    if (emailVerifyBusy) return;

    const input = content.querySelector("#u9-email-code");
    const code = input ? input.value.trim() : "";

    if (!/^[0-9]{6}$/.test(code)) {
      emailMessage("Please enter a valid 6-digit code.", "error");
      if (input) input.focus();
      return;
    }

    const button = content.querySelector("#u9-email-confirm");
    emailVerifyBusy = true;

    if (button) {
      button.disabled = true;
      button.textContent = "Verifying...";
    }

    emailMessage("Checking your verification code...", "");

    try {
      await callEmailApi({
        action: "verify",
        code: code
      });

      emailMessage("Your email address has been verified successfully.", "success");

      // Refresh the canonical user store so Security reflects public.user.email_verified.
      if (window.U9User && typeof window.U9User.refresh === "function") {
        const refreshedUser = await window.U9User.refresh();
        if (refreshedUser) {
          cachedUser = refreshedUser;
        }
      }

      // Keep the successful result visible even if the profile refresh is temporarily unavailable.
      cachedUser = Object.assign({}, cachedUser || getCurrentUser() || {}, {
        email_verified: true
      });

      window.setTimeout(function () {
        if (subpage === "email" && isSecurityPageVisible()) {
          returnToSecurity();
        }
      }, 900);

    } catch (error) {
      console.error("U9 Email: Verify code failed.", error);
      emailMessage(error.message || "The verification code is incorrect.", "error");
      if (input) {
        input.focus();
        input.select();
      }
    } finally {
      emailVerifyBusy = false;
      const currentButton = content.querySelector("#u9-email-confirm");
      if (currentButton) {
        currentButton.disabled = false;
        currentButton.textContent = "Confirm Verification";
      }
    }
  }


  // -------------------------------------------------
  // ACCOUNT SECURITY API (password + email change)
  // -------------------------------------------------

  const accountSecurityApiUrl = "/api/account-security-api";
  let accountSecurityBusy = false;

  async function callAccountSecurityApi(payload) {
    const response = await fetch(accountSecurityApiUrl, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
      cache: "no-store",
      body: JSON.stringify(payload)
    });

    let result = {};
    try { result = await response.json(); } catch (_) {}

    if (!response.ok || result.success === false) {
      throw new Error(
        result.error || result.message ||
        "Unable to process your request. Please try again."
      );
    }
    return result;
  }

  function accountMessage(message, type) {
    const el = content.querySelector("#u9-account-security-message");
    if (!el) return;
    el.textContent = message || "";
    el.className = "u9-email-message";
    if (type) el.classList.add(type);
  }

  function renderPasswordSubpage() {
    subpage = "change-password";
    setHeader("Change Login Password", true);
    content.innerHTML = `
      <section class="u9-email-verification" aria-label="Change Login Password">
        <div class="u9-email-card u9-account-change-card">
          <div class="u9-email-intro">
            <h2>Change Login Password</h2>
            <p>Enter your current password, then choose a new password for your U9 account.</p>
          </div>
          <form id="u9-change-password-form" class="u9-account-form">
            <label class="u9-account-field">Current password
              <input name="current_password" type="password" autocomplete="current-password" required>
            </label>
            <label class="u9-account-field">New password
              <input name="new_password" type="password" autocomplete="new-password" minlength="8" required>
            </label>
            <label class="u9-account-field">Confirm new password
              <input name="confirm_password" type="password" autocomplete="new-password" minlength="8" required>
            </label>
            <p class="u9-account-hint">Use at least 8 characters for your new password.</p>
            <button class="u9-email-confirm-button" type="submit" id="u9-change-password-submit">Update Password</button>
          </form>
          <p id="u9-account-security-message" class="u9-email-message" role="status" aria-live="polite"></p>
        </div>
      </section>
    `;

    const form = content.querySelector("#u9-change-password-form");
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (accountSecurityBusy) return;
      const fd = new FormData(form);
      const currentPassword = String(fd.get("current_password") || "");
      const newPassword = String(fd.get("new_password") || "");
      const confirmPassword = String(fd.get("confirm_password") || "");

      if (newPassword.length < 8) {
        accountMessage("New password must contain at least 8 characters.", "error");
        return;
      }
      if (newPassword !== confirmPassword) {
        accountMessage("The new passwords do not match.", "error");
        return;
      }
      if (currentPassword === newPassword) {
        accountMessage("Your new password must be different from your current password.", "error");
        return;
      }

      accountSecurityBusy = true;
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      button.textContent = "Updating...";
      accountMessage("Updating your password...", "");
      try {
        await callAccountSecurityApi({
          action: "change_password",
          current_password: currentPassword,
          new_password: newPassword
        });
        form.reset();
        accountMessage("Your login password has been updated successfully.", "success");
      } catch (error) {
        accountMessage(error.message || "Unable to update password.", "error");
      } finally {
        accountSecurityBusy = false;
        if (button) {
          button.disabled = false;
          button.textContent = "Update Password";
        }
      }
    });
  }

  function renderChangeEmailSubpage() {
    const user = getCurrentUser() || cachedUser || {};
    if (user.email_verified !== true) {
      subpage = "change-email";
      setHeader("Change Email", true);
      content.innerHTML = `
        <section class="u9-email-verification" aria-label="Change Email">
          <div class="u9-email-card u9-account-change-card">
            <div class="u9-email-intro">
              <h2>Verify Your Current Email First</h2>
              <p>Your current email address must be verified before you can change it.</p>
            </div>
            <div class="u9-email-address-block">
              <span class="u9-email-caption">Current email</span>
              <strong class="u9-email-address">${escapeHtml(user.email || "No email address found")}</strong>
            </div>
            <button type="button" class="u9-email-confirm-button" id="u9-go-current-email-verification">Verify Current Email</button>
          </div>
        </section>
      `;
      content.querySelector("#u9-go-current-email-verification").addEventListener("click", function () {
        renderEmailSubpage();
      });
      return;
    }

    subpage = "change-email";
    setHeader("Change Email", true);
    content.innerHTML = `
      <section class="u9-email-verification" aria-label="Change Email">
        <div class="u9-email-card u9-account-change-card">
          <div class="u9-email-intro">
            <h2>Change Email</h2>
            <p>Your current email is verified. Enter the new email address and request a verification code.</p>
          </div>
          <div class="u9-email-address-block">
            <span class="u9-email-caption">Current verified email</span>
            <strong class="u9-email-address">${escapeHtml(user.email || "")}</strong>
          </div>
          <form id="u9-change-email-request-form" class="u9-account-form">
            <label class="u9-account-field">New email address
              <input name="new_email" type="email" autocomplete="email" maxlength="254" placeholder="Enter new email address" required>
            </label>
            <button type="submit" class="u9-email-request-button" id="u9-change-email-request">Request Verification Code</button>
          </form>
          <form id="u9-change-email-verify-form" class="u9-account-form u9-account-code-form">
            <label class="u9-account-field">6-digit verification code
              <input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" placeholder="Enter 6-digit code" required>
            </label>
            <button type="submit" class="u9-email-confirm-button" id="u9-change-email-confirm">Verify New Email &amp; Change</button>
          </form>
          <p class="u9-account-hint">The U9 team will provide the code. Your registered email will only change after the new address is verified.</p>
          <p id="u9-account-security-message" class="u9-email-message" role="status" aria-live="polite"></p>
        </div>
      </section>
    `;

    const requestForm = content.querySelector("#u9-change-email-request-form");
    const verifyForm = content.querySelector("#u9-change-email-verify-form");
    const codeInput = verifyForm.querySelector('input[name="code"]');
    codeInput.addEventListener("input", function () {
      this.value = this.value.replace(/\D/g, "").slice(0, 6);
    });

    requestForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (accountSecurityBusy) return;
      const newEmail = String(new FormData(requestForm).get("new_email") || "").trim().toLowerCase();
      if (!newEmail) return;
      accountSecurityBusy = true;
      const button = requestForm.querySelector("button");
      button.disabled = true;
      button.textContent = "Requesting...";
      accountMessage("Requesting a verification code...", "");
      try {
        await callAccountSecurityApi({ action: "request_email_change", new_email: newEmail });
        accountMessage("Code requested. Please obtain the code from the U9 team and enter it below.", "success");
      } catch (error) {
        accountMessage(error.message || "Unable to request email change.", "error");
      } finally {
        accountSecurityBusy = false;
        button.disabled = false;
        button.textContent = "Request Verification Code";
      }
    });

    verifyForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (accountSecurityBusy) return;
      const code = String(new FormData(verifyForm).get("code") || "").trim();
      if (!/^[0-9]{6}$/.test(code)) {
        accountMessage("Please enter a valid 6-digit code.", "error");
        return;
      }
      accountSecurityBusy = true;
      const button = verifyForm.querySelector("button");
      button.disabled = true;
      button.textContent = "Verifying...";
      accountMessage("Verifying your new email address...", "");
      try {
        await callAccountSecurityApi({ action: "verify_email_change", code: code });
        accountMessage("Your email address has been changed successfully.", "success");
        if (window.U9User && typeof window.U9User.refresh === "function") {
          const refreshed = await window.U9User.refresh();
          if (refreshed) cachedUser = refreshed;
        }
        cachedUser = Object.assign({}, cachedUser || getCurrentUser() || {}, {
          email_verified: true
        });
        window.setTimeout(function () {
          if (subpage === "change-email" && isSecurityPageVisible()) returnToSecurity();
        }, 1000);
      } catch (error) {
        accountMessage(error.message || "The verification code is incorrect.", "error");
        codeInput.focus();
        codeInput.select();
      } finally {
        accountSecurityBusy = false;
        const currentButton = content.querySelector("#u9-change-email-confirm");
        if (currentButton) {
          currentButton.disabled = false;
          currentButton.textContent = "Verify New Email & Change";
        }
      }
    });
  }

  // -------------------------------------------------
  // VERIFICATION PAGES
  // -------------------------------------------------

  function renderBlankSubpage(which) {
    subpage = which;

    const titles = {
      kyc: "KYC Verification",
      email: "Email Verification",
      "change-password": "Change Login Password",
      "change-email": "Change Email"
    };
    const title = titles[which] || "Security";

    setHeader(title, true);

    if (which === "kyc" && kycTemplate) {
      content.innerHTML = kycTemplate.innerHTML;
      if (window.U9KycApplication &&
          typeof window.U9KycApplication.initialize === "function") {
        window.U9KycApplication.initialize();
      }
    } else if (which === "email") {
      renderEmailSubpage();
    } else if (which === "change-password") {
      renderPasswordSubpage();
    } else if (which === "change-email") {
      renderChangeEmailSubpage();
    } else {
      content.innerHTML = `
        <div
          class="u9-security-blank-page"
          aria-label="${title}"
        ></div>
      `;
    }
  }

  // -------------------------------------------------
  // RETURN TO SECURITY
  // -------------------------------------------------

  function returnToSecurity() {
    subpage = null;

    setHeader("Security", false);

    const user = getCurrentUser() || cachedUser;

    renderSecurity(user);
  }

  // -------------------------------------------------
  // HEADER BACK BUTTON
  // -------------------------------------------------

  if (headerClose) {
    headerClose.addEventListener(
      "click",
      function (event) {
        if (subpage && isSecurityPageVisible()) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();

          returnToSecurity();
        }
      },
      true
    );
  }

  // -------------------------------------------------
  // RENDER SECURITY
  // -------------------------------------------------

  function renderSecurity(user) {
    if (subpage) return;

    setHeader("Security", false);

    if (!user) {
      content.innerHTML = `
        <div class="u9-security-error">
          Unable to load security status.
          Please reopen Security and try again.
        </div>
      `;
      return;
    }

    cachedUser = user;

    const kycVerified = user.kyc === true;
    const emailVerified = user.email_verified === true;
    const email = user.email || "";

    content.innerHTML = `
      <div class="u9-security-layout">
        <section class="u9-security-card" aria-label="Verification">
          <h2 class="u9-security-card-title">Verification</h2>
          <div class="u9-security-list">
            ${kycRowMarkup(kycVerified)}
            ${emailRowMarkup(email, emailVerified)}
          </div>
        </section>

        <section class="u9-security-card" aria-label="Account Changes">
          <h2 class="u9-security-card-title">Account Changes</h2>
          <button type="button" class="u9-security-action-row" data-security-action="change-password">
            ${svgIcon("password")}
            <span class="u9-security-action-copy">
              <strong>Change Login Password</strong>
              <small>Update your account password</small>
            </span>
            <span class="u9-security-chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" class="u9-security-action-row" data-security-action="change-email">
            ${svgIcon("email")}
            <span class="u9-security-action-copy">
              <strong>Change Email</strong>
              <small>Change your registered email address</small>
            </span>
            <span class="u9-security-chevron" aria-hidden="true">›</span>
          </button>
        </section>
      </div>
    `;

    // Verify buttons
    content.querySelectorAll(
      "[data-security-verify]"
    ).forEach(function (button) {
      button.addEventListener("click", function () {
        const target = button.getAttribute(
          "data-security-verify"
        );

        renderBlankSubpage(
          target === "kyc" ? "kyc" : "email"
        );
      });
    });

    content.querySelectorAll("[data-security-action]").forEach(function (button) {
      button.addEventListener("click", function () {
        renderBlankSubpage(button.getAttribute("data-security-action"));
      });
    });
  }

  window.U9Security = {
    openKycSubpage: function () {
      if (!isSecurityPageVisible()) {
        const securityButton = document.getElementById("U9-profile-button-4");
        if (securityButton) securityButton.click();
      }
      renderBlankSubpage("kyc");
      return true;
    }
  };

  // -------------------------------------------------
  // USER STORE SUBSCRIPTION
  // -------------------------------------------------

  function handleUserUpdate(user, state) {
    if (state !== "AUTHENTICATED" || !user) {
      return;
    }

    cachedUser = user;

    if (isSecurityPageVisible() && !subpage) {
      renderSecurity(user);
    }
  }

  // -------------------------------------------------
  // INITIALIZE
  // -------------------------------------------------

  function initializeSecurity() {
    const userStore = window.U9User;

    if (!userStore) {
      content.innerHTML = `
        <div class="u9-security-loading">
          Waiting for user authentication...
        </div>
      `;
      return;
    }

    // Listen for existing authentication updates.
    if (
      typeof userStore.subscribe === "function" &&
      !unsubscribe
    ) {
      const result = userStore.subscribe(handleUserUpdate);

      if (typeof result === "function") {
        unsubscribe = result;
      }
    }

    // Read current user without refreshing session.
    const user = getCurrentUser();

    if (user) {
      cachedUser = user;
      renderSecurity(user);
    } else {
      content.innerHTML = `
        <div class="u9-security-loading">
          Loading security status...
        </div>
      `;
    }
  }

  // -------------------------------------------------
  // OPEN SECURITY BUTTON
  // -------------------------------------------------

  document.addEventListener("click", function (event) {
    const button = event.target.closest(
      "#U9-profile-button-4"
    );

    if (!button) return;

    subpage = null;

    const user = getCurrentUser() || cachedUser;

    if (user) {
      cachedUser = user;
      renderSecurity(user);
    } else {
      content.innerHTML = `
        <div class="u9-security-loading">
          Loading security status...
        </div>
      `;
    }
  });

  // -------------------------------------------------
  // PAGE VISIBILITY OBSERVER
  // -------------------------------------------------

  const observer = new MutationObserver(function () {
    if (!isSecurityPageVisible() || subpage) {
      return;
    }

    const user = getCurrentUser() || cachedUser;

    if (user) {
      renderSecurity(user);
    }
  });

  observer.observe(page, {
    attributes: true,
    attributeFilter: ["style"]
  });

  // -------------------------------------------------
  // START
  // -------------------------------------------------

  initializeSecurity();

})();
