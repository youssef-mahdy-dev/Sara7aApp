// Controls the send page: checks the input and posts the message.

// Counts the characters typed in the message box.
function updateCounter() {
  const length = $("#content").val().length;
  $("#counter").text(length);
}

// Checks the receiver id and the message before calling the API.
function isValid() {
  const id = $("#receiverId").val().trim();
  const content = $("#content").val().trim();
  const idOk = /^[a-f0-9]{24}$/i.test(id);
  const contentOk = content.length >= 2 && content.length <= 500;
  return idOk && contentOk;
}

// Sends the message to the receiver.
async function sendMessage(event) {
  event.preventDefault();

  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const button = document.getElementById("sendButton");
  const spinner = document.getElementById("sendSpinner");

  hideAlert(alertBox);
  hideAlert(successBox);

  const form = document.getElementById("sendForm");
  form.classList.add("was-validated");

  if (!isValid()) {
    showError(alertBox, "Check the user id and the message length first.");
    return;
  }

  const receiverId = $("#receiverId").val().trim();
  const content = $("#content").val().trim();

  button.disabled = true;
  spinner.classList.remove("d-none");

  try {
    await request("/message/send-message/" + receiverId, {
      method: "POST",
      body: { content: content },
    });

    showSuccess(successBox, "Your message was sent. They will never know it was you.");
    $("#content").val("");
    updateCounter();
    form.classList.remove("was-validated");
  } catch (error) {
    showError(alertBox, error.message);
  } finally {
    button.disabled = false;
    spinner.classList.add("d-none");
  }
}

// Prepares the page once the document is ready.
$(document).ready(function () {
  $("#content").on("input", updateCounter);
  $("#sendForm").on("submit", sendMessage);
});
