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
    const avatarUrl = result.data.user.cloudProfileImage.secure_url;
    localStorage.setItem("sara7a_avatar", avatarUrl);
    document.getElementById("avatarImg").src = avatarUrl;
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
    await requestForm("/user/cover-images", form, "PATCH");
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
    await request("/user/freeze-account", {
      method: "DELETE",
      token: getAccessToken(),
    });
    clearTokens();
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
