// Store saved item ids across page visits.
const savedItems = new Set(JSON.parse(localStorage.getItem("fieldnoteSaved") || "[]"));

// Persist the saved set and update every saved counter.
function updateSavedUI() {
  const counters = document.querySelectorAll("#savedCount");
  counters.forEach((counter) => {
    counter.textContent = String(savedItems.size);
  });
  localStorage.setItem("fieldnoteSaved", JSON.stringify([...savedItems]));
  document.querySelectorAll("[data-save-id]").forEach((button) => {
    const isSaved = savedItems.has(button.dataset.saveId);
    button.setAttribute("aria-pressed", String(isSaved));
    if (button.classList.contains("card-save")) {
      button.textContent = isSaved ? "Saved" : "Save";
      button.classList.toggle("is-saved", isSaved);
    } else {
      button.textContent = isSaved ? "Saved place" : "Save place";
    }
  });
}

// Apply and remember the selected colour theme.
function setupThemeToggle() {
  const storedTheme = localStorage.getItem("fieldnoteTheme");
  const initialTheme = storedTheme || "light";
  document.documentElement.dataset.bsTheme = initialTheme;

  const themeButton = document.querySelector("#themeToggle");
  if (!themeButton) return;

  const syncThemeButton = () => {
    const isDark = document.documentElement.dataset.bsTheme === "dark";
    themeButton.textContent = isDark ? "Light mode" : "Dark mode";
    themeButton.setAttribute("aria-pressed", String(isDark));
  };

  themeButton.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.bsTheme === "dark" ? "light" : "dark";
    document.documentElement.dataset.bsTheme = nextTheme;
    localStorage.setItem("fieldnoteTheme", nextTheme);
    syncThemeButton();
  });
  syncThemeButton();
}

// Render catalogue cards and attach Save actions.
function renderCatalogue() {
  const grid = document.querySelector("#catalogueGrid");
  if (!grid || typeof catalogueItems === "undefined") return;

  const searchInput = document.querySelector("#catalogueSearch");
  const filters = document.querySelector("#categoryFilters");
  const resultCount = document.querySelector("#resultCount");
  const noResults = document.querySelector("#noResults");
  let activeCategory = "All";

  // Build category buttons from the data.
  const categories = ["All", ...new Set(catalogueItems.map((item) => item.category))];
  filters.innerHTML = categories.map((category) => (
    `<button class="filter-button${category === "All" ? " active" : ""}" type="button" data-category="${category}" aria-pressed="${category === "All"}">${category}</button>`
  )).join("");

  // Filter and search the catalogue each time input changes.
  function updateCatalogue() {
    const query = searchInput.value.trim().toLowerCase();
    const matches = catalogueItems.filter((item) => {
      const matchesCategory = activeCategory === "All" || item.category === activeCategory;
      const matchesSearch = !query || `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    grid.innerHTML = matches.map((item) => `
      <article class="catalogue-card">
        <img src="${item.image}" alt="${item.title}, ${item.category} in Toronto" loading="lazy">
        <div class="card-body">
          <div class="card-meta"><span>${item.category}</span><span>${item.rating} / 5</span></div>
          <h3>${item.title}</h3>
          <p>${item.description}</p>
          <div class="card-actions">
            <a class="btn btn-solid theme-primary" href="detail.html?id=${encodeURIComponent(item.id)}" aria-label="View details for ${item.title}">Details</a>
            <button class="btn card-save${savedItems.has(item.id) ? " is-saved" : ""}" type="button" data-save-id="${item.id}" aria-pressed="${savedItems.has(item.id)}">${savedItems.has(item.id) ? "Saved" : "Save"}</button>
          </div>
        </div>
      </article>
    `).join("");

    resultCount.textContent = `Showing ${matches.length} of ${catalogueItems.length} items`;
    noResults.hidden = matches.length !== 0;

    grid.querySelectorAll("[data-save-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.saveId;
        if (savedItems.has(id)) savedItems.delete(id);
        else savedItems.add(id);
        updateSavedUI();
      });
    });
  }

  searchInput.addEventListener("input", updateCatalogue);
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    filters.querySelectorAll("[data-category]").forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    updateCatalogue();
  });

  updateCatalogue();
}

// Open and close the native information dialog.
function setupDialog() {
  const dialog = document.querySelector("#infoDialog");
  if (!dialog) return;

  document.querySelectorAll("[data-bs-toggle=\"dialog\"]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    });
  });
  document.querySelectorAll("[data-dialog-close]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

// Populate the detail page from catalogue data and calculate open status.
function setupDetailPage() {
  const detailTitle = document.querySelector("#detailTitle");
  if (!detailTitle || typeof catalogueItems === "undefined") return;

  const params = new URLSearchParams(window.location.search);
  const item = catalogueItems.find((entry) => entry.id === params.get("id")) || catalogueItems[0];

  document.querySelector("#breadcrumbTitle").textContent = item.title;
  document.querySelector("#detailCategory").textContent = item.category;
  detailTitle.textContent = item.title;
  document.querySelector("#detailLead").textContent = item.description;
  document.querySelector("#detailDescription").textContent = item.description;
  document.querySelector("#detailNeighbourhood").textContent = item.neighbourhood;
  document.querySelector("#detailType").textContent = item.type;
  document.querySelector("#detailDuration").textContent = item.duration;
  document.querySelector("#detailRating").textContent = item.rating;
  document.querySelector("#detailPrice").textContent = item.price;
  const detailImage = document.querySelector("#detailImage");
  detailImage.src = item.image;
  detailImage.alt = `${item.title}, ${item.category} in Toronto`;

  const saveButton = document.querySelector("#detailSaveButton");
  saveButton.dataset.saveId = item.id;

  const hour = new Date().getHours();
  const openStatus = document.querySelector("#openStatus");
  const isOpen = hour >= 9 && hour < 18;
  openStatus.textContent = isOpen ? "Open now" : "Closed";
  openStatus.className = isOpen ? "status-open" : "status-closed";

  const readMoreButton = document.querySelector("#readMoreButton");
  const readMoreContent = document.querySelector("#readMoreContent");
  readMoreButton.addEventListener("click", () => {
    const isExpanded = readMoreButton.getAttribute("aria-expanded") === "true";
    readMoreButton.setAttribute("aria-expanded", String(!isExpanded));
    readMoreButton.textContent = isExpanded ? "Read more" : "Show less";
    readMoreContent.hidden = isExpanded;
  });

  saveButton.addEventListener("click", () => {
    if (savedItems.has(item.id)) savedItems.delete(item.id);
    else savedItems.add(item.id);
    updateSavedUI();
  });
  updateSavedUI();
}

// Validate the contact form and show field-level feedback.
function setupContactForm() {
  const form = document.querySelector("#contactForm");
  if (!form) return;

  const message = document.querySelector("#message");
  const characterCount = document.querySelector("#characterCount");
  message.addEventListener("input", () => {
    characterCount.textContent = `${message.value.length} / 500`;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let isValid = true;
    const fields = [
      { input: document.querySelector("#firstName"), error: "firstNameError" },
      { input: document.querySelector("#lastName"), error: "lastNameError" },
      { input: document.querySelector("#email"), error: "emailError" },
      { input: document.querySelector("#topic"), error: "topicError" },
      { input: document.querySelector("#message"), error: "messageError" },
      { input: document.querySelector("#consent"), error: "consentError" }
    ];

    fields.forEach(({ input, error }) => {
      const feedback = document.querySelector(`#${error}`);
      const fieldValid = input.checkValidity();
      input.classList.toggle("is-invalid", !fieldValid);
      input.classList.toggle("is-valid", fieldValid);
      feedback.style.display = fieldValid ? "none" : "block";
      if (!fieldValid) isValid = false;
    });

    const confirmation = document.querySelector("#confirmationMessage");
    if (!isValid) {
      confirmation.hidden = true;
      const firstInvalid = form.querySelector(".is-invalid");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const firstName = document.querySelector("#firstName").value.trim();
    confirmation.textContent = `Thanks, ${firstName}. Your message has been received.`;
    confirmation.hidden = false;
    form.reset();
    characterCount.textContent = "0 / 500";
  });
}

setupThemeToggle();
setupDialog();
renderCatalogue();
setupDetailPage();
setupContactForm();
updateSavedUI();
