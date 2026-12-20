// Controls the inbox page: loads the messages and handles logout.

// Draws one message card and returns the HTML string.
function messageCardHtml(message) {
  const date = new Date(message.createdAt).toLocaleString();
  return (
    '<div class="message-item">' +
    '<p class="message-text">' + escapeHtml(message.content) + "</p>" +
    '<div class="message-date">' + escapeHtml(date) + "</div>" +
    "</div>"
  );
}

// Loads the messages of the logged in user and shows them newest first.
async function loadMessages() {
  $("#alertBox").addClass("d-none").text("");
  $("#loadingBox").show();
  $("#messageList").hide();

  try {
    const result = await apiFetch("/message/get-message", { method: "GET" });
    if (!result) return;

    const messages = result.data && result.data.messages ? result.data.messages : [];

    // Newest first.
    messages.sort(function (a, b) {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const $list = $("#messageList");
    $list.empty();

    if (messages.length === 0) {
      $list.html(
        '<div class="empty-state">' +
          '<span class="emoji">📭</span>' +
          "<strong>No messages yet.</strong><br />" +
          "Share your user id and people can start writing to you." +
          "</div>"
      );
    } else {
      messages.forEach(function (message) {
        $list.append(messageCardHtml(message));
      });
    }

    $("#loadingBox").hide();
    $list.show();
  } catch (error) {
    $("#loadingBox").hide();
    showError(document.getElementById("alertBox"), error.message);
  }
}

// Shows the user id, reading it from the token when needed.
function showMyId() {
  let id = localStorage.getItem("sara7a_user_id");

  if (!id) {
    const payload = decodeToken(getAccessToken() || "");
    if (payload && payload.id) {
      id = payload.id;
      localStorage.setItem("sara7a_user_id", id);
    }
  }

  $("#myId").text(id || "log in again to load it from the API");
}

// Logs the user out and sends them back to the login page.
async function logout() {
  try {
    await request("/auth/logout", { method: "POST", token: getAccessToken() });
  } catch (error) {
    // Even if the call fails, the local session is cleared.
  }
  clearTokens();
  window.location.href = "../auth/login.html";
}

// Prepares the page once the document is ready.
$(document).ready(function () {
  // No token means no inbox.
  if (!getAccessToken()) {
    window.location.href = "../auth/login.html";
    return;
  }

  showMyId();
  loadMessages();

  $("#refreshButton").on("click", loadMessages);

  $("#logoutButton").on("click", function () {
    const modal = new bootstrap.Modal(document.getElementById("logoutModal"));
    modal.show();
  });

  $("#confirmLogout").on("click", logout);
});
