/**
 * FlowCore Digital — Client Website Integration SDK
 * Version: 1.1.0
 * 
 * Automatically captures leads and renders responsive enquiry forms on client websites,
 * seamlessly inheriting the host website's CSS, fonts, and styles.
 */

(function (window, document) {
  "use strict";

  // Prevent multiple initializations
  if (window.FlowCore && window.FlowCore._initialized) {
    return;
  }

  // Detect script origin to default API URL
  var scriptTag = document.currentScript || (function () {
    var scripts = document.getElementsByTagName("script");
    return scripts[scripts.length - 1];
  })();

  var defaultApiUrl = "https://flow-core-digital-9gbr.vercel.app/api/intake";
  if (scriptTag && scriptTag.src) {
    try {
      var scriptUrl = new URL(scriptTag.src, window.location.href);
      if (scriptUrl.host.includes("flow-core") || scriptUrl.host.includes("localhost") || scriptUrl.host.includes("127.0.0.1")) {
        defaultApiUrl = scriptUrl.origin + "/api/intake";
      }
    } catch (e) {
      // Fallback to default
    }
  }

  // Security Helpers
  function _escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function _sanitizeId(str) {
    if (!str) return "field";
    return String(str).toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 50);
  }

  function _sanitizeUrl(url) {
    if (!url || typeof url !== "string") return "";
    var trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed.slice(0, 500);
    }
    return "";
  }

  function _sanitizeColor(color) {
    if (!color || typeof color !== "string") return null;
    var trimmed = color.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed) || /^rgba?\([0-9,.\s%]+\)$/i.test(trimmed)) {
      return trimmed.slice(0, 50);
    }
    return null;
  }

  var FlowCore = {
    version: "1.2.0",
    _initialized: false,
    _config: {},

    /**
     * Initializes the FlowCore integration
     * @param {Object} options Configuration options
     */
    init: function (options) {
      if (!options || !options.organizationSlug) {
        console.error("[FlowCore] Error: 'organizationSlug' is required in FlowCore.init()");
        return;
      }

      this._config = {
        organizationSlug: String(options.organizationSlug).trim().slice(0, 120),
        apiUrl: options.apiUrl || defaultApiUrl,
        container: options.container || "#flowcore-enquiry, #flowcore-form, [data-flowcore-form]",
        title: options.title !== undefined ? options.title : "Get in Touch",
        subtitle: options.subtitle !== undefined ? options.subtitle : "Fill in your details and our team will get back to you shortly.",
        buttonText: options.buttonText || "Send Enquiry",
        serviceOptions: options.services || [
          "General Enquiry",
          "Membership",
          "Personal Training",
          "Free Trial Session",
          "Weight Loss / Conditioning",
          "Group Classes"
        ],
        customFields: options.customFields || [],
        primaryColor: options.primaryColor || null,
        showServices: options.showServices !== false,
        source: options.source || "Website Enquiry Form",
        autoRender: options.autoRender !== false,
        captureExistingForms: options.captureExistingForms !== false,
        onSuccess: options.onSuccess || null,
        onError: options.onError || null,
        theme: options.theme || "auto", // auto, light, dark
      };

      this._initialized = true;

      // Inject minimal baseline styles that inherit host website typography & colors
      this._injectStyles();

      // Check DOM readiness
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
          FlowCore._mount();
        });
      } else {
        FlowCore._mount();
      }
    },

    /**
     * Mounts the form and sets up form listeners
     */
    _mount: function () {
      if (this._config.autoRender) {
        this.renderForm();
      }

      if (this._config.captureExistingForms) {
        this._setupExistingFormCapture();
      }
    },

    /**
     * Injects unopinionated, flexible CSS that naturally inherits host website font & styles
     */
    _injectStyles: function () {
      if (document.getElementById("flowcore-sdk-styles")) return;

      var style = document.createElement("style");
      style.id = "flowcore-sdk-styles";
      style.innerHTML = [
        ".flowcore-form-container {",
        "  font-family: inherit;",
        "  color: inherit;",
        "  box-sizing: border-box;",
        "  width: 100%;",
        "  max-width: 580px;",
        "  margin: 0 auto;",
        "  padding: 1.5rem;",
        "  border-radius: 1rem;",
        "  border: 1px solid rgba(0, 0, 0, 0.1);",
        "  background: rgba(255, 255, 255, 0.85);",
        "  backdrop-filter: blur(12px);",
        "  box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05);",
        "}",
        "@media (prefers-color-scheme: dark) {",
        "  .flowcore-form-container {",
        "    border-color: rgba(255, 255, 255, 0.12);",
        "    background: rgba(18, 24, 38, 0.85);",
        "  }",
        "}",
        ".flowcore-form-header { margin-bottom: 1.25rem; }",
        ".flowcore-form-title { font-family: inherit; font-size: 1.35rem; font-weight: 700; margin: 0 0 0.35rem 0; color: inherit; }",
        ".flowcore-form-subtitle { font-family: inherit; font-size: 0.9rem; opacity: 0.8; margin: 0; line-height: 1.4; }",
        ".flowcore-form-grid { display: flex; flex-direction: column; gap: 0.9rem; }",
        ".flowcore-field-group { display: flex; flex-direction: column; gap: 0.35rem; text-align: left; }",
        ".flowcore-label { font-family: inherit; font-size: 0.82rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.85; }",
        ".flowcore-input, .flowcore-select {",
        "  font-family: inherit;",
        "  font-size: 0.95rem;",
        "  color: inherit;",
        "  background: rgba(255, 255, 255, 0.9);",
        "  border: 1px solid rgba(0, 0, 0, 0.15);",
        "  border-radius: 0.65rem;",
        "  padding: 0.65rem 0.85rem;",
        "  outline: none;",
        "  box-sizing: border-box;",
        "  width: 100%;",
        "  transition: border-color 0.2s, box-shadow 0.2s;",
        "}",
        "@media (prefers-color-scheme: dark) {",
        "  .flowcore-input, .flowcore-select {",
        "    background: rgba(255, 255, 255, 0.06);",
        "    border-color: rgba(255, 255, 255, 0.15);",
        "  }",
        "}",
        ".flowcore-input:focus, .flowcore-select:focus {",
        "  border-color: #2563eb;",
        "  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);",
        "}",
        ".flowcore-row { display: grid; grid-template-columns: 1fr; gap: 0.9rem; }",
        "@media (min-width: 480px) { .flowcore-row { grid-template-columns: 1fr 1fr; } }",
        ".flowcore-submit-btn {",
        "  font-family: inherit;",
        "  font-size: 0.95rem;",
        "  font-weight: 600;",
        "  color: #ffffff;",
        "  background: #0284c7;",
        "  border: none;",
        "  border-radius: 0.65rem;",
        "  padding: 0.75rem 1.25rem;",
        "  cursor: pointer;",
        "  margin-top: 0.5rem;",
        "  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.3);",
        "  transition: background-color 0.15s, transform 0.05s;",
        "  display: flex;",
        "  align-items: center;",
        "  justify-content: center;",
        "  gap: 0.5rem;",
        "}",
        ".flowcore-submit-btn:hover { background: #0369a1; }",
        ".flowcore-submit-btn:active { transform: scale(0.99); }",
        ".flowcore-submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }",
        ".flowcore-brand-badge {",
        "  display: flex;",
        "  align-items: center;",
        "  justify-content: center;",
        "  gap: 0.4rem;",
        "  margin-top: 1.25rem;",
        "  padding-top: 0.85rem;",
        "  border-top: 1px solid rgba(0, 0, 0, 0.07);",
        "  font-size: 0.75rem;",
        "  opacity: 0.7;",
        "  text-decoration: none;",
        "  color: inherit;",
        "  transition: opacity 0.2s;",
        "}",
        "@media (prefers-color-scheme: dark) {",
        "  .flowcore-brand-badge { border-top-color: rgba(255, 255, 255, 0.08); }",
        "}",
        ".flowcore-brand-badge:hover { opacity: 1; }",
        ".flowcore-brand-logo { width: 14px; height: 14px; display: inline-block; vertical-align: middle; }",
        ".flowcore-alert {",
        "  padding: 0.85rem 1rem;",
        "  border-radius: 0.65rem;",
        "  font-size: 0.88rem;",
        "  margin-bottom: 0.75rem;",
        "  display: none;",
        "}",
        ".flowcore-alert-success {",
        "  background: rgba(16, 185, 129, 0.12);",
        "  border: 1px solid rgba(16, 185, 129, 0.3);",
        "  color: #065f46;",
        "  display: block;",
        "}",
        "@media (prefers-color-scheme: dark) {",
        "  .flowcore-alert-success { color: #34d399; }",
        "}",
        ".flowcore-alert-error {",
        "  background: rgba(239, 68, 68, 0.12);",
        "  border: 1px solid rgba(239, 68, 68, 0.3);",
        "  color: #991b1b;",
        "  display: block;",
        "}",
        "@media (prefers-color-scheme: dark) {",
        "  .flowcore-alert-error { color: #f87171; }",
        "}"
      ].join("\n");

      document.head.appendChild(style);
    },

    /**
     * Renders the enquiry form into the target container
     * @param {string|HTMLElement} target Optional container override
     */
    renderForm: function (target) {
      var containerSelector = target || this._config.container;
      var el = null;

      if (typeof containerSelector === "string") {
        el = document.querySelector(containerSelector);
      } else if (containerSelector && containerSelector.nodeType) {
        el = containerSelector;
      }

      if (!el) {
        // If no explicit container was found in HTML, look for #flowcore-enquiry or insert before current script
        el = document.getElementById("flowcore-enquiry") || document.getElementById("flowcore-form");
      }

      if (!el) {
        return; // Silent if no target container exists
      }

      var formId = "flowcore-form-" + Math.random().toString(36).substring(2, 9);
      var formMountedAt = Date.now();
      var config = this._config;

      var serviceOptionsHtml = "";
      if (config.showServices && config.serviceOptions && config.serviceOptions.length > 0) {
        serviceOptionsHtml = [
          '<div class="flowcore-field-group">',
          '  <label class="flowcore-label" for="' + formId + '-service">Service / Goal</label>',
          '  <select class="flowcore-select" id="' + formId + '-service" name="service" required>',
          config.serviceOptions.map(function (opt) {
            var safeOpt = _escapeHtml(opt);
            return '    <option value="' + safeOpt + '">' + safeOpt + '</option>';
          }).join("\n"),
          '  </select>',
          '</div>'
        ].join("\n");
      }

      var customFieldsHtml = "";
      if (config.customFields && Array.isArray(config.customFields)) {
        customFieldsHtml = config.customFields.map(function (field) {
          var reqAttr = field.required ? " required" : "";
          var reqMark = field.required ? " *" : "";
          var safeKey = _sanitizeId(field.id || "");
          var fieldId = formId + "-cf-" + safeKey;
          var safeLabel = _escapeHtml(field.label || field.id || "Field");
          var safePlaceholder = _escapeHtml(field.placeholder || "");

          if (field.type === "textarea") {
            return [
              '<div class="flowcore-field-group">',
              '  <label class="flowcore-label" for="' + fieldId + '">' + safeLabel + reqMark + '</label>',
              '  <textarea class="flowcore-input" id="' + fieldId + '" name="' + safeKey + '" rows="3" maxlength="2500" placeholder="' + safePlaceholder + '"' + reqAttr + ' style="resize: vertical; min-height: 70px;"></textarea>',
              '</div>'
            ].join("\n");
          } else if (field.type === "select" && field.options && field.options.length > 0) {
            return [
              '<div class="flowcore-field-group">',
              '  <label class="flowcore-label" for="' + fieldId + '">' + safeLabel + reqMark + '</label>',
              '  <select class="flowcore-select" id="' + fieldId + '" name="' + safeKey + '"' + reqAttr + '>',
              field.options.map(function (opt) {
                var safeOpt = _escapeHtml(opt);
                return '    <option value="' + safeOpt + '">' + safeOpt + '</option>';
              }).join("\n"),
              '  </select>',
              '</div>'
            ].join("\n");
          } else {
            return [
              '<div class="flowcore-field-group">',
              '  <label class="flowcore-label" for="' + fieldId + '">' + safeLabel + reqMark + '</label>',
              '  <input type="' + (field.type === 'date' ? 'date' : 'text') + '" class="flowcore-input" id="' + fieldId + '" name="' + safeKey + '" maxlength="250" placeholder="' + safePlaceholder + '"' + reqAttr + ' />',
              '</div>'
            ].join("\n");
          }
        }).join("\n");
      }

      var safeTitle = _escapeHtml(config.title);
      var safeSubtitle = _escapeHtml(config.subtitle);
      var safeButtonText = _escapeHtml(config.buttonText);

      var formHtml = [
        '<div class="flowcore-form-container">',
        (config.title ? [
          '  <div class="flowcore-form-header">',
          '    <h3 class="flowcore-form-title">' + safeTitle + '</h3>',
          (config.subtitle ? '    <p class="flowcore-form-subtitle">' + safeSubtitle + '</p>' : ''),
          '  </div>'
        ].join("\n") : ''),
        '  <div id="' + formId + '-feedback" class="flowcore-alert" role="alert"></div>',
        '  <form id="' + formId + '" class="flowcore-form-grid" novalidate>',
        '    <!-- Security Anti-Bot Honeypot -->',
        '    <div style="position: absolute !important; left: -9999px !important; top: -9999px !important; opacity: 0 !important; width: 0 !important; height: 0 !important; overflow: hidden !important; pointer-events: none !important;" aria-hidden="true" tabindex="-1">',
        '      <label for="' + formId + '-hp">Leave this field blank</label>',
        '      <input type="text" id="' + formId + '-hp" name="_fc_hp_check" tabindex="-1" autocomplete="off" value="" />',
        '    </div>',
        '    <div class="flowcore-field-group">',
        '      <label class="flowcore-label" for="' + formId + '-name">Your Full Name *</label>',
        '      <input type="text" class="flowcore-input" id="' + formId + '-name" name="name" maxlength="120" placeholder="John Doe" required autocomplete="name" />',
        '    </div>',
        '    <div class="flowcore-row">',
        '      <div class="flowcore-field-group">',
        '        <label class="flowcore-label" for="' + formId + '-phone">Phone Number</label>',
        '        <input type="tel" class="flowcore-input" id="' + formId + '-phone" name="phone" maxlength="40" placeholder="+1 (555) 000-0000" autocomplete="tel" />',
        '      </div>',
        '      <div class="flowcore-field-group">',
        '        <label class="flowcore-label" for="' + formId + '-email">Email Address</label>',
        '        <input type="email" class="flowcore-input" id="' + formId + '-email" name="email" maxlength="120" placeholder="john@example.com" autocomplete="email" />',
        '      </div>',
        '    </div>',
        serviceOptionsHtml,
        customFieldsHtml,
        '    <button type="submit" id="' + formId + '-submit" class="flowcore-submit-btn">',
        '      <span>' + safeButtonText + '</span>',
        '    </button>',
        '    <a href="https://flow-core-digital-9gbr.vercel.app" target="_blank" rel="noopener noreferrer" class="flowcore-brand-badge" title="Automated lead & follow-up engine by FlowCore Digital">',
        '      <svg class="flowcore-brand-logo" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">',
        '        <path d="M10 22c-3.314 0-6-2.686-6-6s2.686-6 6-6c3.5 0 4.5 4 6 6s2.5 6 6 6c3.314 0 6-2.686 6-6s-2.686-6-6-6" stroke="#0284c7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
        '      </svg>',
        '      <span>Powered by <strong>FlowCore</strong></span>',
        '    </a>',
        '  </form>',
        '</div>'
      ].join("\n");

      el.innerHTML = formHtml;

      var formElement = document.getElementById(formId);
      var feedbackElement = document.getElementById(formId + "-feedback");
      var submitButton = document.getElementById(formId + "-submit");

      var sanitizedPrimary = _sanitizeColor(config.primaryColor);
      if (sanitizedPrimary) {
        submitButton.style.backgroundColor = sanitizedPrimary;
      } else {
        var detectedTheme = FlowCore._extractWebsiteTheme();
        if (detectedTheme && detectedTheme.primaryColor) {
          submitButton.style.backgroundColor = detectedTheme.primaryColor;
        }
      }

      formElement.addEventListener("submit", function (e) {
        e.preventDefault();

        // Prevent double submit / race conditions
        if (formElement._isSubmitting) {
          return;
        }

        var nameInput = document.getElementById(formId + "-name");
        var phoneInput = document.getElementById(formId + "-phone");
        var emailInput = document.getElementById(formId + "-email");
        var serviceInput = document.getElementById(formId + "-service");
        var hpInput = document.getElementById(formId + "-hp");

        var nameVal = (nameInput ? nameInput.value : "").trim().slice(0, 120);
        var phoneVal = (phoneInput ? phoneInput.value : "").trim().slice(0, 40);
        var emailVal = (emailInput ? emailInput.value : "").trim().slice(0, 120);
        var serviceVal = (serviceInput ? serviceInput.value : "General Enquiry").trim().slice(0, 120);
        var hpVal = hpInput ? (hpInput.value || "").trim().slice(0, 100) : "";
        var elapsedMs = Math.max(0, Date.now() - formMountedAt);

        // Client-side validations
        if (!nameVal) {
          FlowCore._showFeedback(feedbackElement, "Please enter your full name.", "error");
          if (nameInput) nameInput.focus();
          return;
        }

        if (!phoneVal && !emailVal) {
          FlowCore._showFeedback(feedbackElement, "Please provide at least a phone number or email address.", "error");
          if (emailInput || phoneInput) (emailInput || phoneInput).focus();
          return;
        }

        // Collect custom fields
        var customFieldsData = {};
        var extractedNotes = "";
        if (config.customFields && Array.isArray(config.customFields)) {
          for (var i = 0; i < config.customFields.length; i++) {
            var cf = config.customFields[i];
            var safeKey = _sanitizeId(cf.id || "");
            var cfInput = document.getElementById(formId + "-cf-" + safeKey);
            var cfVal = cfInput ? (cfInput.value || "").trim().slice(0, 2500) : "";
            if (cf.required && !cfVal) {
              FlowCore._showFeedback(feedbackElement, "Please fill in " + _escapeHtml(cf.label || cf.id) + ".", "error");
              if (cfInput) cfInput.focus();
              return;
            }
            if (cfVal) {
              customFieldsData[safeKey] = cfVal;
              if (safeKey === "notes" || cf.type === "textarea") {
                extractedNotes = cfVal;
              }
            }
          }
        }

        // Prepare sanitized lead payload with bot detection tokens
        var payload = {
          organizationSlug: config.organizationSlug,
          name: nameVal,
          phone: phoneVal || undefined,
          email: emailVal || undefined,
          service: serviceVal,
          notes: extractedNotes || undefined,
          customFields: Object.keys(customFieldsData).length > 0 ? customFieldsData : undefined,
          source: String(config.source || "Website Form").slice(0, 120),
          honeypot: hpVal || undefined,
          elapsedMs: elapsedMs,
          branding: FlowCore._extractWebsiteTheme()
        };

        // UI loading state & submission lock
        formElement._isSubmitting = true;
        submitButton.disabled = true;
        var originalBtnHtml = submitButton.innerHTML;
        submitButton.innerHTML = '<span>Sending...</span>';

        FlowCore._sendIntake(payload, function (err, data) {
          formElement._isSubmitting = false;
          submitButton.disabled = false;
          submitButton.innerHTML = originalBtnHtml;

          if (err) {
            FlowCore._showFeedback(feedbackElement, err.message || "Failed to submit enquiry. Please try again.", "error");
            if (config.onError) config.onError(err);
          } else {
            FlowCore._showFeedback(feedbackElement, "✓ Thank you! We received your enquiry and will be in touch shortly.", "success");
            formElement.reset();
            formMountedAt = Date.now(); // Reset anti-bot timer for subsequent submissions
            if (config.onSuccess) config.onSuccess(data);
          }
        });
      });
    },

    /**
     * Intercepts existing HTML forms tagged with data-flowcore or class flowcore-form
     */
    _setupExistingFormCapture: function () {
      var existingForms = document.querySelectorAll("form[data-flowcore], form.flowcore-capture");
      var config = this._config;

      for (var i = 0; i < existingForms.length; i++) {
        (function (form) {
          if (form._flowcoreBound) return;
          form._flowcoreBound = true;

          form.addEventListener("submit", function () {
            var formData = new FormData(form);
            var name = formData.get("name") || formData.get("fullname") || formData.get("full_name") || "";
            var phone = formData.get("phone") || formData.get("tel") || formData.get("mobile") || "";
            var email = formData.get("email") || "";
            var service = formData.get("service") || formData.get("interest") || formData.get("message") || "Website Enquiry";

            var nameStr = String(name || "").trim().slice(0, 120);
            if (!nameStr) return; // Allow natural submission if mandatory name is missing

            var payload = {
              organizationSlug: config.organizationSlug,
              name: nameStr,
              phone: phone ? String(phone).trim().slice(0, 40) : undefined,
              email: email ? String(email).trim().slice(0, 120) : undefined,
              service: String(service || "Website Enquiry").trim().slice(0, 120),
              source: String(config.source || "Website Form").slice(0, 120),
              branding: FlowCore._extractWebsiteTheme()
            };

            // Non-blocking submission to FlowCore
            FlowCore._sendIntake(payload, function (err) {
              if (err) {
                console.warn("[FlowCore] Background capture error:", err);
              } else {
                console.info("[FlowCore] Lead captured successfully!");
              }
            });
          });
        })(existingForms[i]);
      }
    },

    /**
     * Sends the lead intake JSON payload to FlowCore API
     */
    _sendIntake: function (payload, callback) {
      var xhr = new XMLHttpRequest();
      xhr.open("POST", this._config.apiUrl, true);
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.setRequestHeader("Accept", "application/json");

      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
          if (xhr.status >= 200 && xhr.status < 300) {
            var res = null;
            try {
              res = JSON.parse(xhr.responseText);
            } catch (e) {
              res = { success: true };
            }
            callback(null, res);
          } else {
            var errMsg = "Failed to submit enquiry. Please try again.";
            try {
              var errObj = JSON.parse(xhr.responseText);
              if (errObj && errObj.error) errMsg = errObj.error;
            } catch (e) {}
            callback(new Error(errMsg));
          }
        }
      };

      xhr.onerror = function () {
        callback(new Error("Network connection error. Please check your connection."));
      };

      xhr.send(JSON.stringify(payload));
    },

    /**
     * Extracts host website theme colors and typography dynamically from the DOM and computed styles
     */
    _extractWebsiteTheme: function () {
      var config = this._config || {};
      var customTheme = config.theme || {};

      var theme = {
        primaryColor: _sanitizeColor(customTheme.primaryColor) || "",
        fontFamily: typeof customTheme.fontFamily === "string" ? customTheme.fontFamily.replace(/[<>"'`;{}]/g, "").trim().slice(0, 100) : "",
        backgroundColor: _sanitizeColor(customTheme.backgroundColor) || "",
        textColor: _sanitizeColor(customTheme.textColor) || "",
        logoUrl: _sanitizeUrl(customTheme.logoUrl)
      };

      try {
        // 1. Inspect computed body styles for font & surface
        var bodyStyle = window.getComputedStyle(document.body);
        if (bodyStyle) {
          if (!theme.fontFamily && bodyStyle.fontFamily) {
            theme.fontFamily = bodyStyle.fontFamily.split(",")[0].replace(/['"<>{};]/g, "").trim().slice(0, 100);
          }
          if (!theme.backgroundColor) {
            theme.backgroundColor = _sanitizeColor(bodyStyle.backgroundColor) || "";
          }
          if (!theme.textColor) {
            theme.textColor = _sanitizeColor(bodyStyle.color) || "";
          }
        }

        // 2. Inspect CSS variables for primary/brand color
        if (!theme.primaryColor) {
          var rootStyle = window.getComputedStyle(document.documentElement);
          var vars = [
            "--gym-primary",
            "--primary",
            "--primary-color",
            "--brand-primary",
            "--brand-color",
            "--brand",
            "--theme-primary",
            "--accent",
            "--accent-color",
            "--main-color"
          ];
          for (var i = 0; i < vars.length; i++) {
            var val = (rootStyle.getPropertyValue(vars[i]) || (bodyStyle ? bodyStyle.getPropertyValue(vars[i]) : "")).trim();
            var sanitizedVarColor = _sanitizeColor(val);
            if (sanitizedVarColor && val !== "transparent") {
              theme.primaryColor = sanitizedVarColor;
              break;
            }
          }
        }

        // 3. Inspect primary buttons, links, or nav elements if still not detected
        if (!theme.primaryColor || theme.primaryColor === "transparent") {
          var elements = document.querySelectorAll("button, .btn, .button, a[class*='btn'], a[class*='button'], header a[style*='color']");
          for (var j = 0; j < elements.length; j++) {
            var elStyle = window.getComputedStyle(elements[j]);
            var bg = elStyle.backgroundColor;
            var sanitizedBg = _sanitizeColor(bg);
            if (sanitizedBg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)" && bg !== "rgb(255, 255, 255)" && bg !== "rgb(0, 0, 0)") {
              theme.primaryColor = sanitizedBg;
              break;
            }
          }
        }

        // 4. Inspect site logo if present
        if (!theme.logoUrl) {
          var logoImg = document.querySelector("header img, .logo img, .brand img, img[alt*='logo' i], img[class*='logo' i]");
          if (logoImg && logoImg.src) {
            theme.logoUrl = _sanitizeUrl(logoImg.src);
          }
        }

        // Convert RGB/RGBA to HEX for reliable email client rendering
        if (theme.primaryColor && theme.primaryColor.indexOf("rgb") === 0) {
          theme.primaryColor = this._rgbToHex(theme.primaryColor) || theme.primaryColor;
        }
      } catch (e) {
        // Fallback gracefully
      }

      return theme;
    },

    /**
     * Converts rgb(r, g, b) string to 6-digit hex color
     */
    _rgbToHex: function (rgbStr) {
      try {
        var match = rgbStr.match(/\d+/g);
        if (match && match.length >= 3) {
          var r = parseInt(match[0], 10);
          var g = parseInt(match[1], 10);
          var b = parseInt(match[2], 10);
          return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        }
      } catch (e) {}
      return rgbStr;
    },

    /**
     * Helper to show alert feedback
     */
    _showFeedback: function (element, message, type) {
      if (!element) return;
      element.className = "flowcore-alert " + (type === "success" ? "flowcore-alert-success" : "flowcore-alert-error");
      element.textContent = message;
      element.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  // Expose to global window
  window.FlowCore = FlowCore;

})(window, document);
