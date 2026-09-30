(function () {
  "use strict";

  var form = document.getElementById("reserve-form");
  if (!form) return;

  var completeBox = document.getElementById("reserve-complete");

  function normalizeForValidation(value) {
    return value
      .replace(/[０-９]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      })
      .replace(/[－‐―ー]/g, "-")
      .replace(/　/g, " ");
  }

  var fields = {
    name: {
      input: document.getElementById("name"),
      error: document.getElementById("name-error"),
      message: "お名前を入力してください。",
      validate: function (value) {
        return value.trim().length > 0;
      }
    },
    contact: {
      input: document.getElementById("contact"),
      error: document.getElementById("contact-error"),
      message: "電話番号またはメールアドレスを入力してください。",
      formatMessage: "電話番号は数字とハイフンで、メールアドレスは「@」を含めて入力してください。",
      validate: function (value) {
        return value.trim().length > 0;
      },
      validateFormat: function (value) {
        var v = normalizeForValidation(value.trim());
        var phonePattern = /^[0-9\-]+$/;
        var emailPattern = /^[^\s@]+@[^\s@]+$/;
        return phonePattern.test(v) || emailPattern.test(v);
      }
    },
    schedule: {
      input: document.getElementById("schedule"),
      error: document.getElementById("schedule-error"),
      message: "ご希望の日程を入力してください。",
      validate: function (value) {
        return value.trim().length > 0;
      }
    }
  };

  function showError(field, message) {
    field.input.setAttribute("aria-invalid", "true");
    var textEl = field.error.querySelector(".field-error__text");
    if (textEl) {
      textEl.textContent = message;
    } else {
      field.error.textContent = message;
    }
    field.error.hidden = false;
  }

  function clearError(field) {
    field.input.removeAttribute("aria-invalid");
    field.error.hidden = true;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var firstInvalid = null;
    var allValid = true;

    Object.keys(fields).forEach(function (key) {
      var field = fields[key];
      var value = field.input.value;
      var isValid = field.validate(value);
      var message = field.message;

      if (isValid && field.validateFormat) {
        isValid = field.validateFormat(value);
        message = field.formatMessage;
      }

      if (isValid) {
        clearError(field);
      } else {
        showError(field, message);
        allValid = false;
        if (!firstInvalid) firstInvalid = field.input;
      }
    });

    if (!allValid) {
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    /* プロトタイプのため実際には送信しない（fetch も form.submit() もしない） */
    form.hidden = true;
    if (completeBox) {
      completeBox.hidden = false;
      completeBox.focus();
    }
  });

  Object.keys(fields).forEach(function (key) {
    var field = fields[key];
    field.input.addEventListener("input", function () {
      if (field.input.getAttribute("aria-invalid") === "true") {
        clearError(field);
      }
    });
  });
})();
