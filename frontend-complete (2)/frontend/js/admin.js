// Controls the admin page: the users table, restore and delete.

let deleteModalInstance = null;

// Builds one table row for a user.
function userRowHtml(user) {
  const created = user.createdAt ? new Date(user.createdAt).toLocaleString() : "-";
  const name = (user.firstName || "") + " " + (user.lastName || "");
  return (
    "<tr>" +
    "<td>" + escapeHtml(name.trim() || "-") + "</td>" +
    "<td>" + escapeHtml(user.email || "-") + "</td>" +
    "<td>" + escapeHtml(user.role || "-") + "</td>" +
    "<td>" + escapeHtml(created) + "</td>" +
    '<td><span class="id-hint">' + escapeHtml(user._id) + "</span></td>" +
    "</tr>"
  );
}

// Loads every user from the API.
async function loadUsers() {
  const alertBox = document.getElementById("alertBox");

  hideAlert(alertBox);
  $("#loadingBox").show();
  $("#usersTable").hide();
  $("#emptyBox").hide();

  try {
    const result = await apiFetch("/user", { method: "GET" });
    if (!result) return;

    const users = result.data && result.data.users ? result.data.users : [];
    const $body = $("#usersBody");
    $body.empty();

    if (users.length === 0) {
      $("#emptyBox").show();
    } else {
      users.forEach(function (user) {
        $body.append(userRowHtml(user));
      });
      $("#usersTable").show();
    }
  } catch (error) {
    showError(alertBox, error.message);
  } finally {
    $("#loadingBox").hide();
  }
}

// Reads the user id from the input.
function readUserId() {
  const id = $("#userId").val().trim();
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    showError(document.getElementById("alertBox"), "Enter a valid 24 character user id first.");
    return null;
  }
  return id;
}

// Restores a frozen account.
async function restoreAccount() {
  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const id = readUserId();

  hideAlert(alertBox);
  hideAlert(successBox);

  if (!id) return;

  try {
    await apiFetch("/user/restore-account/" + id, { method: "PATCH" });
    showSuccess(successBox, "Account restored.");
  } catch (error) {
    showError(alertBox, error.message);
  }
}

// Deletes an account for good.
async function deleteAccount() {
  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const id = readUserId();

  hideAlert(alertBox);
  hideAlert(successBox);

  if (!id) return;

  const modalEl = document.getElementById("deleteModal");
  const modal = deleteModalInstance || (modalEl ? bootstrap.Modal.getOrCreateInstance(modalEl) : null);
  if (modal) {
    modal.hide();
  }

  try {
    await apiFetch("/user/" + id, { method: "DELETE" });
    showSuccess(successBox, "Account deleted.");
    loadUsers();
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

  $("#refreshButton").on("click", loadUsers);
  $("#restoreButton").on("click", restoreAccount);
  $("#logoutButton").on("click", logout);

  $("#deleteButton").on("click", function () {
    if (!readUserId()) return;
    const modalEl = document.getElementById("deleteModal");
    deleteModalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
    deleteModalInstance.show();
  });

  $("#confirmDelete").on("click", deleteAccount);
});
