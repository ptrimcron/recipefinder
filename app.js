
// ==========================================
// 1. APPLICATION STATE (Single Source of Truth)
// ==========================================

const state = {
  items: [],        // Recipes retrieved from TheMealDB
  favorites: [],    // Recipes saved in My Cookbook
  loading: false,   // API loading status
  error: null       // API error message
};

// LocalStorage key used to store saved recipes
const STORAGE_KEY = "my_app_favorites_v1";


// ==========================================
// 2. DOM REFERENCES
// ==========================================
const searchInput = document.querySelector("#search-input");
const searchBtn = document.querySelector("#search-btn");
const resetBtn = document.querySelector("#reset-btn");
const statusMsg = document.querySelector("#status-msg");
const resultsGrid = document.querySelector("#results-grid");
const resultsCount = document.querySelector("#results-count");
const favsList = document.querySelector("#favs-list");
const favsCount = document.querySelector("#fav-counter");
// Recipe details popup references
const recipeModal = document.querySelector("#recipe-modal");
const modalContent = document.querySelector("#modal-content");
const closeModalBtn = document.querySelector("#close-modal");


// ==========================================
// 3. RENDER FUNCTION (Milestone 2)
// ==========================================

// Safely display text received from the API
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}


// Generate a recipe card using template literals
function createRecipeCard(item, isFavorite = false) {

  // Check whether the recipe is already saved
  const isSaved = state.favorites.some(
    fav => String(fav.id) === String(item.id)
  );

  const image = String(item.image || "");

  return `
    <article class="item-card recipe-card">

      ${image.startsWith("https://") ? `
        <img
          src="${escapeHTML(image)}"
          alt="${escapeHTML(item.title)}"
          class="recipe-image"
          loading="lazy"
        >
      ` : ""}

      <div class="recipe-content">

        <h4 class="recipe-title">
          ${escapeHTML(item.title)}
        </h4>

        <div class="recipe-tags">

          <span class="category-tag">
            ${escapeHTML(item.category || "Uncategorized")}
          </span>

          <span class="cuisine-tag">
            ${escapeHTML(item.cuisine || "Unknown cuisine")}
          </span>

        </div>

        <small class="recipe-id">
          Recipe ID: #${escapeHTML(item.id)}
        </small>

        <!-- New View Recipe button -->
        <button
          type="button"
          class="btn-view"
          data-id="${escapeHTML(item.id)}"
        >
          View Recipe
        </button>

        ${isFavorite ? `

          <button
            type="button"
            class="btn-remove"
            data-id="${escapeHTML(item.id)}"
          >
            Remove recipe
          </button>

        ` : `

          <button
            type="button"
            class="btn-save ${isSaved ? "btn-saved" : ""}"
            data-id="${escapeHTML(item.id)}"
            ${isSaved ? "disabled" : ""}
          >
            ${isSaved ? "✓ Saved" : "♡ Save recipe"}
          </button>

        `}

      </div>

    </article>
  `;
}


// Main render function
function render() {

  // A. Update loading and error messages
  if (state.loading) {

    statusMsg.textContent = "⏳ Finding delicious recipes...";
    statusMsg.style.color = "var(--primary)";

  } else if (state.error) {

    statusMsg.textContent = `⚠️ ${state.error}`;
    statusMsg.style.color = "var(--accent)";

  } else {

    statusMsg.textContent = "";

  }

  // B. Update recipe and favorites counters
  resultsCount.textContent = `${state.items.length} recipes`;

  favsCount.textContent = `${state.favorites.length} saved`;

  // C. Render available recipes
  if (state.loading) {

    resultsGrid.innerHTML = `
      <div class="empty-state">
        Loading recipes...
      </div>
    `;

  } else if (state.error) {

    resultsGrid.innerHTML = `
      <div class="empty-state">
        Unable to display recipes. Please try again.
      </div>
    `;

  } else if (state.items.length === 0) {

    resultsGrid.innerHTML = `
      <div class="empty-state">
        No recipes found. Try a different keyword.
      </div>
    `;

  } else {

    resultsGrid.innerHTML = state.items
      .map(item => createRecipeCard(item))
      .join("");

  }

  // D. Render saved favorite recipes
  if (state.favorites.length === 0) {

    favsList.innerHTML = `
      <div class="empty-state">
        Your cookbook is empty.
        Save a recipe to get started!
      </div>
    `;

  } else {

    favsList.innerHTML = state.favorites
      .map(item => createRecipeCard(item, true))
      .join("");

  }
}


// ==========================================
// 4. FETCH DATA FROM REST API (Milestone 1)
// ==========================================

// Extract ingredients and measurements from TheMealDB
function extractIngredients(meal) {

  const ingredients = [];

  // TheMealDB provides up to 20 ingredients
  for (let i = 1; i <= 20; i++) {

    const ingredient = String(
      meal[`strIngredient${i}`] || ""
    ).trim();

    const measure = String(
      meal[`strMeasure${i}`] || ""
    ).trim();

    // Ignore empty ingredient fields
    if (ingredient !== "") {

      ingredients.push({
        name: ingredient,
        measure: measure
      });

    }
  }

  return ingredients;
}


// Convert TheMealDB data into our application format
function mapMeal(meal) {

  return {
    id: meal.idMeal,
    title: meal.strMeal,
    image: meal.strMealThumb,
    category: meal.strCategory,
    cuisine: meal.strArea,
    instructions: meal.strInstructions,
    youtube: meal.strYoutube,
    ingredients: extractIngredients(meal)
  };

}

async function fetchItems(filterText = "") {

  // Activate loading state
  state.loading = true;
  state.error = null;
  state.items = [];
  render();

  try {

    // Prepare the search keyword
    const keyword = filterText.trim() || "chicken";

    // TheMealDB API URL
    const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(keyword)}`;

    // Step 1: Send API request
    const response = await fetch(url);

    // Step 2: Validate HTTP response status
    if (!response.ok) {
      throw new Error(`Server returned HTTP status ${response.status}`);
    }

    // Step 3: Parse JSON response
    const data = await response.json();

    // Handle empty search results
    const meals = data.meals || [];

    // Convert API data into our application format
    state.items = meals.map(meal => mapMeal(meal));

  } catch (err) {

    // Handle network or API errors
    state.error = "Unable to load recipes. Please check your internet connection and try again.";

    console.error("API Error:", err);

  } finally {

    // Stop loading and update the interface
    state.loading = false;
    render();

  }
}


// ==========================================
// 5. LOCALSTORAGE PERSISTENCE (Milestone 4)
// ==========================================

// Save favorite recipes to browser storage
function saveFavorites() {

  try {

    // Step 1: Convert the favorites array into JSON text
    const jsonData = JSON.stringify(state.favorites);

    // Step 2: Store the JSON text in LocalStorage
    localStorage.setItem(STORAGE_KEY, jsonData);

    console.log(
      "Favorites saved successfully:",
      state.favorites.length
    );

  } catch (err) {

    // Handle storage errors gracefully
    console.error("Failed to save favorites:", err);

  }
}


// Restore saved recipes from browser storage
function loadFavorites() {

  try {

    // Step 1: Retrieve saved JSON text
    const rawData = localStorage.getItem(STORAGE_KEY);

    // Step 2: Handle first-time users
    if (rawData === null) {

      state.favorites = [];

      console.log("No saved recipes found.");

      return;

    }

    // Step 3: Convert JSON text into JavaScript data
    const parsedData = JSON.parse(rawData);

    // Step 4: Validate the stored data
    if (!Array.isArray(parsedData)) {

      throw new Error("Invalid favorites data.");

    }

    // Step 5: Validate recipes and remove duplicate IDs
    const seenIds = new Set();

    state.favorites = parsedData.filter(item => {

      if (
        !item ||
        typeof item.title !== "string" ||
        !["string", "number"].includes(typeof item.id)
      ) {
        return false;
      }

      const id = String(item.id);

      if (seenIds.has(id)) {
        return false;
      }

      seenIds.add(id);

      return true;

    });

    // Step 6: Confirm successful restoration
    console.log(
      "Favorites restored successfully:",
      state.favorites.length
    );

  } catch (err) {

    // Handle corrupted or invalid stored data
    console.warn("Failed to restore favorites:", err);

    state.favorites = [];

  }
}



// ==========================================
// 6. ACTION HANDLERS (Milestone 3)
// ==========================================

// Add a recipe to My Cookbook
function addFavorite(id) {

  // Step 1: Find the selected recipe
  const itemToAdd = state.items.find(
    item => String(item.id) === String(id)
  );

  // Step 2: Stop if the recipe cannot be found
  if (!itemToAdd) {
    console.warn("Recipe not found:", id);
    return;
  }

  // Step 3: Check for duplicate favorites
  const alreadySaved = state.favorites.some(
    fav => String(fav.id) === String(id)
  );

  // Step 4: Prevent duplicate recipes
  if (alreadySaved) {
    console.log("Recipe is already saved.");
    return;
  }

  // Step 5: Add recipe to the central state
  state.favorites.push(itemToAdd);

  // Step 6: Save favorites to LocalStorage
  saveFavorites();

  // Step 7: Update the website
  render();

  console.log("Recipe saved:", itemToAdd.title);
}


// Remove a recipe from My Cookbook
function removeFavorite(id) {

  // Step 1: Remove the matching recipe from state
  state.favorites = state.favorites.filter(
    fav => String(fav.id) !== String(id)
  );

  // Step 2: Update LocalStorage
  saveFavorites();

  // Step 3: Update the website
  render();

  console.log("Recipe removed:", id);
}


// ==========================================
// 6B. RECIPE DETAILS POPUP
// ==========================================

// Track the currently requested recipe
let modalRequestId = 0;


// Validate YouTube tutorial URL
function getSafeYoutubeURL(value) {

  try {

    const url = new URL(value);

    const allowedHosts = [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be"
    ];

    if (
      url.protocol === "https:" &&
      allowedHosts.includes(url.hostname)
    ) {
      return url.href;
    }

  } catch (err) {

    // Recipe does not contain a valid YouTube URL

  }

  return "";
}


// Generate the recipe details inside the popup
function renderRecipeDetails(recipe) {

  const image = String(recipe.image || "");

  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
    : [];

  const youtubeURL = getSafeYoutubeURL(recipe.youtube);

  // Generate ingredient list
  const ingredientsHTML = ingredients.length > 0

    ? ingredients.map(ingredient => `
        <li class="ingredient-item">

          <span class="ingredient-name">
            ${escapeHTML(ingredient.name)}
          </span>

          <span class="ingredient-measure">
            ${escapeHTML(
              ingredient.measure || "Not specified"
            )}
          </span>

        </li>
      `).join("")

    : `
      <li class="empty-state">
        Ingredients are not available.
      </li>
    `;


  // Display recipe information
  modalContent.innerHTML = `

    ${image.startsWith("https://") ? `
      <img
        src="${escapeHTML(image)}"
        alt="${escapeHTML(recipe.title)}"
        class="modal-recipe-image"
      >
    ` : ""}

    <div class="modal-recipe-info">

      <h2 class="modal-recipe-title">
        ${escapeHTML(recipe.title)}
      </h2>

      <div class="recipe-tags">

        <span class="category-tag">
          ${escapeHTML(recipe.category || "Uncategorized")}
        </span>

        <span class="cuisine-tag">
          ${escapeHTML(recipe.cuisine || "Unknown cuisine")}
        </span>

      </div>

      <!-- Ingredients Section -->
      <section class="modal-section">

        <h3>
          🛒 Ingredients (${ingredients.length})
        </h3>

        <ul class="ingredients-list">
          ${ingredientsHTML}
        </ul>

      </section>

      <!-- Cooking Instructions Section -->
      <section class="modal-section">

        <h3>👨‍🍳 Cooking Instructions</h3>

        <div class="recipe-instructions">
          ${escapeHTML(
            recipe.instructions ||
            "Cooking instructions are not available."
          )}
        </div>

      </section>

      <!-- YouTube Tutorial Section -->
      <section class="modal-section">

        <h3>🎬 Video Tutorial</h3>

        ${youtubeURL ? `

          <a
            href="${escapeHTML(youtubeURL)}"
            target="_blank"
            rel="noopener noreferrer"
            class="youtube-btn"
          >
            ▶ Watch on YouTube
          </a>

        ` : `

          <p class="no-video">
            No video tutorial is available for this recipe.
          </p>

        `}

      </section>

      <button
        type="button"
        class="btn-close-details"
      >
        Close Recipe
      </button>

    </div>
  `;
}


// Open recipe details popup
async function openRecipeDetails(id) {

  // Identify this specific request
  const requestId = ++modalRequestId;

  // Find the recipe in search results or saved favorites
  let recipe = state.items.find(
    item => String(item.id) === String(id)
  );

  if (!recipe) {

    recipe = state.favorites.find(
      item => String(item.id) === String(id)
    );

  }

  // Display loading message
  modalContent.innerHTML = `
    <div class="modal-loading">
      ⏳ Loading recipe details...
    </div>
  `;

  // Open the popup
  if (!recipeModal.open) {
    recipeModal.showModal();
  }

  try {

    // Retrieve full details if an older saved recipe
    // does not contain ingredient information
    if (!recipe || !Array.isArray(recipe.ingredients)) {

      const url = `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(id)}`;

      const response = await fetch(url);

      if (!response.ok) {

        throw new Error(
          `Server returned HTTP status ${response.status}`
        );

      }

      const data = await response.json();

      if (!data.meals || data.meals.length === 0) {

        throw new Error("Recipe details not found.");

      }

      recipe = mapMeal(data.meals[0]);

    }

    // Ignore outdated requests or closed popups
    if (
      requestId !== modalRequestId ||
      !recipeModal.open
    ) {
      return;
    }

    // Display the recipe details
    renderRecipeDetails(recipe);

  } catch (err) {

    console.error("Recipe details error:", err);

    if (
      requestId !== modalRequestId ||
      !recipeModal.open
    ) {
      return;
    }

    modalContent.innerHTML = `
      <div class="modal-error">
        <h3>Unable to load recipe details</h3>

        <p>
          Please check your internet connection
          and try again.
        </p>

        <button
          type="button"
          class="btn-close-details"
        >
          Close
        </button>
      </div>
    `;

  }
}


// Close recipe details popup
function closeRecipeDetails() {

  // Invalidate any unfinished recipe request
  modalRequestId++;

  if (recipeModal.open) {
    recipeModal.close();
  }

}



// ==========================================
// 7. EVENT LISTENERS & DELEGATION
// ==========================================

// Search button
searchBtn.addEventListener("click", () => {

  fetchItems(searchInput.value.trim());

});


// Reset button
resetBtn.addEventListener("click", () => {

  searchInput.value = "";
  fetchItems("");

});


// Allow searching by pressing Enter
searchInput.addEventListener("keydown", (event) => {

  if (event.key === "Enter") {

    fetchItems(searchInput.value.trim());

  }

});


// Event delegation for Discover Recipes
resultsGrid.addEventListener("click", (event) => {

  // View Recipe button
  const viewButton = event.target.closest(".btn-view");

  if (viewButton) {

    openRecipeDetails(viewButton.dataset.id);

    return;

  }

  // Save Recipe button
  const saveButton = event.target.closest(".btn-save");

  if (!saveButton || saveButton.disabled) {
    return;
  }

  addFavorite(saveButton.dataset.id);

});


// Event delegation for My Cookbook
favsList.addEventListener("click", (event) => {

  // View saved recipe
  const viewButton = event.target.closest(".btn-view");

  if (viewButton) {

    openRecipeDetails(viewButton.dataset.id);

    return;

  }

  // Remove saved recipe
  const removeButton = event.target.closest(".btn-remove");

  if (!removeButton) {
    return;
  }

  removeFavorite(removeButton.dataset.id);

});


// Close popup using the X button
closeModalBtn.addEventListener("click", () => {

  closeRecipeDetails();

});


// Event delegation for popup buttons
modalContent.addEventListener("click", (event) => {

  const closeButton = event.target.closest(
    ".btn-close-details"
  );

  if (closeButton) {

    closeRecipeDetails();

  }

});


// Handle closing with the Escape key
recipeModal.addEventListener("cancel", (event) => {

  event.preventDefault();

  closeRecipeDetails();

});



// ==========================================
// 8. INITIAL STARTUP
// ==========================================
loadFavorites();
render();
fetchItems();