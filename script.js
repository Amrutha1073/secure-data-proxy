const API_BASE_URL = "http://localhost:8080";
const TOKEN_KEY = "secureProxyToken";
const USERNAME_KEY = "secureProxyUsername";
const ROLE_KEY = "secureProxyRole";
const PERMISSIONS_KEY = "secureProxyPermissions";
const THEME_KEY = "secureProxyTheme";
const REFRESH_INTERVAL_MS = 15000;

const chartPalette = ["#4f8cff", "#39c6a5", "#ffb648", "#ff6f91", "#7d6bff", "#23b7ff"];

let liveRefreshHandle = null;
let currentManagedUsers = [];

document.addEventListener("DOMContentLoaded", () => {
    applyTheme(loadTheme());
    bindThemeToggle();

    if (document.getElementById("loginForm")) {
        initializeLoginPage();
    }

    if (document.getElementById("fetchButton")) {
        initializeDashboardPage();
    }
});

function initializeLoginPage() {
    const loginForm = document.getElementById("loginForm");
    const loginButton = document.getElementById("loginButton");
    const loginMessage = document.getElementById("loginMessage");

    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
        window.location.href = "dashboard.html";
        return;
    }

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        loginButton.disabled = true;
        setFeedback(loginMessage, "Authenticating against secure backend...", "info");

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        try {
            const payload = await apiRequest("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            }, false);

            if (!payload.token) {
                throw new Error("Login succeeded but no token was returned by the backend.");
            }

            localStorage.setItem(TOKEN_KEY, payload.token);
            localStorage.setItem(USERNAME_KEY, payload.username || username);
            localStorage.setItem(ROLE_KEY, payload.role || "USER");
            localStorage.setItem(PERMISSIONS_KEY, JSON.stringify(payload.permissions || []));

            setFeedback(loginMessage, "Authentication successful. Loading dashboard...", "success");
            window.setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 400);
        } catch (error) {
            setFeedback(loginMessage, error.message || "Unable to reach backend.", "error");
        } finally {
            loginButton.disabled = false;
        }
    });
}

function initializeDashboardPage() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
        window.location.href = "index.html";
        return;
    }

    const username = localStorage.getItem(USERNAME_KEY) || "Authenticated User";
    const role = localStorage.getItem(ROLE_KEY) || "USER";
    const permissions = loadPermissions();
    const canManageUsers = permissions.includes("USER_MANAGE");

    document.getElementById("sessionUser").textContent = username;
    document.getElementById("sessionRole").textContent = role;
    document.getElementById("sessionPermissions").textContent = permissions.join(", ") || "None";

    const dashboardMessage = document.getElementById("dashboardMessage");
    const adminMessage = document.getElementById("adminMessage");
    const output = document.getElementById("output");
    const fetchButton = document.getElementById("fetchButton");
    const logoutButton = document.getElementById("logoutButton");
    const manualRefreshButton = document.getElementById("manualRefreshButton");
    const userForm = document.getElementById("userForm");
    const cancelEditButton = document.getElementById("cancelEditButton");
    const managedRoleSelect = document.getElementById("managedRole");

    configureRoleSections(canManageUsers);
    resetUserForm();

    fetchButton.addEventListener("click", async () => {
        const clientRef = document.getElementById("clientRef").value.trim();
        if (!clientRef) {
            setFeedback(dashboardMessage, "Please provide a client reference before sending the request.", "error");
            return;
        }

        fetchButton.disabled = true;
        output.textContent = "Loading protected proxy record...";
        setFeedback(dashboardMessage, "Sending authenticated request...", "info");

        try {
            const payload = await apiRequest(`/api/proxy/data?clientRef=${encodeURIComponent(clientRef)}`);
            output.textContent = JSON.stringify(payload, null, 2);
            setFeedback(dashboardMessage, "Proxy data fetched successfully.", "success");
        } catch (error) {
            output.textContent = "Unable to load proxy data.";
            setFeedback(dashboardMessage, error.message, "error");
        } finally {
            fetchButton.disabled = false;
        }
    });

    manualRefreshButton.addEventListener("click", () => {
        refreshDashboard(canManageUsers, adminMessage);
    });

    logoutButton.addEventListener("click", () => {
        clearSession();
        window.location.href = "index.html";
    });

    if (userForm) {
        userForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            await handleUserFormSubmit(adminMessage, canManageUsers);
        });
    }

    if (cancelEditButton) {
        cancelEditButton.addEventListener("click", resetUserForm);
    }

    if (managedRoleSelect) {
        managedRoleSelect.addEventListener("change", () => {
            if (!document.getElementById("editingUserId").value) {
                applyPermissionTemplate(managedRoleSelect.value);
            }
        });
    }

    refreshDashboard(canManageUsers, adminMessage);
    liveRefreshHandle = window.setInterval(() => refreshDashboard(canManageUsers, adminMessage, true), REFRESH_INTERVAL_MS);
    window.addEventListener("beforeunload", () => {
        if (liveRefreshHandle) {
            window.clearInterval(liveRefreshHandle);
        }
    });
}

async function refreshDashboard(canManageUsers, adminMessage, silent = false) {
    try {
        const summary = await apiRequest("/api/dashboard/summary");
        renderSummary(summary);

        if (canManageUsers) {
            const users = await apiRequest("/api/admin/users");
            renderUsersTable(users);
            if (!silent) {
                setFeedback(adminMessage, "Admin data synchronized.", "success");
            }
        }
    } catch (error) {
        if (!silent) {
            const messageTarget = canManageUsers ? adminMessage : document.getElementById("dashboardMessage");
            setFeedback(messageTarget, error.message, "error");
        }
    }
}

function renderSummary(summary) {
    document.getElementById("sessionUser").textContent = summary.username;
    document.getElementById("sessionRole").textContent = summary.role;
    document.getElementById("lastUpdated").textContent = formatDateTime(summary.generatedAt);
    document.getElementById("metricUsers").textContent = summary.totalUsers;
    document.getElementById("metricRecords").textContent = summary.totalProxyRecords;
    document.getElementById("metricAdmins").textContent = summary.adminUsers;
    document.getElementById("metricStandardUsers").textContent = summary.standardUsers;

    renderActivity(summary.recentActivity || []);
    renderBarChart("classificationChart", summary.classificationDistribution || []);
    renderLegend("classificationLegend", summary.classificationDistribution || []);
    renderDoughnutChart("roleChart", summary.roleDistribution || []);
    renderLegend("roleLegend", summary.roleDistribution || []);
}

function configureRoleSections(canManageUsers) {
    const adminPanel = document.getElementById("adminPanel");
    const userAccessNotice = document.getElementById("userAccessNotice");

    if (canManageUsers) {
        adminPanel.classList.remove("hidden");
        userAccessNotice.classList.add("hidden");
    } else {
        adminPanel.classList.add("hidden");
        userAccessNotice.classList.remove("hidden");
    }
}

async function handleUserFormSubmit(adminMessage, canManageUsers) {
    if (!canManageUsers) {
        setFeedback(adminMessage, "You do not have permission to manage users.", "error");
        return;
    }

    const editingUserId = document.getElementById("editingUserId").value;
    const username = document.getElementById("managedUsername").value.trim();
    const password = document.getElementById("managedPassword").value;
    const role = document.getElementById("managedRole").value;
    const permissions = getSelectedPermissions();

    if (!permissions.length) {
        setFeedback(adminMessage, "Select at least one permission.", "error");
        return;
    }

    const body = { username, role, permissions };
    if (password.trim()) {
        body.password = password;
    }

    if (!editingUserId && !password.trim()) {
        setFeedback(adminMessage, "Password is required when creating a new user.", "error");
        return;
    }

    try {
        if (editingUserId) {
            await apiRequest(`/api/admin/users/${editingUserId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });
            setFeedback(adminMessage, "User updated successfully.", "success");
        } else {
            await apiRequest("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });
            setFeedback(adminMessage, "User created successfully.", "success");
        }

        resetUserForm();
        await refreshDashboard(canManageUsers, adminMessage, true);
    } catch (error) {
        setFeedback(adminMessage, error.message, "error");
    }
}

function renderUsersTable(users) {
    const tableBody = document.getElementById("usersTableBody");
    if (!tableBody) {
        return;
    }

    currentManagedUsers = users;

    if (!users.length) {
        tableBody.innerHTML = '<tr><td colspan="5">No users found.</td></tr>';
        return;
    }

    tableBody.innerHTML = users.map((user) => `
        <tr>
            <td>${escapeHtml(String(user.id))}</td>
            <td>${escapeHtml(user.username)}</td>
            <td><span class="table-role">${escapeHtml(user.role)}</span></td>
            <td>${renderPermissionBadges(user.permissions || [])}</td>
            <td>
                <div class="table-actions">
                    <button class="table-button" type="button" data-action="edit" data-id="${user.id}">Edit</button>
                    <button class="table-button danger" type="button" data-action="delete" data-id="${user.id}" data-username="${escapeHtml(user.username)}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("");

    tableBody.querySelectorAll("button[data-action='edit']").forEach((button) => {
        button.addEventListener("click", () => beginEditUser(Number(button.dataset.id)));
    });

    tableBody.querySelectorAll("button[data-action='delete']").forEach((button) => {
        button.addEventListener("click", () => deleteUser(button.dataset.id, button.dataset.username));
    });
}

function beginEditUser(userId) {
    const user = currentManagedUsers.find((entry) => entry.id === userId);
    if (!user) {
        return;
    }

    document.getElementById("editingUserId").value = user.id;
    document.getElementById("managedUsername").value = user.username;
    document.getElementById("managedPassword").value = "";
    document.getElementById("managedRole").value = user.role;
    setSelectedPermissions(user.permissions || []);
    document.getElementById("saveUserButton").textContent = "Update User";
}

function resetUserForm() {
    const form = document.getElementById("userForm");
    if (form) {
        form.reset();
    }

    if (document.getElementById("editingUserId")) {
        document.getElementById("editingUserId").value = "";
    }

    if (document.getElementById("saveUserButton")) {
        document.getElementById("saveUserButton").textContent = "Save User";
    }

    if (document.getElementById("managedRole")) {
        document.getElementById("managedRole").value = "USER";
        applyPermissionTemplate("USER");
    }
}

function applyPermissionTemplate(role) {
    if (role === "ADMIN") {
        setSelectedPermissions(["DASHBOARD_VIEW", "PROXY_READ", "CONFIDENTIAL_READ", "USER_MANAGE"]);
        return;
    }

    setSelectedPermissions(["DASHBOARD_VIEW", "PROXY_READ"]);
}

async function deleteUser(id, username) {
    const adminMessage = document.getElementById("adminMessage");
    const confirmed = window.confirm(`Delete user "${username}"?`);
    if (!confirmed) {
        return;
    }

    try {
        await apiRequest(`/api/admin/users/${id}`, { method: "DELETE" });
        setFeedback(adminMessage, "User deleted successfully.", "success");
        await refreshDashboard(true, adminMessage, true);
    } catch (error) {
        setFeedback(adminMessage, error.message, "error");
    }
}

function renderActivity(activity) {
    const container = document.getElementById("activityList");
    if (!container) {
        return;
    }

    if (!activity.length) {
        container.innerHTML = '<div class="activity-item"><strong>No activity yet</strong><span>Recent secured events will appear here.</span></div>';
        return;
    }

    container.innerHTML = activity.map((item) => `
        <article class="activity-item">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.description)}</span>
            <time>${escapeHtml(formatDateTime(item.timestamp))}</time>
        </article>
    `).join("");
}

function renderLegend(containerId, items) {
    const container = document.getElementById(containerId);
    if (!container) {
        return;
    }

    if (!items.length) {
        container.innerHTML = '<span class="legend-empty">No chart data available.</span>';
        return;
    }

    container.innerHTML = items.map((item, index) => `
        <div class="legend-item">
            <span class="legend-swatch" style="background:${chartPalette[index % chartPalette.length]}"></span>
            <span>${escapeHtml(item.label)} (${item.value})</span>
        </div>
    `).join("");
}

function renderBarChart(canvasId, items) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        return;
    }

    const ctx = canvas.getContext("2d");
    const ratio = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

    const theme = document.documentElement.dataset.theme || "dark";
    const textColor = theme === "light" ? "#203247" : "#d7e6f5";
    const gridColor = theme === "light" ? "rgba(32,50,71,0.1)" : "rgba(215,230,245,0.12)";

    if (!items.length) {
        drawEmptyState(ctx, canvas.clientWidth, canvas.clientHeight, textColor);
        return;
    }

    const padding = 32;
    const chartHeight = canvas.clientHeight - padding * 2;
    const chartWidth = canvas.clientWidth - padding * 2;
    const maxValue = Math.max(...items.map((item) => item.value), 1);
    const barWidth = Math.max(24, chartWidth / items.length - 18);

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
        const y = padding + (chartHeight / 3) * i;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(canvas.clientWidth - padding, y);
        ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.font = "12px Manrope";
    ctx.fillStyle = textColor;

    items.forEach((item, index) => {
        const barHeight = (item.value / maxValue) * (chartHeight - 20);
        const x = padding + index * (chartWidth / items.length) + 9;
        const y = canvas.clientHeight - padding - barHeight;

        ctx.fillStyle = chartPalette[index % chartPalette.length];
        roundRect(ctx, x, y, barWidth, barHeight, 14);
        ctx.fill();

        ctx.fillStyle = textColor;
        ctx.fillText(String(item.value), x + barWidth / 2, y - 10);
        ctx.fillText(item.label, x + barWidth / 2, canvas.clientHeight - 10);
    });
}

function renderDoughnutChart(canvasId, items) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        return;
    }

    const ctx = canvas.getContext("2d");
    const ratio = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

    const theme = document.documentElement.dataset.theme || "dark";
    const textColor = theme === "light" ? "#203247" : "#d7e6f5";

    if (!items.length) {
        drawEmptyState(ctx, canvas.clientWidth, canvas.clientHeight, textColor);
        return;
    }

    const total = items.reduce((sum, item) => sum + item.value, 0);
    let startAngle = -Math.PI / 2;
    const centerX = canvas.clientWidth / 2;
    const centerY = canvas.clientHeight / 2;
    const radius = Math.min(centerX, centerY) - 18;
    const innerRadius = radius * 0.58;

    items.forEach((item, index) => {
        const sliceAngle = (item.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = chartPalette[index % chartPalette.length];
        ctx.fill();
        startAngle += sliceAngle;
    });

    ctx.beginPath();
    ctx.fillStyle = theme === "light" ? "#f4f8fb" : "#08111d";
    ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.font = "700 28px Manrope";
    ctx.fillText(String(total), centerX, centerY);
    ctx.font = "12px Manrope";
    ctx.fillText("Total roles", centerX, centerY + 22);
}

function drawEmptyState(ctx, width, height, textColor) {
    ctx.fillStyle = textColor;
    ctx.font = "14px Manrope";
    ctx.textAlign = "center";
    ctx.fillText("No data available", width / 2, height / 2);
}

function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

async function apiRequest(path, options = {}, requiresAuth = true) {
    const headers = { ...(options.headers || {}) };
    if (requiresAuth) {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) {
            clearSession();
            window.location.href = "index.html";
            throw new Error("Your session has expired. Please log in again.");
        }
        headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    } catch (error) {
        throw new Error("Unable to reach the backend service.");
    }

    const payload = await parseJsonResponse(response);
    if (!response.ok) {
        if (response.status === 401) {
            clearSession();
            window.location.href = "index.html";
        } else if (response.status === 403) {
            showToast(payload.message || "You do not have permission to perform this action.", "error");
        }
        throw new Error(payload.message || "Request failed.");
    }

    return payload;
}

async function parseJsonResponse(response) {
    const text = await response.text();
    if (!text) {
        return {};
    }

    try {
        return JSON.parse(text);
    } catch (error) {
        throw new Error("Backend returned an invalid response.");
    }
}

function bindThemeToggle() {
    const button = document.getElementById("themeToggle");
    if (!button) {
        return;
    }

    updateThemeButton(button, loadTheme());
    button.addEventListener("click", () => {
        const nextTheme = loadTheme() === "light" ? "dark" : "light";
        localStorage.setItem(THEME_KEY, nextTheme);
        applyTheme(nextTheme);
        updateThemeButton(button, nextTheme);
        if (document.getElementById("roleChart")) {
            refreshDashboard(loadPermissions().includes("USER_MANAGE"), document.getElementById("adminMessage"), true);
        }
    });
}

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
}

function loadTheme() {
    return localStorage.getItem(THEME_KEY) || "dark";
}

function updateThemeButton(button, theme) {
    const nextThemeLabel = theme === "light" ? "Dark Mode" : "Light Mode";
    const iconMarkup = theme === "light"
        ? `
            <svg class="button-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/>
            </svg>
        `
        : `
            <svg class="button-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/>
                <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"/>
            </svg>
        `;

    button.innerHTML = `
        <span class="button-content">
            ${iconMarkup}
            <span class="button-label">${nextThemeLabel}</span>
        </span>
    `;
    button.title = `Switch to ${nextThemeLabel.toLowerCase()}`;
}

function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(PERMISSIONS_KEY);
}

function setFeedback(element, message, tone) {
    if (!element) {
        return;
    }
    element.textContent = message;
    element.className = `feedback ${tone}`;
}

function showToast(message, tone) {
    let toast = document.getElementById("appToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "appToast";
        toast.className = "app-toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.className = `app-toast ${tone}`;

    window.clearTimeout(showToast.dismissTimer);
    showToast.dismissTimer = window.setTimeout(() => {
        toast.className = "app-toast hidden";
    }, 3200);
}

function formatDateTime(value) {
    if (!value) {
        return "Unavailable";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString();
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function loadPermissions() {
    try {
        return JSON.parse(localStorage.getItem(PERMISSIONS_KEY) || "[]");
    } catch (error) {
        return [];
    }
}

function getSelectedPermissions() {
    return Array.from(document.querySelectorAll("input[name='managedPermissions']:checked"))
        .map((input) => input.value);
}

function setSelectedPermissions(permissions) {
    document.querySelectorAll("input[name='managedPermissions']").forEach((input) => {
        input.checked = permissions.includes(input.value);
    });
}

function renderPermissionBadges(permissions) {
    if (!permissions.length) {
        return '<span class="permission-badge muted">None</span>';
    }

    return permissions
        .map((permission) => `<span class="permission-badge">${escapeHtml(permission)}</span>`)
        .join(" ");
}
