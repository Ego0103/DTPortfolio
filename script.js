(function () {
  "use strict";

  // 1. Dynamic footer year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 2. Light / Dark theme toggle
  const themeToggle = document.getElementById("theme-toggle");
  const root = document.documentElement;

  function syncThemeButton() {
    if (!themeToggle) return;
    const isDark = root.getAttribute("data-theme") === "dark";
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  syncThemeButton();

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const isDark = root.getAttribute("data-theme") === "dark";
      const nextTheme = isDark ? "light" : "dark";
      if (nextTheme === "dark") {
        root.setAttribute("data-theme", "dark");
      } else {
        root.removeAttribute("data-theme");
      }
      try {
        localStorage.setItem("portfolio-theme", nextTheme);
      } catch (e) {}
      syncThemeButton();
    });
  }

  // 3. Mobile navigation drawer
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");

  if (menuToggle && mobileNav) {
    const closeMenu = () => {
      mobileNav.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = !mobileNav.hidden;
      mobileNav.hidden = isOpen;
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });
  }

  // 4. Project category filtering
  const filterButtons = document.querySelectorAll(".filter-btn");
  const projectCards = document.querySelectorAll(".project-card");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.getAttribute("data-filter");

      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      projectCards.forEach((card) => {
        const category = card.getAttribute("data-category");
        const matches = filter === "all" || category === filter;
        card.classList.toggle("is-hidden", !matches);
      });
    });
  });

  // 5. Toast helper & copy-to-clipboard email buttons
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  document.querySelectorAll(".copy-email-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const email = btn.getAttribute("data-email") || "";
      if (!email) return;

      try {
        await navigator.clipboard.writeText(email);
        showToast("Copied " + email + " to clipboard");
      } catch (err) {
        // Fallback for restricted contexts
        const input = document.createElement("input");
        input.value = email;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
        showToast("Copied " + email + " to clipboard");
      }
    });
  });

  // 6. Contact form validation + direct web submission via Web3Forms
  const contactForm = document.getElementById("contact-form");
  const formStatus = document.getElementById("form-status");
  const submitBtn = document.getElementById("contact-submit");

  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      formStatus.classList.remove("is-error", "is-success");

      const name = contactForm.elements.namedItem("name").value.trim();
      const email = contactForm.elements.namedItem("email").value.trim();
      const message = contactForm.elements.namedItem("message").value.trim();

      if (!name || !email || !message) {
        formStatus.textContent = "Please fill out all fields before sending.";
        formStatus.classList.add("is-error");
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        formStatus.textContent = "Please enter a valid email address.";
        formStatus.classList.add("is-error");
        return;
      }

      const recipient =
        contactForm.getAttribute("data-recipient") || "dijaybernal1221@gmail.com";
      const accessKeyInput = contactForm.elements.namedItem("access_key");
      const fromNameInput = contactForm.elements.namedItem("from_name");
      const botcheckInput = contactForm.elements.namedItem("botcheck");

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }
      formStatus.textContent = "Sending your message...";

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      try {
        const response = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key:
              accessKeyInput && accessKeyInput.value
                ? accessKeyInput.value
                : "741cbef3-1c61-4f95-90b0-b4d87bbf0f64",
            subject: "Portfolio inquiry from " + name,
            from_name: fromNameInput ? fromNameInput.value : "Portfolio Contact Form",
            name: name,
            email: email,
            message: message,
            botcheck: botcheckInput ? botcheckInput.checked : false,
          }),
          signal: controller.signal,
        });

        const rawText = await response.text();
        let result = {};
        try {
          result = rawText ? JSON.parse(rawText) : {};
        } catch (parseErr) {
          result = {};
        }

        if (response.ok && result.success === true) {
          formStatus.textContent = "Message sent! Thank you for reaching out.";
          formStatus.classList.add("is-success");
          showToast("Message sent to " + recipient);
          contactForm.reset();
        } else {
          formStatus.textContent =
            result.message ||
            "Could not send message right now. Please try again or email directly.";
          formStatus.classList.add("is-error");
        }
      } catch (err) {
        if (err && err.name === "AbortError") {
          formStatus.textContent =
            "Request timed out. Please try again or email directly.";
        } else {
          formStatus.textContent =
            "Network error while sending. Please check your connection or email directly.";
        }
        formStatus.classList.add("is-error");
      } finally {
        clearTimeout(timeoutId);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Send message";
        }
      }
    });
  }

  // 7. Hero portrait fallback when assets/profile.jpg hasn't been added yet
  const heroPhoto = document.getElementById("hero-photo");
  const heroPhotoFrame = document.getElementById("hero-photo-frame");

  if (heroPhoto && heroPhotoFrame) {
    const showMissingState = () => heroPhotoFrame.classList.add("is-missing");
    const showLoadedState = () => heroPhotoFrame.classList.remove("is-missing");

    heroPhoto.addEventListener("error", showMissingState);
    heroPhoto.addEventListener("load", showLoadedState);

    if (heroPhoto.complete && heroPhoto.naturalWidth === 0) {
      showMissingState();
    }
  }

  // 8. Subtle scroll reveal
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
})();
