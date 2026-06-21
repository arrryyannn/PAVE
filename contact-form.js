(function () {
  const STORAGE_KEY = "pave_waitlist_submitted";

  function getFormspreeUrl() {
    var formId = window.CONTACT_FORM_CONFIG.formspreeFormId;

    if (!formId || formId === "YOUR_FORM_ID") {
      throw new Error(
        "Form not set up yet. Add your Formspree form ID in js/contact-form-config.js"
      );
    }

    return "https://formspree.io/f/" + formId;
  }

  function parseFormspreeResponse(response) {
    return response.text().then(function (text) {
      var data = {};

      if (text) {
        try {
          data = JSON.parse(text);
        } catch (error) {
          if (!response.ok) {
            throw new Error("Something went wrong. Please try again.");
          }
          return {};
        }
      }

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong. Please try again.");
      }

      return data;
    });
  }

  function clearSubmittedOnRefresh() {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav && nav.type === "reload") {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  function isAlreadySubmitted() {
    return sessionStorage.getItem(STORAGE_KEY) === "true";
  }

  function markSubmitted() {
    sessionStorage.setItem(STORAGE_KEY, "true");
    document.querySelectorAll(".contact-form-overlay").forEach(showSuccessState);
  }

  function createTextField(name, label, options) {
    const wrapper = document.createElement("div");
    wrapper.className = "contact-field";

    const fieldLabel = document.createElement("label");
    fieldLabel.className = "contact-label";
    fieldLabel.htmlFor = name;
    fieldLabel.textContent = label;

    const input = document.createElement("input");
    input.type = options.type || "text";
    input.id = name;
    input.name = name;
    input.className = "contact-input";
    input.required = options.required !== false;
    input.autocomplete = options.autocomplete || "off";

    if (name === "phone") {
      input.inputMode = "numeric";
      input.pattern = "[0-9]+";
      input.addEventListener("input", function () {
        input.value = input.value.replace(/\D/g, "");
      });
    }

    if (name === "email") {
      input.type = "email";
      input.addEventListener("blur", function () {
        if (input.value && !input.value.includes("@")) {
          input.setCustomValidity("Please enter a valid email address with @.");
        } else {
          input.setCustomValidity("");
        }
      });
    }

    wrapper.appendChild(fieldLabel);
    wrapper.appendChild(input);
    return wrapper;
  }

  function createInstagramField() {
    const wrapper = document.createElement("div");
    wrapper.className = "contact-field";

    const fieldLabel = document.createElement("label");
    fieldLabel.className = "contact-label";
    fieldLabel.htmlFor = "instagram_handle";
    fieldLabel.textContent = "Instagram Handle";

    const prefixWrap = document.createElement("div");
    prefixWrap.className = "contact-input-prefix-wrap";

    const prefix = document.createElement("span");
    prefix.className = "contact-input-prefix";
    prefix.textContent = "@";
    prefix.setAttribute("aria-hidden", "true");

    const input = document.createElement("input");
    input.type = "text";
    input.id = "instagram_handle";
    input.name = "instagram_handle";
    input.className = "contact-input contact-input--prefixed";
    input.required = true;
    input.autocomplete = "off";
    input.placeholder = "username";

    prefixWrap.appendChild(prefix);
    prefixWrap.appendChild(input);
    wrapper.appendChild(fieldLabel);
    wrapper.appendChild(prefixWrap);
    return wrapper;
  }

  function createCheckboxGroup(label, name, options) {
    const wrapper = document.createElement("fieldset");
    wrapper.className = "contact-field contact-field--group";

    const legend = document.createElement("legend");
    legend.className = "contact-label";
    legend.textContent = label;

    const group = document.createElement("div");
    group.className = "contact-option-group";
    group.dataset.groupName = name;

    options.forEach(function (option) {
      const optionLabel = document.createElement("label");
      optionLabel.className = "contact-option";

      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = name;
      input.value = option;

      const text = document.createElement("span");
      text.textContent = option;

      optionLabel.appendChild(input);
      optionLabel.appendChild(text);
      group.appendChild(optionLabel);
    });

    wrapper.appendChild(legend);
    wrapper.appendChild(group);
    return wrapper;
  }

  function createRadioGroup(label, name, options) {
    const wrapper = document.createElement("fieldset");
    wrapper.className = "contact-field contact-field--group";

    const legend = document.createElement("legend");
    legend.className = "contact-label";
    legend.textContent = label;

    const group = document.createElement("div");
    group.className = "contact-option-group";
    group.dataset.groupName = name;

    options.forEach(function (option) {
      const optionLabel = document.createElement("label");
      optionLabel.className = "contact-option";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = option;
      input.required = true;

      const text = document.createElement("span");
      text.textContent = option;

      optionLabel.appendChild(input);
      optionLabel.appendChild(text);
      group.appendChild(optionLabel);
    });

    wrapper.appendChild(legend);
    wrapper.appendChild(group);
    return wrapper;
  }

  function createTextareaField(name, label) {
    const wrapper = document.createElement("div");
    wrapper.className = "contact-field";

    const fieldLabel = document.createElement("label");
    fieldLabel.className = "contact-label";
    fieldLabel.htmlFor = name;
    fieldLabel.textContent = label;

    const textarea = document.createElement("textarea");
    textarea.id = name;
    textarea.name = name;
    textarea.className = "contact-input contact-textarea";
    textarea.rows = 4;

    wrapper.appendChild(fieldLabel);
    wrapper.appendChild(textarea);
    return wrapper;
  }

  function validateForm(form) {
    const config = window.CONTACT_FORM_CONFIG;
    let valid = true;
    let message = "";

    const name = form.querySelector("#name");
    const email = form.querySelector("#email");
    const phone = form.querySelector("#phone");
    const city = form.querySelector("#city");
    const instagram = form.querySelector("#instagram_handle");
    const interests = form.querySelectorAll('input[name="interests"]:checked');
    const booking = form.querySelector('input[name="booking_timeline"]:checked');
    const hearAbout = form.querySelector('input[name="hear_about_us"]:checked');

    if (!name.value.trim()) {
      valid = false;
      message = "Please enter your name.";
    } else if (!email.value.trim() || !email.value.includes("@")) {
      valid = false;
      message = "Please enter a valid email address with @.";
    } else if (!phone.value.trim() || !/^\d+$/.test(phone.value.trim())) {
      valid = false;
      message = "Please enter a valid phone number (digits only).";
    } else if (!city.value.trim()) {
      valid = false;
      message = "Please enter your city.";
    } else if (interests.length === 0) {
      valid = false;
      message = "Please select at least one interest.";
    } else if (!booking) {
      valid = false;
      message = "Please select how soon you are looking to book.";
    } else if (!instagram.value.trim()) {
      valid = false;
      message = "Please enter your Instagram handle.";
    } else if (!hearAbout) {
      valid = false;
      message = "Please tell us how you heard about us.";
    }

    return { valid, message };
  }

  function collectFormData(form) {
    const interests = Array.from(
      form.querySelectorAll('input[name="interests"]:checked')
    ).map(function (input) {
      return input.value;
    });

    const booking = form.querySelector('input[name="booking_timeline"]:checked');
    const hearAbout = form.querySelector('input[name="hear_about_us"]:checked');
    const otherQuestions = form.querySelector("#other_questions");

    return {
      name: form.querySelector("#name").value.trim(),
      email: form.querySelector("#email").value.trim(),
      phone: form.querySelector("#phone").value.trim(),
      city: form.querySelector("#city").value.trim(),
      interests: interests,
      booking_timeline: booking ? booking.value : "",
      instagram_handle:
        "@" + form.querySelector("#instagram_handle").value.trim().replace(/^@+/, ""),
      hear_about_us: hearAbout ? hearAbout.value : "",
      other_questions: otherQuestions.value.trim(),
    };
  }

  function showSuccessState(slot) {
    const card = slot.querySelector(".contact-form-card");
    if (!card) return;

    card.classList.add("contact-form-card--submitted");
    const form = card.querySelector(".contact-form");
    const success = card.querySelector(".contact-success");

    if (form) form.style.display = "none";
    if (success) {
      success.hidden = false;
      requestAnimationFrame(function () {
        success.classList.add("contact-success--visible");
      });
    }
  }

  function buildFormCard(sourcePage) {
    const config = window.CONTACT_FORM_CONFIG;

    const card = document.createElement("div");
    card.className = "contact-form-card";

    const form = document.createElement("form");
    form.className = "contact-form";
    form.noValidate = true;

    form.appendChild(createTextField("name", "Name", { autocomplete: "name" }));
    form.appendChild(
      createTextField("email", "Email address", {
        type: "email",
        autocomplete: "email",
      })
    );
    form.appendChild(
      createTextField("phone", "Phone number", {
        type: "tel",
        autocomplete: "tel",
      })
    );
    form.appendChild(createTextField("city", "City", { autocomplete: "address-level2" }));
    form.appendChild(
      createCheckboxGroup(
        "What are you interested in?",
        "interests",
        config.interests
      )
    );
    form.appendChild(
      createRadioGroup(
        "How soon are you looking to book?",
        "booking_timeline",
        config.bookingTimeline
      )
    );
    form.appendChild(createInstagramField());
    form.appendChild(
      createRadioGroup(
        "How did you hear about us?",
        "hear_about_us",
        config.hearAboutUs
      )
    );
    form.appendChild(createTextareaField("other_questions", "Any other Questions"));

    const error = document.createElement("p");
    error.className = "contact-error";
    error.setAttribute("role", "alert");

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "contact-submit";
    submit.textContent = config.submitLabel;

    const disclaimer = document.createElement("p");
    disclaimer.className = "contact-disclaimer";
    disclaimer.textContent = config.disclaimer;

    form.appendChild(error);
    form.appendChild(submit);
    form.appendChild(disclaimer);

    const success = document.createElement("div");
    success.className = "contact-success";
    success.hidden = true;
    success.innerHTML =
      '<div class="contact-success-icon" aria-hidden="true">✓</div>' +
      '<p class="contact-success-title">You\'re on the list</p>' +
      '<p class="contact-success-text">Thank you for joining the PAVÉ waitlist. We\'ll be in touch soon.</p>';

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      error.textContent = "";

      if (isAlreadySubmitted()) {
        showSuccessState(card.parentElement);
        return;
      }

      const validation = validateForm(form);
      if (!validation.valid) {
        error.textContent = validation.message;
        return;
      }

      const fields = collectFormData(form);
      const payload = {
        source_page: sourcePage,
        name: fields.name,
        email: fields.email,
        phone: fields.phone,
        city: fields.city,
        interests: fields.interests.join("; "),
        booking_timeline: fields.booking_timeline,
        instagram_handle: fields.instagram_handle,
        hear_about_us: fields.hear_about_us,
        other_questions: fields.other_questions,
        _subject: "PAVÉ Waitlist — " + fields.name,
      };

      submit.disabled = true;
      submit.textContent = "Submitting...";

      fetch(getFormspreeUrl(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      })
        .then(parseFormspreeResponse)
        .then(function () {
          markSubmitted();
        })
        .catch(function (err) {
          error.textContent =
            err.message === "Failed to fetch"
              ? "Could not reach the form service. Check your internet connection and try again."
              : err.message;
          submit.disabled = false;
          submit.textContent = config.submitLabel;
        });
    });

    card.appendChild(form);
    card.appendChild(success);
    return card;
  }

  function initContactForms() {
    clearSubmittedOnRefresh();

    document.querySelectorAll(".contact-form-overlay").forEach(function (slot) {
      const sourcePage = slot.dataset.source || "unknown";
      slot.appendChild(buildFormCard(sourcePage));

      if (isAlreadySubmitted()) {
        showSuccessState(slot);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initContactForms);
  } else {
    initContactForms();
  }
})();
