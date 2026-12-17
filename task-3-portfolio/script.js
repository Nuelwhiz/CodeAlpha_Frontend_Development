// Set dynamic footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Scroll progress bar
const scrollProgress = document.getElementById("scrollProgress");
window.addEventListener("scroll", () => {
  const scrollTop = document.documentElement.scrollTop;
  const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  scrollProgress.style.width = `${percent}%`;
});

// Theme Toggle with localStorage persistence
const themeToggle = document.getElementById("themeToggle");
const htmlEl = document.documentElement;
const savedTheme = localStorage.getItem("nuelwhiz-theme") || "light";
htmlEl.setAttribute("data-theme", savedTheme);

themeToggle.addEventListener("click", () => {
  const nextTheme = htmlEl.getAttribute("data-theme") === "light" ? "dark" : "light";
  htmlEl.setAttribute("data-theme", nextTheme);
  localStorage.setItem("nuelwhiz-theme", nextTheme);
});

// Mobile menu toggle
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
menuToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => navLinks.classList.remove("open"));
});

// Scroll Reveal Animations
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

// Project Filtering
const filterBtns = document.querySelectorAll(".filter-btn");
const projectCards = document.querySelectorAll(".project-card");

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const filter = btn.dataset.filter;

    projectCards.forEach((card) => {
      const match = filter === "all" || card.dataset.category === filter;
      card.style.display = match ? "block" : "none";
    });
  });
});

// Case Study Modal Data
const projectsData = {
  markelo: {
    category: "EDTECH • CO-FOUNDER & ASSISTANT FRONTEND LEAD",
    title: "Markelo",
    description:
      "An AI-powered examination grading platform built to help African universities automate script processing, manage exceptions, and track student identities accurately.",
    highlights: [
      "Designed reusable layouts and role-based interfaces to eliminate UI duplication.",
      "Built the Exam Officer dashboard covering Scan Batches, Script Exception Queue, and Identity Registry.",
      "Collaborated closely with backend teammates on authentication and data flows."
    ],
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Redux Toolkit"],
    link: "https://markelo.ng"
  },
  emifex: {
    category: "E-COMMERCE • FRONTEND PROJECT",
    title: "Emifex",
    description:
      "A modern, responsive fashion e-commerce web application crafted for smooth mobile and desktop product discovery.",
    highlights: [
      "Implemented clean product grids, responsive navigation, and fast client-side transitions.",
      "Focused on balanced visual hierarchy and mobile-first ergonomics."
    ],
    tags: ["Next.js", "TypeScript", "Tailwind CSS"],
    link: "https://fashion-ecomerce-three.vercel.app"
  },
  portfolio: {
    category: "FULL-STACK • ANALYTICS & ADMIN",
    title: "Nuelwhiz Admin & Analytics",
    description:
      "A custom admin dashboard and visitor analytics system powering my personal portfolio with structured persistence and real-time visibility into engagement.",
    highlights: [
      "Modeled data cleanly with Prisma and PostgreSQL.",
      "Combined clean frontend reporting with server-side reliability."
    ],
    tags: ["Next.js", "TypeScript", "Prisma", "PostgreSQL"],
    link: "https://nuelwhiz.vercel.app/"
  }
};

// Modals
const projectModal = document.getElementById("projectModal");
const resumeModal = document.getElementById("resumeModal");

document.querySelectorAll(".view-project-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const data = projectsData[btn.dataset.project];
    if (!data) return;

    document.getElementById("modalCategory").textContent = data.category;
    document.getElementById("modalTitle").textContent = data.title;
    document.getElementById("modalDescription").textContent = data.description;
    document.getElementById("modalLink").href = data.link;

    document.getElementById("modalList").innerHTML = data.highlights
      .map((item) => `<li>${item}</li>`)
      .join("");

    document.getElementById("modalTags").innerHTML = data.tags
      .map((tag) => `<span>${tag}</span>`)
      .join("");

    projectModal.classList.add("open");
  });
});

document.getElementById("closeProjectModal").addEventListener("click", () => {
  projectModal.classList.remove("open");
});

document.getElementById("openResumeBtn").addEventListener("click", () => {
  resumeModal.classList.add("open");
});

document.getElementById("closeResumeModal").addEventListener("click", () => {
  resumeModal.classList.remove("open");
});

[projectModal, resumeModal].forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });
});

// Toast & Contact Form Validation
const toast = document.getElementById("toast");
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3200);
}

document.getElementById("contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const message = document.getElementById("message").value.trim();

  if (!name || !email || !message) {
    showToast("Please fill in all fields.");
    return;
  }

  e.target.reset();
  showToast(`Thanks, ${name}! Your message has been received.`);
});