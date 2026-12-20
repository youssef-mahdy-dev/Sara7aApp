// Controls the profile page: the user id, the pictures and freezing the account.

// Puts the saved user id on the page.
function showMyId() {
  const id = localStorage.getItem("sara7a_user_id");
  $("#myId").text(id || "log in again to load it from the API");
}

// Copies the user id to the clipboard.
function copyMyId() {
  const id = localStorage.getItem("sara7a_user_id");
  if (!id) {
    showError(
      document.getElementById("alertBox"),
      "There is no saved user id to copy.",
    );
    return;
  }
  navigator.clipboard.writeText(id);
  showSuccess(document.getElementById("successBox"), "User id copied.");
}

// Shows the profile image inside the avatar circle.
// Shows the profile image inside the avatar circle.
function renderAvatar(url) {
  const img = document.getElementById("avatarImg");
  const fallback = document.getElementById("avatarFallback");
  if (!img) return;

  if (!url) {
    img.removeAttribute("src");
    img.style.display = "none";
    if (fallback) fallback.style.display = "flex";
    return;
  }

  img.onerror = function () {
    img.style.display = "none";
    if (fallback) fallback.style.display = "flex";
  };
  img.onload = function () {
    img.style.display = "block";
    if (fallback) fallback.style.display = "none";
  };

  img.src = url;
  img.alt = "Profile image";
}
// Builds the cover slider from the cover image urls.
function renderCovers(urls) {
  const carousel = document.getElementById("coverCarousel");
  const slides = document.getElementById("coverSlides");
  const countEl = document.getElementById("coverCount");

  const validUrls = Array.isArray(urls)
    ? urls.map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean)
    : [];

  if (countEl) {
    countEl.textContent = validUrls.length + " / 4 uploaded";
  }

  if (!carousel || !slides || validUrls.length === 0) {
    if (carousel) carousel.style.display = "none";
    return;
  }

  slides.innerHTML = "";

  validUrls.forEach(function (url, index) {
    const item = document.createElement("div");
    item.className = "carousel-item h-100" + (index === 0 ? " active" : "");

    const img = document.createElement("img");
    img.className = "d-block w-100 h-100";
    img.style.objectFit = "cover";
    img.style.objectPosition = "center 20%";
    img.alt = "Cover " + (index + 1);
    img.onerror = function () {
      item.remove();
      const remaining = slides.querySelectorAll(".carousel-item");
      if (remaining.length > 0 && !slides.querySelector(".carousel-item.active")) {
        remaining[0].classList.add("active");
      } else if (remaining.length === 0) {
        carousel.style.display = "none";
      }
    };
    img.src = url; // بدون escapeHtml

    item.appendChild(img);
    slides.appendChild(item);
  });

  // إخفاء أسهم التنقل لو صورة واحدة فقط
  const prevBtn = carousel.querySelector(".carousel-control-prev");
  const nextBtn = carousel.querySelector(".carousel-control-next");
  const showControls = validUrls.length > 1;
  if (prevBtn) prevBtn.style.display = showControls ? "" : "none";
  if (nextBtn) nextBtn.style.display = showControls ? "" : "none";

  carousel.style.display = "block";
}

// Restores the last avatar and cover images saved in this browser.
function loadSavedMedia() {
  const savedAvatar = localStorage.getItem("sara7a_avatar");
  if (savedAvatar) {
    renderAvatar(savedAvatar);
  }

  const savedCovers = localStorage.getItem("sara7a_covers");
  if (savedCovers) {
    try {
      renderCovers(JSON.parse(savedCovers));
    } catch (e) {
      localStorage.removeItem("sara7a_covers");
    }
  }
}

// Loads my profile from the backend and shows the avatar and the covers.
async function loadProfile() {
  try {
    const result = await apiFetch("/user/me", { method: "GET" });
    if (!result || !result.data || !result.data.user) {
      return;
    }

    const user = result.data.user;

    if (user._id) {
      localStorage.setItem("sara7a_user_id", user._id);
      $("#myId").text(user._id);
    }

    if (user.cloudProfileImage && user.cloudProfileImage.secure_url) {
      localStorage.setItem("sara7a_avatar", user.cloudProfileImage.secure_url);
      renderAvatar(user.cloudProfileImage.secure_url);
    }

    if (Array.isArray(user.cloudCoverImages) && user.cloudCoverImages.length) {
      const urls = user.cloudCoverImages
        .map(function (image) {
          return image.secure_url;
        })
        .filter(Boolean);

      localStorage.setItem("sara7a_covers", JSON.stringify(urls));
      renderCovers(urls);
    }
  } catch (error) {
    // Keep whatever was saved in the browser.
  }
}

// Uploads the profile image.
async function uploadProfileImage(event) {
  event.preventDefault();

  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const file = document.getElementById("profileImage").files[0];
  const button = document.getElementById("profileImageButton");
  const spinner = document.getElementById("profileImageSpinner");

  hideAlert(alertBox);
  hideAlert(successBox);

  if (!file) {
    showError(alertBox, "Choose an image first.");
    return;
  }

  const form = new FormData();
  form.append("profileImage", file);

  button.disabled = true;
  spinner.classList.remove("d-none");

  try {
    const result = await requestForm("/user/profile-image", form, "PATCH");
    const data = result && result.data ? result.data : {};
    const avatarUrl =
      data.profileImageUrl ||
      (data.user &&
        data.user.cloudProfileImage &&
        data.user.cloudProfileImage.secure_url);

    if (avatarUrl) {
      localStorage.setItem("sara7a_avatar", avatarUrl);
      renderAvatar(avatarUrl);
    }

    showSuccess(successBox, "Profile image uploaded.");
  } catch (error) {
    showError(alertBox, error.message);
  } finally {
    button.disabled = false;
    spinner.classList.add("d-none");
  }
}

// Uploads the cover images.
async function uploadCoverImages(event) {
  event.preventDefault();

  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const files = document.getElementById("coverImages").files;
  const button = document.getElementById("coverImagesButton");
  const spinner = document.getElementById("coverImagesSpinner");

  hideAlert(alertBox);
  hideAlert(successBox);

  if (!files.length) {
    showError(alertBox, "Choose at least one image.");
    return;
  }

  if (files.length > 4) {
    showError(alertBox, "You can upload 4 images at most.");
    return;
  }

  const form = new FormData();
  for (let i = 0; i < files.length; i++) {
    form.append("coverImages", files[i]);
  }

  button.disabled = true;
  spinner.classList.remove("d-none");

  try {
    const result = await requestForm("/user/cover-images", form, "PATCH");
    const data = result && result.data ? result.data : {};
    const coverUrls =
      data.coverImageUrls ||
      (Array.isArray(data.user && data.user.cloudCoverImages)
        ? data.user.cloudCoverImages.map((img) => img.secure_url).filter(Boolean)
        : []);

    if (coverUrls.length > 0) {
      localStorage.setItem("sara7a_covers", JSON.stringify(coverUrls));
      renderCovers(coverUrls);
    }

    showSuccess(successBox, "Cover images uploaded.");
  } catch (error) {
    showError(alertBox, error.message);
  } finally {
    button.disabled = false;
    spinner.classList.add("d-none");
  }
}

// Freezes the logged in account and sends the user back to login.
async function freezeMyAccount() {
  const alertBox = document.getElementById("alertBox");

  hideAlert(alertBox);

  try {
    await apiFetch("/user/freeze-account", {
      method: "DELETE",
    });
    clearTokens();
    localStorage.removeItem("sara7a_avatar");
    localStorage.removeItem("sara7a_covers");
    window.location.href = "../auth/login.html";
  } catch (error) {
    showError(alertBox, error.message);
  }
}

// Logs the user out.
async function logout() {
  try {
    await request("/auth/logout", { method: "POST", token: getAccessToken() });
  } catch (error) {
    // The local session is cleared anyway.
  }
  clearTokens();
  window.location.href = "../auth/login.html";
}

// Prepares the page once the document is ready.
$(document).ready(function () {
  if (!getAccessToken()) {
    window.location.href = "../auth/login.html";
    return;
  }

  showMyId();
  loadSavedMedia();
  loadProfile();

  $("#copyIdButton").on("click", copyMyId);
  $("#profileImageForm").on("submit", uploadProfileImage);
  $("#coverImagesForm").on("submit", uploadCoverImages);
  $("#logoutButton").on("click", logout);

  $("#freezeButton").on("click", function () {
    const modal = new bootstrap.Modal(document.getElementById("freezeModal"));
    modal.show();
  });

  $("#confirmFreeze").on("click", freezeMyAccount);
});
