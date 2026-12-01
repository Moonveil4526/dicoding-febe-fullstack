// Global Profile Loader - Load user data dynamically on all pages

async function loadUserProfile() {
  const token = localStorage.getItem("token");

  // Check if user is logged in
  if (!token) {
    // Redirect to login if not authenticated (except on login/register pages)
    const currentPath = window.location.pathname;
    if (
      !currentPath.includes("login.html") &&
      !currentPath.includes("register.html")
    ) {
      window.location.href = "../login.html";
    }
    return;
  }

  // Fetch user profile from database
  try {
    const response = await fetch("/api/profile", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      console.error("Failed to fetch profile");
      return;
    }

    const data = await response.json();
    const userData = data.user || data; // Handle both wrapped and unwrapped response
    const userName = userData.name || "User";
    const userEmail = userData.email || "";
    const userPhone = userData.phone || "";
    const profilePicture = userData.profile_picture;

    // Update all elements with data-user-name attribute
    const userNameElements = document.querySelectorAll("[data-user-name]");
    userNameElements.forEach((el) => {
      el.textContent = userName;
    });

    // Update all elements with data-user-email attribute
    const userEmailElements = document.querySelectorAll("[data-user-email]");
    userEmailElements.forEach((el) => {
      el.textContent = userEmail;
    });

    // Update all elements with data-user-phone attribute
    const userPhoneElements = document.querySelectorAll("[data-user-phone]");
    userPhoneElements.forEach((el) => {
      el.textContent = userPhone;
    });

    // Update avatar images from database
    const avatarElements = document.querySelectorAll("[data-user-avatar]");
    avatarElements.forEach((el) => {
      if (profilePicture) {
        el.src = `${profilePicture}`;
        el.classList.add("object-cover");
      } else {
        el.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
          userName
        )}&background=f59e0b&color=fff&size=120`;
      }
    });

    // Update any profile name in header/sidebar
    const headerNameElements = document.querySelectorAll(".user-profile-name");
    headerNameElements.forEach((el) => {
      el.textContent = userName;
    });

    console.log("User profile loaded from database:", {
      userName,
      userEmail,
      hasProfilePicture: !!profilePicture,
    });
  } catch (error) {
    console.error("Error loading user profile:", error);
  }
}

// Auto-load profile when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadUserProfile);
} else {
  loadUserProfile();
}

// Listen for storage changes (login from another tab)
window.addEventListener("storage", (e) => {
  if (e.key === "userName" || e.key === "userEmail" || e.key === "token") {
    loadUserProfile();
  }
});

// Export for use in other scripts
window.loadUserProfile = loadUserProfile;
