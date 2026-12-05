/* =================================================
   U9 KYC APPLICATION
   Rendered as a Security (Profile Page 4) subpage.
   This file intentionally does not use Profile Page 5.
================================================= */
(function () {
  "use strict";

  if (window.U9KycApplication) return;

  const API_URL = "/api/kyc-api";
  const MAX_FILE_BYTES = 5 * 1024 * 1024;
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const previewUrls = new Map();
  let initializedRoot = null;
  let loadingStatus = false;

  function getToken() {
    try { return localStorage.getItem("u9_token") || ""; }
    catch (_) { return ""; }
  }

  async function apiRequest(payload, isFormData) {
    const headers = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const options = {
      method: "POST",
      headers,
      credentials: "include",
      cache: "no-store",
      body: payload
    };

    if (!isFormData) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(payload);
    }

    const response = await fetch(API_URL, options);
    let result;
    try { result = await response.json(); }
    catch (_) { throw new Error("The server returned an invalid response."); }

    if (!response.ok || result.success !== true) {
      throw new Error(result.error || `Request failed (${response.status}).`);
    }
    return result;
  }

  function initialize() {
    const root = document.getElementById("U9-kyc-application");
    if (!root || root === initializedRoot) return;
    initializedRoot = root;

    const formWrap = document.getElementById("U9-kyc-form-wrap");
    const form = document.getElementById("U9-kyc-form");
    const documentType = document.getElementById("U9-kyc-document-type");
    const frontInput = document.getElementById("U9-kyc-document-front");
    const backInput = document.getElementById("U9-kyc-document-back");
    const selfieInput = document.getElementById("U9-kyc-selfie");
    const holdingInput = document.getElementById("U9-kyc-holding-document");
    const backCard = document.getElementById("U9-kyc-back-card");
    const frontTitle = document.getElementById("U9-kyc-front-title");
    const frontHint = document.getElementById("U9-kyc-front-hint");
    const submitButton = document.getElementById("U9-kyc-submit");
    const formMessage = document.getElementById("U9-kyc-form-message");
    const statusDot = document.getElementById("U9-kyc-status-dot");
    const statusTitle = document.getElementById("U9-kyc-status-title");
    const statusDescription = document.getElementById("U9-kyc-status-description");
    const reviewNote = document.getElementById("U9-kyc-review-note");

    const previewMap = [
      { input: frontInput, preview: "U9-kyc-front-preview", name: "U9-kyc-front-name" },
      { input: backInput, preview: "U9-kyc-back-preview", name: "U9-kyc-back-name" },
      { input: selfieInput, preview: "U9-kyc-selfie-preview", name: "U9-kyc-selfie-name" },
      { input: holdingInput, preview: "U9-kyc-holding-preview", name: "U9-kyc-holding-name" }
    ];

    let statusLoaded = false;

    function setStatus(status, description, note) {
      const titles = {
        loading: "Checking verification status...",
        none: "KYC not submitted",
        pending: "Under review",
        approved: "Application approved",
        rejected: "Application rejected",
        error: "Unable to load KYC status"
      };
      if (statusDot) {
        statusDot.className = "";
        if (["pending", "approved", "rejected"].includes(status)) statusDot.classList.add(status);
      }
      if (statusTitle) statusTitle.textContent = titles[status] || "KYC status";
      if (statusDescription) statusDescription.textContent = description;
      if (reviewNote) {
        reviewNote.hidden = !note;
        reviewNote.textContent = note ? `Review note: ${note}` : "";
      }
    }

    function showFormMessage(message, type) {
      if (!formMessage) return;
      formMessage.textContent = message || "";
      formMessage.className = type || "";
    }

    function setFormVisible(visible) {
      if (formWrap) formWrap.hidden = !visible;
    }

    function formatDate(value) {
      if (!value) return "";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
    }

    async function loadStatus(force) {
      if (loadingStatus || (statusLoaded && !force)) return;
      loadingStatus = true;
      setFormVisible(false);
      setStatus("loading", "Please wait while we retrieve your latest application.");
      try {
        const result = await apiRequest({ action: "get_kyc_status" }, false);
        const application = result.application || null;
        if (!application) {
          setStatus("none", "You have not submitted a KYC application yet. Complete the form below to apply.");
          setFormVisible(true);
        } else if (application.status === "pending") {
          setStatus("pending",
            `Your application was submitted on ${formatDate(application.created_at)} and is waiting for manual review. You cannot submit another application while it is pending.`,
            application.review_note);
        } else if (application.status === "approved") {
          setStatus("approved", "Your KYC application has been approved. No further application is required.", application.review_note);
        } else if (application.status === "rejected") {
          setStatus("rejected",
            "Your previous application was rejected. Please review the note below and submit a new application with corrected information.",
            application.review_note);
          setFormVisible(true);
        } else {
          setStatus("error", "Your KYC status could not be recognized. Please contact support.");
        }
        statusLoaded = true;
      } catch (error) {
        setStatus("error", error.message || "Could not retrieve your KYC status.");
        setFormVisible(false);
      } finally {
        loadingStatus = false;
      }
    }

    function clearPreview(input) {
      const item = previewMap.find(entry => entry.input === input);
      if (!item) return;
      const oldUrl = previewUrls.get(input);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      previewUrls.delete(input);
      const preview = document.getElementById(item.preview);
      const name = document.getElementById(item.name);
      if (preview) preview.innerHTML = '<span class="U9-kyc-upload-placeholder">＋</span>';
      if (name) name.textContent = "JPG, PNG or WebP · Max 5 MB";
    }

    function handleFileChange(input) {
      const file = input.files && input.files[0];
      const item = previewMap.find(entry => entry.input === input);
      if (!item) return;
      clearPreview(input);
      if (!file) return;
      if (!ALLOWED_TYPES.includes(file.type)) {
        input.value = "";
        showFormMessage("Please choose a JPG, PNG or WebP image.", "error");
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        input.value = "";
        showFormMessage("Each image must be 5 MB or smaller.", "error");
        return;
      }
      const url = URL.createObjectURL(file);
      previewUrls.set(input, url);
      const preview = document.getElementById(item.preview);
      const name = document.getElementById(item.name);
      if (preview) {
        preview.innerHTML = "";
        const image = document.createElement("img");
        image.src = url;
        image.alt = "Selected KYC image preview";
        preview.appendChild(image);
      }
      if (name) name.textContent = file.name;
      showFormMessage("", "");
    }

    function updateDocumentType() {
      const isPassport = documentType.value === "passport";
      if (backCard) backCard.hidden = isPassport;
      if (backInput) {
        backInput.required = !isPassport;
        if (isPassport) {
          backInput.value = "";
          clearPreview(backInput);
        }
      }
      if (frontTitle) frontTitle.innerHTML = isPassport
        ? 'Passport — photo page <b>*</b>'
        : 'ID card — front <b>*</b>';
      if (frontHint) frontHint.textContent = isPassport
        ? "Upload the passport page showing your photo and personal details."
        : "Upload the front side of your ID card.";
    }

    function validateForm() {
      if (!form.reportValidity()) return false;
      const dateValue = document.getElementById("U9-kyc-date-of-birth").value;
      if (dateValue && dateValue > new Date().toISOString().slice(0, 10)) {
        showFormMessage("Date of birth cannot be in the future.", "error");
        return false;
      }
      const requiredFiles = [frontInput, selfieInput, holdingInput];
      if (documentType.value === "id_card") requiredFiles.push(backInput);
      for (const input of requiredFiles) {
        const file = input.files && input.files[0];
        if (!file) {
          showFormMessage("Please select all required images.", "error");
          input.focus();
          return false;
        }
        if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES) {
          showFormMessage("Images must be JPG, PNG or WebP and no larger than 5 MB each.", "error");
          input.focus();
          return false;
        }
      }
      return true;
    }

    async function handleSubmit(event) {
      event.preventDefault();
      showFormMessage("", "");
      if (!validateForm()) return;

      const formData = new FormData();
      formData.append("action", "submit_kyc");
      formData.append("document_type", documentType.value);
      formData.append("full_name", document.getElementById("U9-kyc-full-name").value.trim());
      formData.append("date_of_birth", document.getElementById("U9-kyc-date-of-birth").value);
      const nationality = document.getElementById("U9-kyc-nationality").value.trim();
      if (nationality) formData.append("nationality", nationality);
      formData.append("document_front", frontInput.files[0]);
      if (documentType.value === "id_card") formData.append("document_back", backInput.files[0]);
      formData.append("selfie", selfieInput.files[0]);
      formData.append("holding_document", holdingInput.files[0]);

      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";
      try {
        const result = await apiRequest(formData, true);
        showFormMessage(result.message || "Your KYC application has been submitted.", "success");
        form.reset();
        previewMap.forEach(item => clearPreview(item.input));
        updateDocumentType();
        statusLoaded = false;
        await loadStatus(true);
      } catch (error) {
        showFormMessage(error.message || "Could not submit your application.", "error");
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit KYC Application";
      }
    }

    previewMap.forEach(item => {
      if (item.input) item.input.addEventListener("change", () => handleFileChange(item.input));
    });
    if (documentType) documentType.addEventListener("change", updateDocumentType);
    if (form) form.addEventListener("submit", handleSubmit);

    updateDocumentType();
    const dateInput = document.getElementById("U9-kyc-date-of-birth");
    if (dateInput) dateInput.max = new Date().toISOString().slice(0, 10);
    loadStatus(true);
  }

  function openKycSubpage() {
    if (window.U9Security && typeof window.U9Security.openKycSubpage === "function") {
      window.U9Security.openKycSubpage();
    } else {
      console.warn("U9Security.openKycSubpage is not available.");
    }
  }

  // Keep the existing Deposit / Withdrawal Verify buttons working.
  document.addEventListener("click", function (event) {
    const button = event.target.closest(
      "#U9-profile-deposit-kyc-verify-button, #U9-profile-withdrawal-kyc-verify-button"
    );
    if (!button) return;
    event.preventDefault();
    openKycSubpage();
  });

  window.U9KycApplication = {
    initialize,
    refresh: function () {
      const root = document.getElementById("U9-kyc-application");
      if (root && root === initializedRoot) {
        initializedRoot = null;
        initialize();
      }
    },
    open: openKycSubpage
  };
})();
