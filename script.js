const eventDate = new Date("2027-01-15T08:00:00+07:00").getTime();
const supabaseUrl = "https://knolfapabiovqggvhtii.supabase.co";
const supabasePublishableKey = "sb_publishable_yd0ehqo0PVT80_kgYKxbxA_AxepAt9X";
const welcomeCover = document.getElementById("welcome-cover");
const pageShell = document.querySelector(".page-shell");
const openInvitationButton = document.getElementById("open-invitation");
const backgroundMusic = document.getElementById("background-music");
const musicToggle = document.getElementById("music-toggle");
const musicStatus = document.getElementById("music-status");

if (welcomeCover && pageShell) {
  document.body.classList.add("welcome-locked");
  pageShell.setAttribute("aria-hidden", "true");
}

document.documentElement.classList.add("js");
const liveClock = document.getElementById("live-clock");
const recipientName = new URLSearchParams(window.location.search).get("nama");
const countdownParts = {
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds")
};

if (recipientName && recipientName.trim()) {
  const name = recipientName.trim();
  document.getElementById("guest-name").textContent = name;
  document.getElementById("guest-name-inline").textContent = name;
  document.getElementById("rsvp-name").value = name;
  document.getElementById("welcome-name").textContent = name;
}

if (welcomeCover && pageShell && openInvitationButton) {
  openInvitationButton.focus();
  openInvitationButton.addEventListener("click", function () {
    openInvitationButton.disabled = true;
    welcomeCover.classList.add("is-closing");
    window.setTimeout(function () {
      welcomeCover.hidden = true;
      document.body.classList.remove("welcome-locked");
      pageShell.removeAttribute("aria-hidden");
      document.getElementById("beranda").focus({ preventScroll: true });
    }, 420);
  });
}

function updateMusicButton(isPlaying) {
  const musicSymbol = musicToggle.querySelector(".music-symbol");
  const musicLabel = musicToggle.querySelector(".music-label");
  const buttonLabel = isPlaying ? "Jeda musik latar" : "Putar musik latar";

  musicToggle.classList.toggle("is-playing", isPlaying);
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", buttonLabel);
  musicToggle.title = buttonLabel;
  musicSymbol.textContent = isPlaying ? "Ⅱ" : "▶";
  musicLabel.textContent = isPlaying ? "Jeda musik" : "Putar musik";
}

musicToggle.addEventListener("click", function () {
  if (backgroundMusic.paused) {
    backgroundMusic.play().catch(function (error) {
      if (error.name === "AbortError" && backgroundMusic.paused) {
        return;
      }

      updateMusicButton(false);
      musicStatus.textContent = "Musik latar tidak dapat diputar. Periksa file audio dan coba lagi.";
      console.error("Gagal memutar musik latar:", error);
    });
  } else {
    backgroundMusic.pause();
    updateMusicButton(false);
    musicStatus.textContent = "Musik latar dijeda.";
  }
});

backgroundMusic.addEventListener("play", function () {
  updateMusicButton(true);
  musicStatus.textContent = "Musik latar diputar.";
});

backgroundMusic.addEventListener("pause", function () {
  updateMusicButton(false);
  musicStatus.textContent = "Musik latar dijeda.";
});

const rsvpForm = document.getElementById("rsvp-form");
const rsvpStatus = document.getElementById("rsvp-status");
const rsvpSubmitButton = rsvpForm.querySelector('button[type="submit"]');
const publicRsvpStatus = document.getElementById("public-rsvp-status");
const publicRsvpList = document.getElementById("public-rsvp-list");
const refreshPublicRsvpsButton = document.getElementById("refresh-public-rsvps");

async function loadPublicRsvps() {
  refreshPublicRsvpsButton.disabled = true;
  publicRsvpStatus.textContent = "Memuat daftar konfirmasi...";

  try {
    const response = await fetch(
      supabaseUrl + "/rest/v1/konfirmasi_publik?select=nama,kehadiran,pesan&order=nama.asc",
      {
        headers: {
          apikey: supabasePublishableKey,
          Authorization: "Bearer " + supabasePublishableKey
        }
      }
    );

    if (!response.ok) {
      const errorDetails = await response.text();
      throw new Error("HTTP " + response.status + (errorDetails ? ": " + errorDetails : ""));
    }

    const entries = await response.json();
    if (!Array.isArray(entries)) {
      throw new Error("Respons daftar konfirmasi bukan berupa daftar.");
    }

    const invalidEntry = entries.find(function (entry) {
      return !entry ||
        typeof entry.nama !== "string" ||
        !entry.nama.trim() ||
        (entry.kehadiran !== "hadir" && entry.kehadiran !== "tidak-hadir") ||
        (entry.pesan !== null && typeof entry.pesan !== "string");
    });
    if (invalidEntry) {
      throw new Error("Ada data konfirmasi dengan format yang tidak valid.");
    }

    const listItems = document.createDocumentFragment();
    entries.forEach(function (entry) {
      const item = document.createElement("li");
      item.className = "public-rsvp-item";

      const heading = document.createElement("div");
      heading.className = "public-rsvp-item-heading";

      const name = document.createElement("span");
      name.className = "public-rsvp-name";
      name.textContent = entry.nama.trim();

      const attendance = document.createElement("span");
      attendance.className = "public-rsvp-attendance";
      attendance.textContent = entry.kehadiran === "hadir" ? "Hadir" : "Tidak hadir";
      if (entry.kehadiran === "tidak-hadir") {
        attendance.classList.add("is-not-attending");
      }

      heading.append(name, attendance);
      item.appendChild(heading);

      if (entry.pesan && entry.pesan.trim()) {
        const message = document.createElement("p");
        message.className = "public-rsvp-message";
        message.textContent = entry.pesan.trim();
        item.appendChild(message);
      }

      listItems.appendChild(item);
    });

    publicRsvpList.replaceChildren(listItems);
    publicRsvpStatus.textContent = entries.length
      ? "Menampilkan " + entries.length + " konfirmasi yang menyetujui publikasi."
      : "Belum ada konfirmasi yang menyetujui untuk ditampilkan.";
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    publicRsvpStatus.textContent = "Daftar konfirmasi belum dapat dimuat. Silakan coba lagi nanti.";
    console.error("Gagal memuat daftar konfirmasi publik:", detail);
  } finally {
    refreshPublicRsvpsButton.disabled = false;
  }
}

refreshPublicRsvpsButton.addEventListener("click", loadPublicRsvps);
loadPublicRsvps();

rsvpForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  const formData = new FormData(rsvpForm);
  const payload = {
    nama: String(formData.get("nama") || "").trim(),
    kehadiran: formData.get("kehadiran"),
    pesan: String(formData.get("pesan") || "").trim() || null,
    tampilkan_publik: formData.get("tampilkan_publik") === "on"
  };

  if (!payload.nama) {
    rsvpStatus.textContent = "Nama lengkap wajib diisi.";
    rsvpStatus.classList.add("is-error");
    return;
  }

  if (!payload.tampilkan_publik) {
    rsvpStatus.textContent = "Persetujuan publikasi wajib dicentang sebelum mengirim.";
    rsvpStatus.classList.add("is-error");
    return;
  }

  rsvpSubmitButton.disabled = true;
  rsvpStatus.classList.remove("is-error");
  rsvpStatus.textContent = "Mengirim konfirmasi...";

  try {
    const response = await fetch(supabaseUrl + "/rest/v1/konfirmasi_kehadiran", {
      method: "POST",
      headers: {
        apikey: supabasePublishableKey,
        Authorization: "Bearer " + supabasePublishableKey,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorDetails = await response.text();
      throw new Error("HTTP " + response.status + (errorDetails ? ": " + errorDetails : ""));
    }

    rsvpStatus.textContent = "Terima kasih! Konfirmasi kehadiran berhasil disimpan.";
    rsvpForm.reset();
    document.getElementById("rsvp-name").value =
      recipientName && recipientName.trim() ? recipientName.trim() : payload.nama;
    await loadPublicRsvps();
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    rsvpStatus.textContent =
      "Konfirmasi gagal disimpan. Periksa koneksi, tabel, dan kebijakan RLS. Detail: " + detail;
    rsvpStatus.classList.add("is-error");
    console.error("Gagal menyimpan konfirmasi RSVP:", error);
  } finally {
    rsvpSubmitButton.disabled = false;
  }
});

function updateCountdown() {
  const remaining = eventDate - Date.now();

  if (remaining <= 0) {
    document.getElementById("countdown").innerHTML = "<strong>Hari latihan gabungan telah tiba!</strong>";
    return;
  }

  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining % 86400000) / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  countdownParts.days.textContent = String(days).padStart(2, "0");
  countdownParts.hours.textContent = String(hours).padStart(2, "0");
  countdownParts.minutes.textContent = String(minutes).padStart(2, "0");
  countdownParts.seconds.textContent = String(seconds).padStart(2, "0");
}

function updateClock() {
  liveClock.textContent = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).format(new Date()) + " WIB";
}

updateCountdown();
updateClock();
window.setInterval(updateCountdown, 1000);
window.setInterval(updateClock, 1000);

const revealElements = document.querySelectorAll(".reveal");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (prefersReducedMotion || !("IntersectionObserver" in window)) {
  revealElements.forEach(function (element) {
    element.classList.add("is-visible");
  });
} else {
  const revealObserver = new IntersectionObserver(function (entries, observer) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealElements.forEach(function (element) {
    revealObserver.observe(element);
  });
}

const galleryCarousel = document.getElementById("gallery-carousel");

if (galleryCarousel) {
  const gallerySlides = Array.from(galleryCarousel.querySelectorAll(".gallery-slide"));
  const galleryIndicators = Array.from(galleryCarousel.querySelectorAll(".gallery-indicator"));
  const galleryCounter = document.getElementById("gallery-counter");
  let activeGallerySlide = 0;

  function showGallerySlide(index) {
    activeGallerySlide = (index + gallerySlides.length) % gallerySlides.length;
    gallerySlides.forEach(function (slide, slideIndex) {
      const isActive = slideIndex === activeGallerySlide;
      slide.classList.toggle("is-active", isActive);
      slide.setAttribute("aria-hidden", String(!isActive));
      slide.setAttribute("aria-label", (slideIndex + 1) + " dari " + gallerySlides.length);
    });
    galleryIndicators.forEach(function (indicator, slideIndex) {
      const isActive = slideIndex === activeGallerySlide;
      indicator.classList.toggle("is-active", isActive);
      indicator.setAttribute("aria-pressed", String(isActive));
    });
    galleryCounter.textContent =
      String(activeGallerySlide + 1).padStart(2, "0") + " / " +
      String(gallerySlides.length).padStart(2, "0");
  }

  document.getElementById("gallery-previous").addEventListener("click", function () {
    showGallerySlide(activeGallerySlide - 1);
  });
  document.getElementById("gallery-next").addEventListener("click", function () {
    showGallerySlide(activeGallerySlide + 1);
  });
  galleryIndicators.forEach(function (indicator) {
    indicator.addEventListener("click", function () {
      showGallerySlide(Number(indicator.dataset.slideIndex));
    });
  });
  galleryCarousel.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showGallerySlide(activeGallerySlide - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showGallerySlide(activeGallerySlide + 1);
    }
  });
}
