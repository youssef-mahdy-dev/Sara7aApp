// Handles both the signup page and the login page.

// Shows a spinner inside a button and disables it.
function startButton(button, spinner) {
  button.disabled = true;
  if (spinner) spinner.classList.remove("d-none");
}

// Hides the spinner and enables the button again.
function stopButton(button, spinner) {
  button.disabled = false;
  if (spinner) spinner.classList.add("d-none");
}

// Runs the signup form: sends the account data to the API.
async function handleSignup(event) {
  event.preventDefault();

  const form = document.getElementById("signupForm");
  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const button = document.getElementById("signupButton");
  const spinner = document.getElementById("signupSpinner");

  hideAlert(alertBox);
  hideAlert(successBox);
  form.classList.add("was-validated");

  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (!form.checkValidity()) {
    return;
  }

  if (password !== confirmPassword) {
    showError(alertBox, "The two passwords do not match.");
    return;
  }

  const body = {
    firstName: document.getElementById("firstName").value.trim(),
    lastName: document.getElementById("lastName").value.trim(),
    email: document.getElementById("email").value.trim(),
    password: password,
    confirmPassword: confirmPassword,
    gender: document.getElementById("gender").value,
  };

  const phone = document.getElementById("phone").value.trim();
  if (phone) {
    body.phone = phone;
  }

  startButton(button, spinner);

  try {
    const result = await request("/auth/signup", {
      method: "POST",
      body: body,
    });

    // The backend returns data.user as an array holding the new user.
    const users = result && result.data ? result.data.user : null;
    const newUser = Array.isArray(users) ? users[0] : users;

    if (newUser && newUser._id) {
      localStorage.setItem("sara7a_user_id", newUser._id);
    }

    // Move on to the OTP step.
    document.getElementById("otpEmail").value = body.email;
    document.getElementById("signupForm").style.display = "none";
    document.getElementById("otpBox").style.display = "block";
    document.getElementById("formTitle").textContent = "Confirm your email";
    document.getElementById("formSubtitle").textContent =
      "We sent a 6 digit code to your email. It expires after 5 minutes.";
    document.getElementById("switchBox").style.display = "none";

    showSuccess(successBox, "Account created. Check your email for the code.");
  } catch (error) {
    showError(alertBox, error.message);
  } finally {
    stopButton(button, spinner);
  }
}

// Sends the OTP to the backend to confirm the email.
async function handleConfirmEmail() {
  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const button = document.getElementById("confirmButton");
  const otp = document.getElementById("otp").value.trim();
  const email = document.getElementById("otpEmail").value.trim();

  hideAlert(alertBox);
  hideAlert(successBox);

  if (!otp) {
    showError(alertBox, "Enter the code from your email.");
    return;
  }

  button.disabled = true;

  try {
    await request("/auth/confirm-email", {
      method: "PATCH",
      body: { email: email, otp: otp },
    });
    showSuccess(successBox, "Email confirmed. You can log in now.");
    window.setTimeout(function () {
      window.location.href = "login.html";
    }, 1200);
    document.getElementById("goLoginBox").style.display = "block";
  } catch (error) {
    showError(alertBox, error.message);
  } finally {
    button.disabled = false;
  }
}

// Asks the backend to send a new OTP.
async function handleResendOtp() {
  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const email = document.getElementById("otpEmail").value.trim();

  hideAlert(alertBox);
  hideAlert(successBox);

  try {
    await request("/auth/resend-otp", {
      method: "POST",
      body: { email: email },
    });
    showSuccess(successBox, "A new code was sent to your email.");
  } catch (error) {
    showError(alertBox, error.message);
  }
}

// Runs the login form: saves the tokens and goes to the inbox.
async function handleLogin(event) {
  event.preventDefault();

  const form = document.getElementById("loginForm");
  const alertBox = document.getElementById("alertBox");
  const button = document.getElementById("loginButton");
  const spinner = document.getElementById("loginSpinner");

  hideAlert(alertBox);
  form.classList.add("was-validated");

  if (!form.checkValidity()) {
    return;
  }

  const body = {
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value,
  };

  startButton(button, spinner);

  try {
    const result = await request("/auth/login", { method: "POST", body: body });
    const tokens = result && result.data ? result.data : {};
    saveTokens(tokens.accessToken, tokens.refreshToken);
    localStorage.setItem("sara7a_role", tokens.role || "USER");

    const payload = decodeToken(tokens.accessToken);
    if (payload && payload.id) {
      localStorage.setItem("sara7a_user_id", payload.id);
    }

    if (tokens.role === "ADMIN") {
      window.location.href = "../user/admin.html";
    } else {
      window.location.href = "../user/inbox.html";
    }
  } catch (error) {
    if (error.message === "Confirm Your Email") {
      showError(
        alertBox,
        "This account is not confirmed yet. Open your email, use the code, then log in.",
      );
    } else {
      showError(alertBox, error.message);
    }
    stopButton(button, spinner);
  }
}

// Asks the backend to send a password reset code to the email.
async function handleForgetPassword(event) {
  event.preventDefault();

  const form = document.getElementById("forgetForm");
  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const button = document.getElementById("sendCodeButton");
  const spinner = document.getElementById("sendCodeSpinner");

  hideAlert(alertBox);
  hideAlert(successBox);
  form.classList.add("was-validated");

  if (!form.checkValidity()) {
    return;
  }

  const email = document.getElementById("email").value.trim();

  startButton(button, spinner);

  try {
    await request("/auth/forget-password", {
      method: "PATCH",
      body: { email: email },
    });

    // Move on to the reset step.
    document.getElementById("resetEmail").value = email;
    document.getElementById("forgetForm").style.display = "none";
    document.getElementById("resetForm").style.display = "block";
    document.getElementById("formTitle").textContent = "Enter the code";
    document.getElementById("formSubtitle").textContent =
      "We sent a 6 digit code to your email. It expires after 5 minutes.";

    showSuccess(successBox, "Code sent. Check your email.");
  } catch (error) {
    showError(alertBox, error.message);
  } finally {
    stopButton(button, spinner);
  }
}

// Sets the new password using the code from the email.
async function handleResetPassword(event) {
  event.preventDefault();

  const form = document.getElementById("resetForm");
  const alertBox = document.getElementById("alertBox");
  const successBox = document.getElementById("successBox");
  const button = document.getElementById("resetButton");
  const spinner = document.getElementById("resetSpinner");

  hideAlert(alertBox);
  hideAlert(successBox);
  form.classList.add("was-validated");

  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const otp = document.getElementById("otp").value.trim();

  if (!form.checkValidity()) {
    return;
  }

  if (password !== confirmPassword) {
    showError(alertBox, "The two passwords do not match.");
    return;
  }

  if (!otp) {
    showError(alertBox, "Enter the code from your email.");
    return;
  }

  const body = {
    email: document.getElementById("resetEmail").value.trim(),
    otp: otp,
    password: password,
    confirmPassword: confirmPassword,
  };

  startButton(button, spinner);

  try {
    await request("/auth/reset-password", { method: "PATCH", body: body });
    showSuccess(successBox, "Password changed. You can log in now.");
    window.setTimeout(function () {
      window.location.href = "login.html";
    }, 1500);
  } catch (error) {
    showError(alertBox, error.message);
    stopButton(button, spinner);
  }
}

// Goes back to the email step on the forget password page.
function backToEmailStep() {
  document.getElementById("resetForm").style.display = "none";
  document.getElementById("forgetForm").style.display = "block";
  document.getElementById("formTitle").textContent = "Reset your password";
  document.getElementById("formSubtitle").textContent =
    "Enter the email of your account.";
  hideAlert(document.getElementById("alertBox"));
  hideAlert(document.getElementById("successBox"));
}

// Starts the right page based on which form exists.
function initAuthPage() {
  const signupForm = document.getElementById("signupForm");
  const loginForm = document.getElementById("loginForm");

  if (signupForm) {
    signupForm.addEventListener("submit", handleSignup);
    document
      .getElementById("confirmButton")
      .addEventListener("click", handleConfirmEmail);
    document
      .getElementById("resendButton")
      .addEventListener("click", handleResendOtp);
  }

  const forgetForm = document.getElementById("forgetForm");

  if (forgetForm) {
    forgetForm.addEventListener("submit", handleForgetPassword);
    document
      .getElementById("resetForm")
      .addEventListener("submit", handleResetPassword);
    document
      .getElementById("againButton")
      .addEventListener("click", backToEmailStep);
  }

  if (loginForm) {
    // Someone already logged in does not need this page.
    if (hasValidAccessToken()) {
      const role = localStorage.getItem("sara7a_role");
      window.location.href =
        role === "ADMIN" ? "../user/admin.html" : "../user/inbox.html";
      return;
    }
    loginForm.addEventListener("submit", handleLogin);
  }
}

document.addEventListener("DOMContentLoaded", initAuthPage);
