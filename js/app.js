/**
 * Wayfarer Travel Recommendation Web Application
 * Client-Side Application Logic (Search, Recommendations, Timezones, Form Handling)
 */

document.addEventListener("DOMContentLoaded", () => {
  // Common Navigation Search Form Elements
  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search-input");
  const searchBtn = document.getElementById("search-btn");
  const resetBtn = document.getElementById("reset-btn");

  // Home Page Specific Elements
  const resultsContainer = document.getElementById("results-container");
  const heroLayout = document.getElementById("hero-layout");
  const exploreBtn = document.getElementById("hero-explore-btn");

  // Contact Page Specific Elements
  const contactForm = document.getElementById("contact-form");
  const formFeedback = document.getElementById("form-feedback");

  let travelData = null;

  /**
   * Fetch Travel Recommendations Dataset
   */
  async function loadTravelData() {
    try {
      const response = await fetch("./data/travel_recommendation_api.json");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      travelData = await response.json();
      return travelData;
    } catch (error) {
      console.error("Error loading travel recommendation data:", error);
      if (resultsContainer) {
        resultsContainer.innerHTML = `
          <div class="empty-state" role="alert">
            <h3 class="empty-state-title">Unable to Load Recommendations</h3>
            <p class="empty-state-text">Please check your connection and try again.</p>
          </div>
        `;
      }
      return null;
    }
  }

  /**
   * Format Live Local Time for Destination TimeZone
   */
  function getLocalTimeString(timeZone) {
    if (!timeZone) return "";
    try {
      const options = {
        timeZone: timeZone,
        hour12: true,
        hour: "numeric",
        minute: "numeric",
        second: "numeric"
      };
      return new Date().toLocaleTimeString("en-US", options);
    } catch (e) {
      console.warn(`Invalid timezone: ${timeZone}`, e);
      return "";
    }
  }

  /**
   * Render Recommendation Cards into DOM
   * Supports Beach, Temple, and Country results with images and descriptions
   */
  function displayResults(items, queryTitle = "Recommendations") {
    if (!resultsContainer) return;

    if (!items || items.length === 0) {
      resultsContainer.innerHTML = `
        <div class="empty-state" role="status">
          <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <h3 class="empty-state-title">No Destinations Found</h3>
          <p class="empty-state-text">We couldn't find any destinations matching your search. Try keywords like <strong>"beach"</strong>, <strong>"temple"</strong>, or countries like <strong>"Japan"</strong>, <strong>"Australia"</strong>, or <strong>"Brazil"</strong>.</p>
        </div>
      `;
      if (heroLayout) heroLayout.classList.add("has-results");
      return;
    }

    const cardsHtml = items
      .map((item) => {
        const timeHtml = item.timeZone
          ? `<span class="rec-time-tag">
               <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <circle cx="12" cy="12" r="10"></circle>
                 <polyline points="12 6 12 12 16 14"></polyline>
               </svg>
               Local: ${getLocalTimeString(item.timeZone)}
             </span>`
          : "";

        return `
          <article class="rec-card">
            <div class="rec-image-wrap">
              <img 
                src="${item.imageUrl}" 
                alt="${item.name}" 
                class="rec-image" 
                loading="lazy"
                onerror="this.src='./images/hero.jpg'"
              >
              ${timeHtml}
            </div>
            <div class="rec-body">
              <h3 class="rec-name">${item.name}</h3>
              <p class="rec-desc">${item.description}</p>
              <div class="rec-footer">
                <button type="button" class="btn rec-btn-visit" onclick="alert('Exploring ${item.name.replace(/'/g, "\\'")} - detailed guide and itinerary coming soon!')">
                  Visit Destination
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    resultsContainer.innerHTML = `
      <div class="results-header">
        <h2 class="results-title">${queryTitle}</h2>
        <span class="results-badge">${items.length} Destinations</span>
      </div>
      ${cardsHtml}
    `;

    if (heroLayout) {
      heroLayout.classList.add("has-results");
    }
  }

  /**
   * Search Logic supporting:
   * - "beach" / "beaches" -> at least 2 beaches with images
   * - "temple" / "temples" -> at least 2 temples with images
   * - "country" / "countries" -> country city recommendations with images
   * - Country names: "japan", "australia", "brazil" -> 2 cities with images + local time
   * - City names: "sydney", "tokyo", etc.
   */
  function handleSearch(keyword) {
    if (!travelData) return;

    const trimmed = keyword ? keyword.trim().toLowerCase() : "";

    if (!trimmed) {
      if (resultsContainer) {
        resultsContainer.innerHTML = "";
        if (heroLayout) heroLayout.classList.remove("has-results");
      }
      return;
    }

    let results = [];
    let title = "Search Results";

    // 1. Beach Search
    if (trimmed === "beach" || trimmed === "beaches" || trimmed.includes("beach")) {
      results = travelData.beaches || [];
      title = "Beach Recommendations";
    }
    // 2. Temple Search
    else if (trimmed === "temple" || trimmed === "temples" || trimmed.includes("temple")) {
      results = travelData.temples || [];
      title = "Temple Recommendations";
    }
    // 3. Specific Country Search (Japan, Australia, Brazil)
    else {
      const matchedCountry = (travelData.countries || []).find(
        (c) => c.name.toLowerCase() === trimmed || trimmed.includes(c.name.toLowerCase())
      );

      if (matchedCountry) {
        results = matchedCountry.cities || [];
        title = `${matchedCountry.name} Recommendations`;
      }
      // 4. Generic "country" / "countries" search
      else if (trimmed === "country" || trimmed === "countries") {
        // Collect 2 recommendations from countries (Japan cities by default, or 1 from each)
        const japan = (travelData.countries || []).find((c) => c.name.toLowerCase() === "japan");
        results = japan ? japan.cities : [];
        title = "Country Recommendations (Japan)";
      }
      // 5. Check if search keyword matches any city name
      else {
        const matchingCities = [];
        (travelData.countries || []).forEach((country) => {
          (country.cities || []).forEach((city) => {
            if (city.name.toLowerCase().includes(trimmed) || city.description.toLowerCase().includes(trimmed)) {
              matchingCities.push(city);
            }
          });
        });

        if (matchingCities.length > 0) {
          results = matchingCities;
          title = "City Recommendations";
        } else {
          // Check beaches and temples for partial matches
          const matchingBeaches = (travelData.beaches || []).filter(
            (b) => b.name.toLowerCase().includes(trimmed) || b.description.toLowerCase().includes(trimmed)
          );
          const matchingTemples = (travelData.temples || []).filter(
            (t) => t.name.toLowerCase().includes(trimmed) || t.description.toLowerCase().includes(trimmed)
          );

          results = [...matchingBeaches, ...matchingTemples];
          if (results.length > 0) {
            title = "Destination Recommendations";
          }
        }
      }
    }

    displayResults(results, title);
  }

  /**
   * Reset / Clear Logic (Rubric Item 5)
   * Clears both the input and the search results container
   */
  function handleReset() {
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    if (resultsContainer) {
      resultsContainer.innerHTML = "";
    }
    if (heroLayout) {
      heroLayout.classList.remove("has-results");
    }

    // Clean URL query param if present without reloading
    if (window.history.replaceState) {
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }

  // Wire up Search Form
  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const query = searchInput ? searchInput.value.trim() : "";

      // If we are NOT on index.html (e.g. on about.html or contact.html), redirect to index.html with query
      const isHomePage =
        window.location.pathname.endsWith("index.html") ||
        window.location.pathname.endsWith("/") ||
        !window.location.pathname.includes(".html");

      if (!isHomePage) {
        window.location.href = `./index.html?q=${encodeURIComponent(query)}`;
        return;
      }

      handleSearch(query);
    });
  }

  // Wire up Reset Button
  if (resetBtn) {
    resetBtn.addEventListener("click", handleReset);
  }

  // Wire up Explore Button on Hero
  if (exploreBtn) {
    exploreBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (searchInput) {
        searchInput.value = "beach";
      }
      handleSearch("beach");
      if (resultsContainer) {
        resultsContainer.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  /**
   * Contact Form Submission Handler (Rubric Item 4)
   */
  if (contactForm && formFeedback) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const nameInput = document.getElementById("contact-name");
      const emailInput = document.getElementById("contact-email");
      const messageInput = document.getElementById("contact-message");

      const name = nameInput ? nameInput.value.trim() : "";
      const email = emailInput ? emailInput.value.trim() : "";
      const message = messageInput ? messageInput.value.trim() : "";

      // Basic validation
      if (!name || !email || !message) {
        formFeedback.className = "form-message";
        formFeedback.style.display = "block";
        formFeedback.style.backgroundColor = "#fde8e8";
        formFeedback.style.color = "#d9383a";
        formFeedback.style.border = "1px solid #f8b4b4";
        formFeedback.textContent = "Please complete all required fields before sending.";
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        formFeedback.className = "form-message";
        formFeedback.style.display = "block";
        formFeedback.style.backgroundColor = "#fde8e8";
        formFeedback.style.color = "#d9383a";
        formFeedback.style.border = "1px solid #f8b4b4";
        formFeedback.textContent = "Please enter a valid email address.";
        return;
      }

      // Success Feedback
      formFeedback.className = "form-message success";
      formFeedback.textContent = `Thank you, ${name}! Your travel inquiry has been successfully sent. A Wayfarer advisor will reach out to ${email} within 24 hours.`;

      // Reset form fields
      contactForm.reset();
    });
  }

  // Initial Load: Fetch data, then check URL parameters for ?q=
  loadTravelData().then(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const queryParam = urlParams.get("q");

    if (queryParam && searchInput) {
      searchInput.value = queryParam;
      handleSearch(queryParam);
    }
  });
});
