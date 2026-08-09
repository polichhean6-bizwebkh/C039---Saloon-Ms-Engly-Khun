/* ==========================================================================
   Ms. Engly Khun Salon — Public Website Script
   Handles: mobile nav, service rendering, booking form -> localStorage
   ========================================================================== */

(function () {
  "use strict";

  /* ---------- Service catalogue (shared "shape" with dashboard demo) ---------- */
  // Image paths are relative to index.html ("./assets/images/...")
  const SERVICES = [
    {
      id: "hair-cut",
      name: "Hair Cut & Styling",
      category: "Hair Styling",
      desc: "Precision cut and styling tailored to your face shape and lifestyle.",
      duration: "45 min",
      price: 8,
      img: "./assets/images/02.png"
    },
    {
      id: "hair-color",
      name: "Hair Coloring",
      category: "Hair Coloring",
      desc: "Vibrant, long-lasting color using premium, hair-friendly formulas.",
      duration: "90 min",
      price: 25,
      img: "./assets/images/Service 01.png"
    },
    {
      id: "hair-treatment",
      name: "Hair Treatment",
      category: "Hair Treatment",
      desc: "Deep nourishing treatment to repair and restore hair health.",
      duration: "60 min",
      price: 18,
      img: "./assets/images/Service 01.png"
    },
    {
      id: "hair-wash",
      name: "Hair Wash / Scalp Care",
      category: "Scalp Care",
      desc: "Relaxing scalp massage and wash for a refreshed, healthy scalp.",
      duration: "30 min",
      price: 5,
      img: "./assets/images/Service 04.png"
    },
    {
      id: "makeup",
      name: "Makeup",
      category: "Makeup",
      desc: "Flawless makeup application for events, photos, or everyday glam.",
      duration: "60 min",
      price: 20,
      img: "./assets/images/Service 03.png"
    },
    {
      id: "manicure",
      name: "Manicure",
      category: "Nail Care",
      desc: "Complete nail shaping, cuticle care, and polish of your choice.",
      duration: "40 min",
      price: 7,
      img: "./assets/images/05.png"
    },
    {
      id: "pedicure",
      name: "Pedicure",
      category: "Nail Care",
      desc: "Soothing foot soak, exfoliation, and polish for happy feet.",
      duration: "50 min",
      price: 9,
      img: "./assets/images/Service 05.png"
    },
    {
      id: "facial",
      name: "Facial Treatment",
      category: "Facial",
      desc: "Cleansing, exfoliating facial to reveal fresh, glowing skin.",
      duration: "60 min",
      price: 22,
      img: "./assets/images/06.png"
    },
    {
      id: "lash-brow",
      name: "Lash / Brow Beauty",
      category: "Facial",
      desc: "Lash lift and brow shaping for a naturally beautiful frame.",
      duration: "45 min",
      price: 15,
      img: "./assets/images/Service 06.png"
    }
  ];

  const STORAGE_KEY = "c039_salon_bookings";

  /* ---------- Mobile Nav ---------- */
  const menuToggle = document.getElementById("menuToggle");
  const nav = document.getElementById("nav");
  menuToggle.addEventListener("click", () => {
    nav.classList.toggle("open");
  });
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => nav.classList.remove("open"))
  );

  /* ---------- Render Services ---------- */
  const grid = document.getElementById("servicesGrid");
  const serviceSelect = document.getElementById("service");

  SERVICES.forEach((s) => {
    // Card
    const card = document.createElement("div");
    card.className = "service-card";
    card.innerHTML = `
      <div class="service-img"><img src="${s.img}" alt="${s.name}"></div>
      <div class="service-body">
        <h3>${s.name}</h3>
        <p class="service-desc">${s.desc}</p>
        <div class="service-meta">
          <span>⏱ ${s.duration}</span>
          <span class="price">$${s.price}</span>
        </div>
        <button class="service-book-btn" data-service="${s.name}">Book This Service</button>
      </div>
    `;
    grid.appendChild(card);

    // Option
    const opt = document.createElement("option");
    opt.value = s.name;
    opt.textContent = `${s.name} — $${s.price}`;
    serviceSelect.appendChild(opt);
  });

  // Clicking "Book This Service" scrolls to booking form and preselects service
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".service-book-btn");
    if (!btn) return;
    serviceSelect.value = btn.dataset.service;
    document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------- Booking Form -> localStorage ---------- */
  const form = document.getElementById("bookingForm");
  const successBox = document.getElementById("bookingSuccess");

  function loadBookings() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveBooking(booking) {
    const bookings = loadBookings();
    bookings.push(booking);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  }

  function genBookingId() {
    const bookings = loadBookings();
    const maxNum = bookings.reduce((max, b) => {
      const m = /BK-?(\d+)/.exec(b.id || "");
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 100); // start high so it never collides with seeded dashboard data (BK-001..BK-0xx)
    return "BK-" + String(maxNum + 1).padStart(3, "0");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const serviceName = document.getElementById("service").value;
    const serviceObj = SERVICES.find((s) => s.name === serviceName);

    const booking = {
      id: genBookingId(),
      customerName: document.getElementById("custName").value.trim(),
      phone: document.getElementById("custPhone").value.trim(),
      service: serviceName,
      price: serviceObj ? serviceObj.price : 0,
      staff: document.getElementById("staff").value || "Any Available",
      date: document.getElementById("bookDate").value,
      time: document.getElementById("bookTime").value,
      source: "Website",
      status: "New",
      notes: document.getElementById("notes").value.trim(),
      createdAt: new Date().toISOString()
    };

    saveBooking(booking);

    // Show success, hide form
    form.style.display = "none";
    successBox.classList.add("show");
  });

  document.getElementById("bookAnother").addEventListener("click", () => {
    form.reset();
    form.style.display = "block";
    successBox.classList.remove("show");
  });

  /* ---------- Set min date on date input to today ---------- */
  const dateInput = document.getElementById("bookDate");
  const today = new Date().toISOString().split("T")[0];
  dateInput.setAttribute("min", today);
})();
