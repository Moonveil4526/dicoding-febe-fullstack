async function saveUserDetails() {
  const fullName = document.getElementById("fullName").value;
  const emailVal = document.getElementById("email").value;
  const phoneVal = document.getElementById("telephone").value;

  if (!fullName || !emailVal || !phoneVal) {
    alert("Mohon lengkapi semua data!");
    return;
  }

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Sesi Anda telah berakhir. Silakan login kembali.");
      window.location.href = "../login.html";
      return;
    }

    // Send to server
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: fullName,
        email: emailVal,
        phone: phoneVal,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Gagal mengupdate profile");
      return;
    }

    // Save to localStorage
    localStorage.setItem("userName", fullName);
    localStorage.setItem("userEmail", emailVal);
    localStorage.setItem("userPhone", phoneVal);

    // Update display
    displayName.textContent = fullName;
    displayEmail.textContent = emailVal;
    displayPhone.textContent = phoneVal;

    profileAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
      fullName
    )}&background=f59e0b&color=fff&size=120`;

    showSuccessMessage();
  } catch (error) {
    console.error("Error updating profile:", error);
    alert("Terjadi kesalahan saat mengupdate profile");
  }
}

// Load user data from localStorage on page load
window.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");

  // Try to fetch from server first
  if (token) {
    try {
      const response = await fetch("/api/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const user = data.user;

        // Update localStorage with server data
        localStorage.setItem("userName", user.name);
        localStorage.setItem("userEmail", user.email);
        localStorage.setItem("userPhone", user.phone || "08xxxxxxxxxx");

        // Update display
        if (displayName) displayName.textContent = user.name;
        if (displayEmail) displayEmail.textContent = user.email;
        if (displayPhone)
          displayPhone.textContent = user.phone || "08xxxxxxxxxx";

        // Update form inputs
        if (document.getElementById("fullName"))
          document.getElementById("fullName").value = user.name;
        if (document.getElementById("email"))
          document.getElementById("email").value = user.email;
        if (document.getElementById("telephone"))
          document.getElementById("telephone").value = user.phone || "";

        // Update avatar - use ONLY database data, no localStorage fallback
        // Update ALL avatar elements including header badge
        const profilePicture = user.profile_picture;
        const avatarUrl = profilePicture
          ? `${profilePicture}`
          : `https://ui-avatars.com/api/?name=${encodeURIComponent(
              user.name
            )}&background=f59e0b&color=fff&size=120`;

        // Update main profile avatar
        if (profileAvatar) {
          profileAvatar.src = avatarUrl;
          profileAvatar.classList.add("object-cover");
        }

        // Update ALL avatar elements (including header badge)
        document.querySelectorAll("[data-user-avatar]").forEach((el) => {
          el.src = avatarUrl;
        });

        return;
      }
    } catch (error) {
      console.error("Error loading profile from server:", error);
    }
  }

  // Fallback to localStorage if server fetch fails
  const userName = localStorage.getItem("userName") || "User";
  const userEmail = localStorage.getItem("userEmail") || "user@email.com";
  const userPhone = localStorage.getItem("userPhone") || "08xxxxxxxxxx";

  // Update all user name displays
  const userNameElements = document.querySelectorAll("[data-user-name]");
  userNameElements.forEach((el) => {
    el.textContent = userName;
  });

  // Update profile card
  if (displayName) displayName.textContent = userName;
  if (displayEmail) displayEmail.textContent = userEmail;
  if (displayPhone) displayPhone.textContent = userPhone;

  // Update form inputs
  if (document.getElementById("fullName"))
    document.getElementById("fullName").value = userName;
  if (document.getElementById("email"))
    document.getElementById("email").value = userEmail;
  if (document.getElementById("telephone"))
    document.getElementById("telephone").value = userPhone;

  // Update avatar
  if (profileAvatar) {
    profileAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
      userName
    )}&background=f59e0b&color=fff&size=120`;
  }

  // Update header user name
  const headerUserName = document.querySelector(".flex.items-center.gap-3 p");
  if (headerUserName) {
    headerUserName.textContent = userName;
  }
});

async function changePassword() {
  if (!oldPassword.value || !newPassword.value || !confirmPassword.value) {
    alert("Mohon lengkapi semua field password!");
    return;
  }

  if (newPassword.value !== confirmPassword.value) {
    alert("Password baru dan konfirmasi password tidak cocok!");
    return;
  }

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Sesi Anda telah berakhir. Silakan login kembali.");
      window.location.href = "../login.html";
      return;
    }

    // Send to server
    const response = await fetch("/api/password", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        oldPassword: oldPassword.value,
        newPassword: newPassword.value,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Gagal mengubah password");
      return;
    }

    showSuccessMessage();

    oldPassword.value = "";
    newPassword.value = "";
    confirmPassword.value = "";
  } catch (error) {
    console.error("Error changing password:", error);
    alert("Terjadi kesalahan saat mengubah password");
  }
}

function handleForgotPassword(e) {
  e.preventDefault();
  alert("Link reset password telah dikirim ke email Anda!");
}

function handleLogout() {
  // Show simple loading
  const loading = document.createElement("div");
  loading.className =
    "fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center";
  loading.innerHTML = `
    <div class="bg-white rounded-2xl p-8 shadow-2xl flex flex-col items-center gap-4">
      <div class="w-12 h-12 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      <p class="text-slate-700 font-medium">Logging out...</p>
    </div>
  `;
  document.body.appendChild(loading);

  // Clear storage and redirect
  setTimeout(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPhone");
    localStorage.removeItem("user");
    localStorage.removeItem("userProfilePicture");
    window.location.href = "../login.html";
  }, 800);
}

const logoutStyle = document.createElement("style");
logoutStyle.textContent = `
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `;
document.head.appendChild(logoutStyle);

function showSuccessMessage() {
  const msg = document.getElementById("successMessage");
  msg.classList.remove("hidden");
  setTimeout(() => msg.classList.add("hidden"), 3000);
}

// DOM Elements - will be initialized after DOM loaded
let avatarInput,
  profileAvatar,
  telephone,
  email,
  displayName,
  displayEmail,
  displayPhone;
let oldPassword, newPassword, confirmPassword;

// Initialize elements and event listeners after DOM loaded
window.addEventListener("DOMContentLoaded", () => {
  // Get DOM elements
  avatarInput = document.getElementById("avatarInput");
  profileAvatar = document.getElementById("profileAvatar");
  telephone = document.getElementById("telephone");
  email = document.getElementById("email");
  displayName = document.getElementById("displayName");
  displayEmail = document.getElementById("displayEmail");
  displayPhone = document.getElementById("displayPhone");
  oldPassword = document.getElementById("oldPassword");
  newPassword = document.getElementById("newPassword");
  confirmPassword = document.getElementById("confirmPassword");

  // Setup telephone input validation
  if (telephone) {
    telephone.addEventListener("input", (e) => {
      // Remove non-numeric characters
      e.target.value = e.target.value.replace(/[^0-9]/g, "");

      // Limit to 13 characters
      if (e.target.value.length > 13) {
        e.target.value = e.target.value.slice(0, 13);
      }
    });
  }

  // Setup email validation
  if (email) {
    email.addEventListener("input", (e) => {
      const reg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      e.target.classList.toggle("border-red-500", !reg.test(e.target.value));
    });
  }

  // Setup profile picture upload
  if (avatarInput && profileAvatar) {
    avatarInput.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // Validate file type
      const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
      ];
      if (!allowedTypes.includes(file.type)) {
        alert("Format file tidak didukung. Gunakan JPEG, JPG, PNG, atau GIF.");
        avatarInput.value = "";
        return;
      }

      // Validate file size (5MB max)
      const maxSize = 5 * 1024 * 1024; // 5MB in bytes
      if (file.size > maxSize) {
        alert("Ukuran file terlalu besar. Maksimal 5MB.");
        avatarInput.value = "";
        return;
      }

      try {
        // Show loading state
        profileAvatar.classList.add("opacity-50");

        // Create FormData
        const formData = new FormData();
        formData.append("profile_picture", file);

        // Upload to server
        const token = localStorage.getItem("token");
        const response = await fetch(
          "/api/profile/picture",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          }
        );

        const data = await response.json();

        if (response.ok) {
          // Update avatar with new image
          profileAvatar.src = `${data.profile_picture}`;
          profileAvatar.classList.remove("opacity-50");

          // Update all avatar elements across the page
          document.querySelectorAll("[data-user-avatar]").forEach((el) => {
            el.src = `${data.profile_picture}`;
          });

          // Show beautiful success notification
          showUploadSuccessNotification();
        } else {
          throw new Error(data.message || "Gagal mengupload foto profil");
        }
      } catch (error) {
        console.error("Upload error:", error);
        alert(
          "Terjadi kesalahan saat mengupload foto profil: " + error.message
        );
        profileAvatar.classList.remove("opacity-50");
      }

      // Reset file input
      avatarInput.value = "";
    });
  }
});

function showUploadSuccessNotification() {
  const notification = document.createElement("div");
  notification.className = "fixed top-4 right-4 z-50 animate-slide-in-right";
  notification.innerHTML = `
    <div class="bg-gradient-to-r from-slate-800 to-slate-900 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 min-w-[340px] max-w-md border border-slate-700">
      <div class="flex-shrink-0 w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
        <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
        </svg>
      </div>
      <div class="flex-1">
        <p class="font-semibold text-base mb-0.5">Foto Profil Berhasil Diperbarui</p>
        <p class="text-sm text-slate-300">Perubahan telah disimpan ke sistem</p>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" class="flex-shrink-0 w-8 h-8 rounded-lg hover:bg-slate-700 flex items-center justify-center transition-colors">
        <svg class="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add("animate-slide-out-right");
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

// Add animation styles
const uploadAnimationStyle = document.createElement("style");
uploadAnimationStyle.textContent = `
  @keyframes slide-in-right {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slide-out-right {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
  
  .animate-slide-in-right {
    animation: slide-in-right 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  
  .animate-slide-out-right {
    animation: slide-out-right 0.3s cubic-bezier(0.4, 0, 1, 1);
  }
`;
document.head.appendChild(uploadAnimationStyle);
