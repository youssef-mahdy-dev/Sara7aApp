// Base URL of the Sara7a backend API.
const API_BASE = "http://localhost:3000/api/v1";

// localStorage keys used to keep the tokens between pages.
const ACCESS_KEY = "sara7a_access";
const REFRESH_KEY = "sara7a_refresh";

// Returns the saved access token, or null.
function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

// Returns the saved refresh token, or null.
function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

// Returns the role stored at login: USER or ADMIN.
function getAuthPrefix() {
  return localStorage.getItem("sara7a_role") || "USER";
}

// Saves both tokens after a successful login.
function saveTokens(accessToken, refreshToken) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_KEY, refreshToken);
  }
}

// Removes both tokens, used on logout or when the session dies.
function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem("sara7a_role");
}

// Builds a readable message from any failed response body.
function buildErrorMessage(status, body) {
  if (body && body.details) {
    const messages = [];
    body.details.forEach(function (item) {
      if (item.details) {
        item.details.forEach(function (detail) {
          messages.push(detail.message);
        });
      }
    });
    if (messages.length > 0) {
      return messages.join(" | ");
    }
  }
  if (body && body.error) {
    return body.error;
  }
  if (body && body.message) {
    return body.message;
  }
  return "Request failed with status " + status;
}

// Sends one request to the API and returns the parsed JSON body.
async function request(path, options) {
  options = options || {};

  const headers = {};
  if (options.body) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers["Authorization"] = getAuthPrefix() + " " + options.token;
  }

  const response = await fetch(API_BASE + path, {
    method: options.method || "GET",
    headers: headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = null;
    }
  }

  if (!response.ok) {
    const error = new Error(buildErrorMessage(response.status, data));
    error.status = response.status;
    throw error;
  }

  return data;
}

// Calls request, and if the access token expired it refreshes once and retries.
async function apiFetch(path, options) {
  options = options || {};
  options.token = options.token || getAccessToken();

  try {
    return await request(path, options);
  } catch (error) {
    // The token belongs to an account that no longer exists.
    if (error.message === "Not Registered Account") {
      clearTokens();
      window.location.href = "../auth/login.html";
      return null;
    }

    if (error.status !== 401) {
      throw error;
    }

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      clearTokens();
      window.location.href = "../auth/login.html";
      return null;
    }

    let refreshed;
    try {
      refreshed = await request("/auth/refresh-token", {
        method: "POST",
        token: refreshToken,
      });
    } catch (refreshError) {
      clearTokens();
      window.location.href = "../auth/login.html";
      return null;
    }

    const newAccessToken = refreshed && refreshed.data ? refreshed.data.accessToken : null;
    if (!newAccessToken) {
      clearTokens();
      window.location.href = "../auth/login.html";
      return null;
    }

    saveTokens(newAccessToken, refreshToken);
    options.token = newAccessToken;
    return await request(path, options);
  }
}

// Sends one FormData request with the given token.
async function sendForm(path, formData, method, token) {
  const headers = {};
  if (token) {
    headers["Authorization"] = getAuthPrefix() + " " + token;
  }

  return fetch(API_BASE + path, {
    method: method || "PATCH",
    headers: headers,
    body: formData,
  });
}

// Reads a FormData response and returns the parsed JSON body.
async function readFormResponse(response) {

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = null;
    }
  }

  if (!response.ok) {
    const error = new Error(buildErrorMessage(response.status, data));
    error.status = response.status;
    throw error;
  }

  return data;
}

// Refreshes the access token once and returns the new one, or null.
async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const refreshed = await request("/auth/refresh-token", {
      method: "POST",
      token: refreshToken,
    });
    const newAccessToken =
      refreshed && refreshed.data ? refreshed.data.accessToken : null;
    if (!newAccessToken) return null;
    saveTokens(newAccessToken, refreshToken);
    return newAccessToken;
  } catch (error) {
    return null;
  }
}

// Sends a file upload (FormData) and returns the parsed JSON body.
async function requestForm(path, formData, method) {
  let response = await sendForm(path, formData, method, getAccessToken());

  if (response.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      clearTokens();
      window.location.href = "../auth/login.html";
      return null;
    }
    response = await sendForm(path, formData, method, newToken);
  }

  return readFormResponse(response);
}

// Shows a red alert with the given text.
function showError(element, message) {
  if (!element) return;
  element.textContent = message;
  element.classList.remove("d-none");
}

// Shows a green alert with the given text.
function showSuccess(element, message) {
  if (!element) return;
  element.textContent = message;
  element.classList.remove("d-none");
}

// Hides an alert element.
function hideAlert(element) {
  if (!element) return;
  element.classList.add("d-none");
  element.textContent = "";
}

// Escapes any text that comes from the API before it goes into the page.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeToken(token) {
try {
const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
return JSON.parse(atob(padded));
} catch (error) {
return null;
}
}

function hasValidAccessToken() {
const token = getAccessToken();
if (!token) return false;
const payload = decodeToken(token);
if (!payload || !payload.exp) return false;
return payload.exp * 1000 > Date.now();
}
