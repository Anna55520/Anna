
/* =================================================
   U9 PROFILE PAGE 4 - SECURITY
   Uses existing U9User authentication store.
   Checks:
   - user.kyc
   - user.email_verified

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

  if (!page || !content) return;

  let subpage = null;
  let cachedUser = null;
  let unsubscribe = null;
  let initialized = false;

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
  // SUBPAGES
  // -------------------------------------------------

  function renderBlankSubpage(which) {
    subpage = which;

    const title =
      which === "kyc"
        ? "KYC Verification"
        : "Email Verification";

    setHeader(title, true);

    content.innerHTML =
      '<div class="u9-security-blank-page" aria-label="' +
      title +
      '"></div>';
  }

  function returnToSecurity() {
    subpage = null;
    setHeader("Security", false);

    renderSecurity(cachedUser);
  }

  // -------------------------------------------------
  // BACK BUTTON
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
  // USER DATA
  // -------------------------------------------------

  function getCurrentUser() {
    const userStore = window.U9User;

    if (!userStore) {
      return null;
    }

    // Read existing authenticated user data.
    if (typeof userStore.get === "function") {
      const user = userStore.get();

      if (user && typeof user === "object") {
        return user;
      }
    }

    return null;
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
  // SECURITY ROW
  // -------------------------------------------------

  function rowMarkup(kind, label, verified) {
    const status = verified
      ? `
        <span class="u9-security-status is-verified">
          Verified
        </span>
      `
      : `
        <button
          type="button"
          class="u9-security-verify-button"
          data-security-verify="${kind}"
        >
          Verify Now
        </button>
      `;

    return `
      <div class="u9-security-row">
        ${svgIcon(kind)}
        <span class="u9-security-label">${label}</span>
        ${status}
      </div>
    `;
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

    content.innerHTML = `
      <div class="u9-security-list">
        ${rowMarkup("kyc", "KYC", kycVerified)}
        ${rowMarkup("email", "Email", emailVerified)}
      </div>
    `;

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
  }

  // -------------------------------------------------
  // INITIALIZE USER STORE LISTENER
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

  function initializeSecurity() {
    if (initialized) return;

    initialized = true;

    const userStore = window.U9User;

    if (!userStore) {
      content.innerHTML = `
        <div class="u9-security-loading">
          Waiting for user authentication...
        </div>
      `;
      return;
    }

    // Subscribe to the existing U9 authentication store.
    if (typeof userStore.subscribe === "function") {
      const result = userStore.subscribe(handleUserUpdate);

      if (typeof result === "function") {
        unsubscribe = result;
      }
    }

    // Read current user without refreshing the session.
    const currentUser = getCurrentUser();

    if (currentUser) {
      cachedUser = currentUser;
      renderSecurity(currentUser);
    } else {
      content.innerHTML = `
        <div class="u9-security-loading">
          Loading security status...
        </div>
      `;
    }
  }

  // -------------------------------------------------
  // OPEN SECURITY PAGE
  // -------------------------------------------------

  document.addEventListener("click", function (event) {
    const button = event.target.closest(
      "#U9-profile-button-4"
    );

    if (!button) return;

    subpage = null;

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
