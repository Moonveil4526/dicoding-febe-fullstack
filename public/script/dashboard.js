// DASHBOARD.JS - COMPLETE VERSION

// Global error handler
window.addEventListener("error", (event) => {
  console.error("🚨 Global JS Error:", event.error);
});

window.addEventListener("unhandledrejection", (event) => {
  console.error("🚨 Unhandled Promise Rejection:", event.reason);
});

// Load dashboard statistics
async function loadDashboardStats() {
  try {
    const token = localStorage.getItem("token");
    console.log("🔐 Token check:", token ? "Token found" : "❌ NO TOKEN FOUND");
    
    if (!token) {
      console.error("❌ No token found - cannot load stats");
      return;
    }

    console.log("📡 Calling /api/course-progress/dashboard-stats");
    const response = await fetch("/api/course-progress/dashboard-stats", {
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    console.log(`📊 Response status: ${response.status}`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("📦 Response data:", result);
    
    if (result.success) {
      const stats = result.data;
      
      console.log("📊 REAL-TIME STATS FROM DATABASE:");
      console.log(`  ├─ Total Kursus: ${stats.total_courses}`);
      console.log(`  ├─ Total Modul Dibaca: ${stats.total_modules_read} (${stats.modules_change_percent > 0 ? '+' : ''}${stats.modules_change_percent}% vs minggu lalu)`);
      console.log(`  └─ Jam Belajar Minggu Ini: ${stats.total_hours_weekly}h (${stats.hours_change_percent > 0 ? '+' : ''}${stats.hours_change_percent}% vs minggu lalu)`);
      
      // Get all stat-value elements in order: Kursus, Modul, Jam Belajar (3 cards)
      const statCards = document.querySelectorAll(".stat-card");
      
      console.log(`📍 Found ${statCards.length} stat cards in DOM`);
      
      if (statCards.length >= 3) {
        // Update Kursus (total courses enrolled) + persentase perubahan
        const kursusValue = statCards[0].querySelector(".stat-value");
        const kursusChange = statCards[0].querySelector(".stat-change");
        if (kursusValue) {
          animateValue(kursusValue, 0, stats.total_courses);
          console.log(`✅ Updated Kursus: ${stats.total_courses}`);
        }
        if (kursusChange && stats.courses_change_percent !== undefined) {
          updateChangeIndicator(kursusChange, stats.courses_change_percent);
        }
        
        // Update Modul (total modules read) + persentase perubahan
        const modulValue = statCards[1].querySelector(".stat-value");
        const modulChange = statCards[1].querySelector(".stat-change");
        if (modulValue) {
          animateValue(modulValue, 0, stats.total_modules_read);
          console.log(`✅ Updated Modul: ${stats.total_modules_read}`);
        }
        if (modulChange && stats.modules_change_percent !== undefined) {
          updateChangeIndicator(modulChange, stats.modules_change_percent);
        }
        
        // Update Jam Belajar (total hours weekly) + persentase perubahan
        const jamValue = statCards[2].querySelector(".stat-value");
        const jamChange = statCards[2].querySelector(".stat-change");
        const jamUnit = statCards[2].querySelector(".stat-label"); // Untuk update unit
        if (jamValue) {
          // Gunakan total_seconds untuk perhitungan menit yang konsisten dengan bar chart
          const totalSeconds = stats.total_seconds_weekly || 0;
          const totalMinutes = Math.round(totalSeconds / 60); // Bulatkan seperti bar chart
          
          // Konversi ke menit jika < 1 jam untuk display yang lebih jelas
          if (stats.total_hours_weekly < 1) {
            animateValue(jamValue, 0, totalMinutes, 0); // Tampilkan tanpa desimal
            // Update unit label ke "Menit Belajar"
            if (jamUnit) {
              jamUnit.textContent = "Menit Belajar";
            }
            console.log(`✅ Updated Jam Belajar: ${totalMinutes} menit (${totalSeconds} detik)`);
          } else {
            animateValue(jamValue, 0, stats.total_hours_weekly, 2); // Tampilkan dalam jam
            if (jamUnit) {
              jamUnit.textContent = "Jam Belajar";
            }
            console.log(`✅ Updated Jam Belajar: ${stats.total_hours_weekly} jam`);
          }
        }
        if (jamChange && stats.hours_change_percent !== undefined) {
          updateChangeIndicator(jamChange, stats.hours_change_percent);
        }
      } else {
        console.warn(`⚠️ Expected 3 stat cards, found ${statCards.length}`);
      }

      console.log("📊 Dashboard stats loaded successfully:", stats);
    } else {
      console.error("❌ API returned success: false", result);
    }
  } catch (error) {
    console.error("❌ Error loading dashboard stats:", error);
  }
}

// Load enrolled courses with progress for Learning Path section
async function loadLearningPathCourses() {
  // Kosongkan fungsi ini dulu - biarkan UI default tanpa dinamis
  console.log("Learning path courses loading disabled");
}

// Helper function untuk set progress kosong
function updateEmptyProgress(dropdownId) {
  const pathCard = document.querySelector(`#dropdown-${dropdownId}`)?.closest('.path-card');
  if (!pathCard) return;

  const progressBar = pathCard.querySelector('.progress');
  const progressText = pathCard.querySelector('.progress-text');

  if (progressBar) progressBar.style.width = '0%';
  if (progressText) progressText.textContent = '0% / 0 kursus';
}

// Render learning path dropdown with courses and modules
async function renderLearningPathDropdown(dropdownId, courses) {
  const dropdownEl = document.getElementById(`dropdown-${dropdownId}`);
  if (!dropdownEl) return;

  const token = localStorage.getItem("token");
  let html = '<div class="border"></div>';

  if (courses.length === 0) {
    html += '<p class="text-slate-500 text-sm italic">Belum ada kursus yang diambil.</p>';
    dropdownEl.innerHTML = html;
    updateEmptyProgress(dropdownId);
    return;
  }

  // Fetch detailed course info including modules for each course
  for (const course of courses) {
    try {
      // Fetch course details to get modules
      const detailResponse = await fetch(`/api/courses/${course.id}`, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });

      if (detailResponse.ok) {
        const detailResult = await detailResponse.json();
        const modules = detailResult.data?.modules || [];
        const progressPercent = course.progress_percent || 0;
        const modulesRead = course.modules_read || [];

        // Create course item dengan format UI yang SAMA seperti aslinya
        html += `
          <!-- Sub ${course.id} -->
          <div class="flex items-center justify-between">
            <span class="text-sm font-semibold text-slate-700">${course.title}</span>
            <div class="flex items-center gap-3 w-32">
              <div class="h-2 flex-1 bg-gray-200 rounded-full overflow-hidden">
                <div class="bg-${progressPercent === 100 ? 'green' : progressPercent >= 50 ? 'blue' : 'yellow'}-${progressPercent === 100 ? '600' : '500'} h-full" style="width: ${progressPercent}%"></div>
              </div>
              <span class="text-xs text-slate-600">${progressPercent.toFixed(0)}%</span>
            </div>
          </div>
        `;

        // Tambahkan modules jika ada
        if (modules.length > 0) {
          html += '<div class="ml-6 mt-2 space-y-1.5">';
          modules.forEach((module, index) => {
            const moduleNumber = index + 1;
            const isCompleted = modulesRead.includes(moduleNumber);
            html += `
              <div class="flex items-center gap-2">
                <svg class="w-4 h-4 ${isCompleted ? 'text-green-500' : 'text-gray-300'}" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                </svg>
                <span class="text-xs ${isCompleted ? 'text-slate-700' : 'text-slate-400'}">${module.title}</span>
              </div>
            `;
          });
          html += '</div>';
        }
      }
    } catch (error) {
      console.error(`Error loading course ${course.id} details:`, error);
    }
  }

  dropdownEl.innerHTML = html;

  // Update overall progress for this learning path
  updateLearningPathProgress(dropdownId, courses);
}

// Update learning path progress bar and title
function updateLearningPathProgress(dropdownId, courses) {
  const pathCard = document.querySelector(`#dropdown-${dropdownId}`).closest('.path-card');
  if (!pathCard) return;

  const progressBar = pathCard.querySelector('.progress');
  const progressText = pathCard.querySelector('.progress-text');
  const titleSpan = document.getElementById(`title-${dropdownId}`) || pathCard.querySelector('.text-base.font-semibold, .font-semibold');

  if (courses.length === 0) {
    if (progressBar) progressBar.style.width = '0%';
    if (progressText) progressText.textContent = '0% / 0 kursus';
    // Tidak perlu update title jika kosong, biarkan title default
    return;
  }

  // Calculate average progress
  const totalProgress = courses.reduce((sum, course) => sum + (course.progress_percent || 0), 0);
  const avgProgress = totalProgress / courses.length;
  const completedCourses = courses.filter(c => c.progress_percent === 100).length;

  if (progressBar) {
    progressBar.style.width = `${avgProgress}%`;
    // Update color based on progress
    if (avgProgress === 100) {
      progressBar.className = 'progress h-full bg-green-600';
    } else if (avgProgress >= 50) {
      progressBar.className = 'progress h-full bg-blue-600';
    } else {
      progressBar.className = 'progress h-full bg-yellow-500';
    }
  }

  if (progressText) {
    progressText.textContent = `${avgProgress.toFixed(0)}% / ${completedCourses} dari ${courses.length} kursus selesai`;
  }

  // Update icon color based on progress
  const iconSvg = pathCard.querySelector('svg.w-4.h-4');
  if (iconSvg) {
    if (avgProgress === 100) {
      iconSvg.className = 'w-4 h-4 text-green-600';
    } else if (avgProgress >= 50) {
      iconSvg.className = 'w-4 h-4 text-blue-600';
    } else {
      iconSvg.className = 'w-4 h-4 text-yellow-400';
    }
  }

  // Update title dengan jumlah courses
  if (titleSpan && courses.length > 0) {
    const originalText = titleSpan.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
    titleSpan.textContent = `${originalText} (${courses.length})`;
  }
}

// Animate number value
function animateValue(element, start, end, decimals = 1) {
  const duration = 1000; // 1 second
  const startTime = performance.now();
  const isDecimal = end % 1 !== 0;
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    const current = start + (end - start) * progress;
    element.textContent = isDecimal ? current.toFixed(decimals) : Math.floor(current);
    
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      element.textContent = isDecimal ? end.toFixed(decimals) : end;
    }
  }
  
  requestAnimationFrame(update);
}

// Update persentase naik/turun berdasarkan perbandingan minggu lalu
function updateChangeIndicator(element, changePercent) {
  if (!element) return;
  
  const absPercent = Math.abs(changePercent);
  const isPositive = changePercent > 0;
  const isNegative = changePercent < 0;
  
  // Reset class di container element
  element.classList.remove('text-green-600', 'text-red-500', 'text-gray-600', 'negative', 'positive');
  
  // Update SVG icon dengan circle background
  const svg = element.querySelector('svg');
  if (svg) {
    if (isPositive) {
      // HIJAU - naik (panah ke atas kanan)
      element.classList.add('text-green-600', 'positive');
      svg.innerHTML = `
        <!-- Background full-rounded -->
        <circle cx="12" cy="12" r="12" fill="#DCFCE7" />
        <!-- Icon panah ke atas-kanan dengan padding -->
        <path
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M7 17 L17 7 M17 7 H9 M17 7 V15"
        />
      `;
    } else if (isNegative) {
      // MERAH - turun (panah ke bawah kanan)
      element.classList.add('text-red-500', 'negative');
      svg.innerHTML = `
        <!-- Background full-rounded -->
        <circle cx="12" cy="12" r="12" fill="#FEE2E2" />
        <!-- Icon panah ke bawah-kanan dengan padding -->
        <path
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M7 7 L17 17 M17 17 H9 M17 17 V9"
        />
      `;
    } else {
      // ABU-ABU - sama (0%)
      element.classList.add('text-gray-600');
      svg.innerHTML = `
        <!-- Background full-rounded -->
        <circle cx="12" cy="12" r="12" fill="#F3F4F6" />
        <!-- Icon minus/horizontal -->
        <path
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M8 12 H16"
        />
      `;
    }
  }
  
  // Update text persentase
  const textSpan = element.querySelector('span');
  if (textSpan) {
    if (changePercent === 0) {
      textSpan.textContent = '0% minggu ini';
    } else if (isPositive) {
      textSpan.textContent = `+${absPercent}% minggu ini`;
    } else {
      textSpan.textContent = `-${absPercent}% minggu ini`;
    }
  }
  
  console.log(`📊 Change indicator updated: ${changePercent > 0 ? '+' : ''}${changePercent}%`);
}

// Interactive chart bars
document.addEventListener("DOMContentLoaded", async () => {
  console.log("📊 Dashboard DOMContentLoaded triggered");
  
  // Wait for DOM to be fully ready
  await new Promise(resolve => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", resolve);
    } else {
      resolve();
    }
  });
  
  // Also wait a small frame to ensure all DOM elements are painted
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Verify stat-card elements exist before loading
  const statCards = document.querySelectorAll(".stat-card");
  console.log(`📊 Found ${statCards.length} stat cards`);
  
  if (statCards.length >= 3) {
    console.log("✅ DOM ready with stat cards - loading stats");
    // Load dashboard stats from API
    loadDashboardStats();
  } else {
    console.error("❌ Not enough stat cards found in DOM");
  }
  
  // Load learning path courses - DISABLED
  // loadLearningPathCourses();
});

// Basic logout with confirmation
function handleLogout() {
  const modal = document.createElement("div");
  modal.className =
    "fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4";
  modal.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform animate-scale-in">
      <div class="flex items-center gap-3 mb-4">
        <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
          <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
        </div>
        <h3 class="text-xl font-bold text-slate-900">Konfirmasi Logout</h3>
      </div>
      <p class="text-slate-600 mb-6">Apakah Anda yakin ingin keluar dari akun Anda?</p>
      <div class="flex gap-3">
        <button id="cancelLogoutBtn" class="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition">
          Batal
        </button>
        <button id="confirmLogoutBtn" class="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold rounded-lg hover:from-red-700 hover:to-red-800 transition shadow-lg">
          Ya, Logout
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  document.getElementById("cancelLogoutBtn").onclick = () => {
    modal.remove();
  };

  document.getElementById("confirmLogoutBtn").onclick = () => {
    modal.remove();

    // Show loading spinner
    const spinner = document.createElement("div");
    spinner.className =
      "fixed inset-0 bg-black/50 z-50 flex items-center justify-center";
    spinner.innerHTML = `
      <div class="bg-white rounded-2xl p-6 shadow-2xl">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p class="text-lg font-semibold text-slate-900">Logging out...</p>
        </div>
      </div>
    `;
    document.body.appendChild(spinner);

    // Clear user-specific data
    if (window.clearUserData) {
      window.clearUserData();
    }

    // Clear auth data
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPhone");
    localStorage.removeItem("userProfilePicture");
    localStorage.removeItem("user");

    setTimeout(() => {
      window.location.href = "../login.html";
    }, 800);
  };
}

//////BARCHART
function getWeekPeriod(offset = 0) {
  // Gunakan waktu lokal Indonesia
  const today = new Date();
  const jakartaDate = new Date(today.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
  
  const day = jakartaDate.getDay() === 0 ? 7 : jakartaDate.getDay(); // 1=Mon, 7=Sun
  const monday = new Date(jakartaDate);
  monday.setDate(jakartaDate.getDate() - day + 1 + offset * 7);
  
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return {
    monday,
    sunday,
    label: `${monday.getDate()} - ${sunday.getDate()} ${sunday.toLocaleDateString(
      "id-ID",
      { month: "long", year: "numeric" }
    )}`,
  };
}

async function fetchLearningTimeData(offset) {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const { monday } = getWeekPeriod(offset);
    const response = await fetch('/api/learning-time/weekly', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) return null;
    const result = await response.json();
    
    console.log('📊 Learning time API response:', result);
    
    if (!result.success || !result.data) return null;

    // Convert API data to chart format
    const weekData = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      
      // Find matching data from API
      const dayData = result.data.find(item => {
        // item.date sudah dalam format string 'YYYY-MM-DD' dari backend
        const itemDate = typeof item.date === 'string' ? item.date : new Date(item.date).toISOString().split('T')[0];
        console.log(`Comparing: ${itemDate} === ${dateStr}`);
        return itemDate === dateStr;
      });
      
      const hours = dayData ? dayData.total_seconds / 3600 : 0;
      
      console.log(`📅 ${dateStr}:`, dayData ? `${hours.toFixed(2)} hours` : 'no data');
      weekData.push({ date: d, hours });
    }
    return weekData;
  } catch (error) {
    console.error('❌ Error fetching learning time:', error);
    return null;
  }
}

async function generateStudyData(offset) {
  // Try to get real data from API
  const realData = await fetchLearningTimeData(offset);
  if (realData) return realData;

  // Fallback: return empty data
  const { monday } = getWeekPeriod(offset);
  const arr = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    arr.push({ date: d, hours: 0 });
  }
  return arr;
}

function calcPercentage(current, prev) {
  const currSum = current.reduce((a, b) => a + b.hours, 0);
  const prevSum = prev.reduce((a, b) => a + b.hours, 0);

  // Convert to menit untuk pengecekan minimal 1 menit (60 detik = 1/60 jam ≈ 0.0167 jam)
  const currMinutes = Math.round(currSum * 60);
  const prevMinutes = Math.round(prevSum * 60);

  if (currMinutes < 1 && prevMinutes < 1) return 0; // Keduanya < 1 menit = 0%
  if (currMinutes < 1) return 0; // Minggu ini < 1 menit = 0% (diabaikan)

  if (prevMinutes === 0) {
    return 100; // Minggu lalu 0, minggu ini >= 1 menit = 100%
  }

  const percentage = ((currSum - prevSum) / prevSum) * 100;

  if (percentage > 100) return 100;
  if (percentage < -100) return -100;

  return Math.round(percentage);
}

function updatePercentageIndicator(percentage) {
  const percentEl = document.querySelector(".stat-percent-value");
  const iconContainer = document.querySelector(".stat-percent span");
  const svgEl = iconContainer.querySelector("svg");
  const pathEl = svgEl.querySelector("path");
  const labelEl = document.querySelector(".stat-perbandingan");

  percentEl.textContent = Math.abs(percentage) + "%";

  if (percentage > 0) {
    pathEl.setAttribute("d", "M4.5 10.5 L12 3 L19.5 10.5 M12 3v18");
    svgEl.setAttribute("stroke", "rgb(22,163,74)");
    iconContainer.classList.remove("bg-red-100", "bg-gray-200");
    iconContainer.classList.add("bg-green-100");
    percentEl.classList.remove("text-red-600", "text-gray-500");
    percentEl.classList.add("text-green-600");
    labelEl.classList.remove("text-red-600", "text-gray-500");
    labelEl.classList.add("text-green-600");
  } else if (percentage < 0) {
    pathEl.setAttribute("d", "M4.5 13.5 L12 21 L19.5 13.5 M12 21V3");
    svgEl.setAttribute("stroke", "rgb(220,38,38)");
    iconContainer.classList.remove("bg-green-100", "bg-gray-200");
    iconContainer.classList.add("bg-red-100");
    percentEl.classList.remove("text-green-600", "text-gray-500");
    percentEl.classList.add("text-red-600");
    labelEl.classList.remove("text-green-600", "text-gray-500");
    labelEl.classList.add("text-red-600");
  } else {
    pathEl.setAttribute("d", "M4.5 10.5 L12 3 L19.5 10.5 M12 3v18");
    svgEl.setAttribute("stroke", "rgb(107,114,128)");
    iconContainer.classList.remove("bg-green-100", "bg-red-100");
    iconContainer.classList.add("bg-gray-200");
    percentEl.classList.remove("text-green-600", "text-red-600");
    percentEl.classList.add("text-gray-500");
    labelEl.classList.remove("text-green-600", "text-red-600");
    labelEl.classList.add("text-gray-500");
  }
}

const chartArea = document.getElementById("chartArea");
const weekLabel = document.getElementById("weekLabel");
const tooltip = document.getElementById("chartTooltip");
const tooltipDate = document.getElementById("tooltipDate");
const tooltipTime = document.getElementById("tooltipTime");
let weekOffset = 0;

async function renderChart() {
  chartArea.innerHTML = "";
  const currentWeek = await generateStudyData(weekOffset);
  const previousWeek = await generateStudyData(weekOffset - 1);

  const week = getWeekPeriod(weekOffset);
  weekLabel.textContent = week.label;

  const maxValue = 24;
  // Gunakan waktu Jakarta untuk perbandingan
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));

  const percentage = calcPercentage(currentWeek, previousWeek);
  updatePercentageIndicator(percentage);
  
  // Log comparison data
  const currTotal = currentWeek.reduce((a, b) => a + b.hours, 0);
  const prevTotal = previousWeek.reduce((a, b) => a + b.hours, 0);
  console.log(`📊 BAR CHART DATA (REAL-TIME FROM DATABASE):`);
  console.log(`  ├─ Minggu Ini: ${currTotal.toFixed(2)} jam`);
  console.log(`  ├─ Minggu Lalu: ${prevTotal.toFixed(2)} jam`);
  console.log(`  └─ Perubahan: ${percentage > 0 ? '+' : ''}${percentage}%`);

  currentWeek.forEach((item) => {
    let hours = item.hours;
    if (item.date > today) hours = 0;

    const bar = document.createElement("div");
    bar.className = "flex-1 mx-[3px] rounded-t-lg cursor-pointer transition";
    
    // Calculate bar height with minimum visibility (2% if has data)
    let heightPercent = (hours / maxValue) * 100;
    if (hours > 0 && heightPercent < 2) heightPercent = 2; // Min 2% jika ada data
    
    bar.style.height = `${heightPercent}%`;
    bar.style.background =
      weekOffset === 0
        ? "linear-gradient(to bottom, rgb(51,65,85), rgb(30,41,59))"
        : "rgba(148,163,184,0.45)";
    
    console.log(`📊 Bar for ${item.date.toLocaleDateString('id-ID')}: ${hours.toFixed(4)} hours (${heightPercent.toFixed(2)}%)`);

    bar.addEventListener("mousemove", (e) => {
      tooltip.classList.remove("hidden");
      tooltip.style.left = `${
        e.clientX - chartArea.getBoundingClientRect().left
      }px`;
      tooltip.style.top = `${e.clientY - 60}px`;

      tooltipDate.textContent = item.date.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });

      const total = hours;
      const h = Math.floor(total);
      const m = Math.round((total - h) * 60);

      tooltipTime.textContent = `${String(h).padStart(2, "0")}Jam ${String(
        m
      ).padStart(2, "0")}Menit`;
    });

    bar.addEventListener("mouseleave", () => {
      tooltip.classList.add("hidden");
    });

    chartArea.appendChild(bar);
  });

  updateButtons();
}

const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");

prevBtn.addEventListener("click", () => {
  weekOffset -= 1;
  renderChart();
});

nextBtn.addEventListener("click", () => {
  if (weekOffset < 0) {
    weekOffset += 1;
    renderChart();
  }
});

function updateButtons() {
  nextBtn.disabled = weekOffset === 0;
  nextBtn.classList.toggle("opacity-40", weekOffset === 0);
  nextBtn.classList.toggle("cursor-not-allowed", weekOffset === 0);
}

renderChart();

// Auto refresh chart every 60 seconds
setInterval(() => {
  renderChart();
}, 60000);

//////STREAK SYSTEM
const ICON_DEFAULT = "../assets/api-abu.svg";    // Streak mati (tidak ada pembelajaran)
const ICON_TODAY = "../assets/api-today.svg";    // Indikator hari ini
const ICON_ACTIVE = "../assets/api-merah.svg";   // Streak nyala (ada pembelajaran)

const dayLabels = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

// Use Indonesia timezone (WIB = UTC+7) to determine today
const nowUTC = new Date();
const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
const todayRaw = new Date(indonesiaTime.getFullYear(), indonesiaTime.getMonth(), indonesiaTime.getDate());
const todayIndex = todayRaw.getDay(); // 0=Sun, 1=Mon, 2=Tue, ..., 6=Sat

// Initialize learnedDays with all false - will be updated from database
let learnedDays = [false, false, false, false, false, false, false];

// Sync streak from learning activity (course pages)
// Sync streak from learning activity (from database)
async function syncStreakFromLearning() {
  let learningData = {};
  let hasValidSchedule = false;

  // Try to get from API first
  try {
    if (window.getLearningActivity) {
      learningData = await window.getLearningActivity();
      console.log("Learning data from API:", learningData);
    }

    // Check if user has valid schedule
    if (window.getUserProgress) {
      const progress = await window.getUserProgress(false);
      const selectedDays = progress.selected_days;
      hasValidSchedule =
        selectedDays &&
        typeof selectedDays === "string" &&
        selectedDays !== "0" &&
        selectedDays.trim().length > 0 &&
        selectedDays.split(",").filter((d) => d && d !== "0").length > 0;
      console.log("Has valid schedule:", hasValidSchedule);
    }
  } catch (error) {
    console.error("Error fetching learning data:", error);
  }

  // If no valid schedule, reset all learned days to false
  if (!hasValidSchedule) {
    learnedDays = [false, false, false, false, false, false, false];
    console.log("⚠️ No valid schedule - reset all learned days to false");
    return;
  }

  // Load learnedDays from database only
  if (learningData.learnedDays && Array.isArray(learningData.learnedDays)) {
    learnedDays = [...learningData.learnedDays];
    console.log("✅ Loaded learnedDays from database:", learnedDays);
  } else {
    // No data in database - use default
    learnedDays = [false, false, false, false, false, false, false];
    console.log("ℹ️ No learnedDays in database - using default");
  }
}

// DISABLED - Sync streak from API (replaces localStorage sync)
// async function syncStreakFromAPI() {
//   disabled to prevent token errors
// }

// DISABLED - Sync localStorage check-in data to backend
// async function syncLocalStorageToBackend() {
//   disabled to prevent token errors
// }

// DISABLED - Calculate current streak from API
// async function fetchAndUpdateStreak() {
//   disabled to prevent token errors - using localStorage only
// }

// Calculate current streak from learning activity (from database)
async function calculateCurrentStreak() {
  let learningData = {};

  // Try to get from API first
  try {
    const progress = await window.getUserProgress(false); // false = skip cache
    learningData = progress.learning_data || {};

    // If user hasn't set schedule yet, streak should be 0
    // Check: selected_days must be a non-empty string with actual days (not "0" or empty)
    const selectedDays = progress.selected_days;
    const hasSchedule =
      selectedDays &&
      typeof selectedDays === "string" &&
      selectedDays !== "0" &&
      selectedDays.trim().length > 0 &&
      selectedDays.split(",").filter((d) => d && d !== "0").length > 0;

    if (!hasSchedule) {
      console.log("No valid schedule set yet - streak is 0");
      return 0;
    }
  } catch (error) {
    console.error("Error fetching learning data for streak:", error);
    learningData = {};
  }

  // Check if we have learnedDays array (new format)
  if (!learningData.learnedDays || !Array.isArray(learningData.learnedDays)) {
    console.log("No learning data available yet");
    return 0;
  }

  const learnedDays = learningData.learnedDays; // [Sun, Mon, Tue, Wed, Thu, Fri, Sat]

  // AMBIL streak dari database, bukan hitung ulang
  let currentStreak = learningData.streak || 0;
  
  console.log(
    "📊 Current Streak from database:",
    currentStreak,
    "| learnedDays:",
    learnedDays
  );
  
  return currentStreak;
}

// Update current streak and best record (separate columns)
// Current Streak: user_progress.streak (streak beruntun saat ini)
// Best Record: users.best_record (rekor terbaik sepanjang waktu)
async function updateStreakValues(calculatedStreak) {
  let currentStreak = calculatedStreak;
  let bestRecord = 0;

  try {
    // Save current streak to user_progress.streak
    await window.saveCurrentStreak(currentStreak);
    console.log("✅ Current streak saved:", currentStreak);

    // Get best record from users.best_record
    bestRecord = await window.getBestRecord();

    // Update best record if current streak exceeds it
    if (currentStreak > bestRecord) {
      await window.saveBestRecord(currentStreak);
      bestRecord = currentStreak;
      console.log("🏆 New best record saved:", bestRecord);
    }
  } catch (error) {
    console.error("Error updating streak values:", error);
  }

  return { currentStreak, bestRecord };
}

// Update streak display
async function updateStreakDisplay() {
  // Check if user has valid schedule first
  let hasValidSchedule = false;
  let progress = null;

  try {
    if (window.getUserProgress) {
      progress = await window.getUserProgress(false);
      const selectedDays = progress?.selected_days;
      hasValidSchedule =
        selectedDays &&
        typeof selectedDays === "string" &&
        selectedDays !== "0" &&
        selectedDays !== "null" &&
        selectedDays.trim().length > 0 &&
        selectedDays.split(",").filter((d) => d && d !== "0").length > 0;
    }
  } catch (error) {
    console.error("Error checking schedule:", error);
  }

  let displayStreak = 0;
  let bestRecord = 0;

  // Only calculate streak if user has valid schedule
  if (hasValidSchedule) {
    // Ambil streak langsung dari database (sudah dihitung di backend)
    displayStreak = progress?.streak || 0;
    bestRecord = progress?.best_record || 0;

    console.log(
      `📊 Streak dari database: current=${displayStreak}, best=${bestRecord}`
    );
  } else {
    console.log("⚠️ No valid schedule - streak set to 0");
    // Get best record from database even if no current schedule
    try {
      if (progress) {
        bestRecord = progress?.best_record || 0;
      }
    } catch (error) {
      console.error("Error getting best record:", error);
    }
  }

  const currentStreakEl = document.getElementById("currentStreakValue");
  const bestRecordEl = document.getElementById("bestRecordValue");

  console.log(
    "📊 Updating display - Total Streak:",
    displayStreak,
    "| Best Record:",
    bestRecord,
    "| Has Schedule:",
    hasValidSchedule
  );

  if (currentStreakEl) {
    currentStreakEl.textContent = displayStreak;
    console.log("✅ Current streak element updated");
  } else {
    console.error("❌ Current streak element not found!");
  }

  if (bestRecordEl) {
    bestRecordEl.textContent = bestRecord;
    console.log("✅ Best record element updated");
  } else {
    console.error("❌ Best record element not found!");
  }
}

async function renderStreak() {
  const container = document.getElementById("streakDashboard");
  if (!container) return;

  // Check if user has valid schedule - use same API as renderProgressDays
  let hasValidSchedule = false;
  try {
    const token = localStorage.getItem("token");
    if (token) {
      const response = await fetch("/api/user/schedule-status", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result = await response.json();
        hasValidSchedule =
          result.success && result.data && result.data.hasSchedule === true;
        console.log(
          "🔥 [renderStreak] hasSchedule from API:",
          hasValidSchedule
        );
      }
    }
  } catch (error) {
    console.error("Error checking schedule in renderStreak:", error);
  }

  console.log("🔥 renderStreak - hasValidSchedule:", hasValidSchedule);

  container.innerHTML = "";

  // Display order: Mon-Sun in UI
  // JS day: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  const displayOrder = [1, 2, 3, 4, 5, 6, 0]; // Mon=1, ..., Sun=0

  displayOrder.forEach((jsDayNum, displayIndex) => {
    const isToday = jsDayNum === todayIndex;

    // IMPORTANT: Only show icons if user has valid schedule
    let icon = ICON_DEFAULT;

    if (hasValidSchedule) {
      // Only check learned status if schedule exists
      const isLearned =
        Array.isArray(learnedDays) &&
        learnedDays.length === 7 &&
        learnedDays[jsDayNum] === true;

      if (isLearned) icon = ICON_ACTIVE;
      else if (isToday) icon = ICON_TODAY;
    }
    // If no schedule, all icons stay default (gray)

    const dayDiv = document.createElement("div");
    dayDiv.className = "flex flex-col items-center gap-1";
    dayDiv.innerHTML = `
      <img src="${icon}" class="w-8 h-8"/>
      <div class="text-xs font-medium text-slate-600">${dayLabels[displayIndex]}</div>
    `;
    container.appendChild(dayDiv);
  });

  // Debug log
  console.log(
    `🗓️ Today: ${
      ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][todayIndex]
    } (index: ${todayIndex}), hasSchedule: ${hasValidSchedule}, learnedDays:`,
    learnedDays
  );
}

async function renderProgressDays() {
  // Get selected days from schedule - use same endpoint as modal for consistency
  let scheduledDays = [];
  let selectedDaysCount = 0;

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.log("📊 [renderProgressDays] No token found");
      return;
    }

    // Use /api/user/schedule-status endpoint (same as modal)
    const response = await fetch("/api/user/schedule-status", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      console.error("📊 [renderProgressDays] API error:", response.status);
      return;
    }

    const result = await response.json();
    console.log("📊 [renderProgressDays] Raw API response:", result);

    if (result.success && result.data && result.data.selected_days) {
      const selectedDaysStr = result.data.selected_days;

      if (
        typeof selectedDaysStr === "string" &&
        selectedDaysStr !== "0" &&
        selectedDaysStr.trim().length > 0
      ) {
        // Parse day numbers (e.g., "1,2,3,4" -> [1,2,3,4])
        scheduledDays = selectedDaysStr
          .split(",")
          .map((d) => parseInt(d))
          .filter((d) => d > 0 && !isNaN(d));
        selectedDaysCount = scheduledDays.length;

        console.log("📊 [renderProgressDays] Parsed:", {
          selected_days_string: selectedDaysStr,
          scheduledDays,
          selectedDaysCount,
        });
      } else {
        console.log(
          "📊 [renderProgressDays] No valid schedule:",
          selectedDaysStr
        );
      }
    } else {
      console.log("📊 [renderProgressDays] No schedule in response:", result);
    }
  } catch (error) {
    console.error("Error getting selected days count:", error);
  }

  // Get learnedDays from database (learning_data.learnedDays)
  let learnedDaysFromDB = [false, false, false, false, false, false, false];
  try {
    if (window.getLearningActivity) {
      const learningData = await window.getLearningActivity();
      if (
        learningData &&
        learningData.learnedDays &&
        Array.isArray(learningData.learnedDays)
      ) {
        learnedDaysFromDB = [...learningData.learnedDays];
      }
    }
    console.log(
      "📊 [renderProgressDays] learnedDays from DB:",
      learnedDaysFromDB
    );
  } catch (error) {
    console.error("Error getting learnedDays from database:", error);
  }

  // Count all learned days in this week (from learnedDays array)
  // learnedDays array: [Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6]
  let learnedCount = learnedDaysFromDB.filter((day) => day === true).length;

  console.log(
    `📊 [renderProgressDays] Learned ${learnedCount} days this week from DB`
  );
  // If no schedule set, both counts should be 0

  const box = document.getElementById("progressDaysDashboard");
  if (box) {
    // Only show progress if user has set schedule
    if (selectedDaysCount > 0) {
      box.textContent = `${learnedCount} dari ${selectedDaysCount} hari`;
    } else {
      box.textContent = `0 dari 0 hari`;
    }
  }

  console.log(
    `📊 [renderProgressDays] FINAL: ${learnedCount} dari ${selectedDaysCount} hari (learnedDaysFromDB:`,
    learnedDaysFromDB,
    `)`
  );
}

window.addEventListener("DOMContentLoaded", async () => {
  console.log("🏠 Dashboard loaded - initializing...");

  // Load all data from database (no localStorage needed)
  await syncStreakFromLearning(); // Read from database
  await updateStreakDisplay(); // Calculate streak from database
  await renderStreak(); // Render with schedule check
  await renderProgressDays(); // Get progress from database

  console.log("✅ Dashboard initialization complete");
});

// Listen for visibility change to refresh data when user returns to dashboard
document.addEventListener("visibilitychange", async function () {
  if (document.visibilityState === "visible") {
    console.log("📍 Page visible - refreshing from database...");
    if (window.clearCache) window.clearCache();
    await syncStreakFromLearning();
    await updateStreakDisplay();
    renderStreak();
    await renderProgressDays();
  }
});

// Listen for page visibility change (when user returns to dashboard)
document.addEventListener("visibilitychange", async function () {
  if (!document.hidden) {
    // Page became visible - refresh data from database
    console.log("📍 Dashboard visible - refreshing from database...");
    await syncStreakFromLearning();
    await updateStreakDisplay();
    renderStreak();
    await renderProgressDays();
  }
});

//////SCHEDULE MODAL
const scheduleModal = document.getElementById("scheduleModal");

async function showScheduleModal() {
  scheduleModal.classList.remove("hidden");
  scheduleModal.classList.add("flex");
  document.body.style.overflow = "hidden";

  // Load existing schedule data
  await loadScheduleForEdit();

  // Update progress days display
  await renderProgressDays();
}

function closeScheduleModal() {
  scheduleModal.classList.add("hidden");
  scheduleModal.classList.remove("flex");
  document.body.style.overflow = "auto";
}

// Load schedule data when opening modal
async function loadScheduleForEdit() {
  let selectedDaysArray = [];
  let storedModule = null;
  let hasValidSchedule = false;

  try {
    const token = localStorage.getItem("token");
    if (token) {
      console.log("📝 [loadScheduleForEdit] Fetching schedule from API...");

      const response = await fetch("/api/user/schedule-status", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result = await response.json();
        console.log("📝 [loadScheduleForEdit] API Response:", result);

        if (result.success && result.data && result.data.selected_days) {
          const selectedDaysStr = result.data.selected_days;

          if (
            typeof selectedDaysStr === "string" &&
            selectedDaysStr !== "0" &&
            selectedDaysStr.trim().length > 0
          ) {
            hasValidSchedule = true;
            selectedDaysArray = selectedDaysStr
              .split(",")
              .map((d) => parseInt(d))
              .filter((d) => !isNaN(d) && d >= 0);
            storedModule = result.data.selected_module;

            console.log(
              `📝 [loadScheduleForEdit] Loaded: ${selectedDaysArray.length} days, Module ${storedModule}`
            );
          }
        }
      }
    }
  } catch (error) {
    console.error("Error loading schedule:", error);
  }

  // Set values first, then initialize event listeners
  setTimeout(() => {
    if (hasValidSchedule && selectedDaysArray.length > 0) {
      // Has schedule - load existing data

      // Update hidden checkboxes
      dayItems.forEach((item) => {
        const checkbox = item.querySelector("input");
        const dayNum = parseInt(item.getAttribute("data-day"));

        if (selectedDaysArray.includes(dayNum)) {
          checkbox.checked = true;
        } else {
          checkbox.checked = false;
        }
      });

      // Update days count slider
      const daysCountSlider = document.getElementById("daysCountSlider");
      const daysCountValue = document.getElementById("daysCountValue");
      if (daysCountSlider && daysCountValue) {
        daysCountSlider.value = selectedDaysArray.length;
        daysCountValue.textContent = selectedDaysArray.length;
      }

      // Update display avatars
      updateDisplayAvatars(selectedDaysArray.length);

      // Update module slider
      const moduleSlider = document.getElementById("moduleSlider");
      const moduleValue = document.getElementById("moduleValue");
      if (moduleSlider && moduleValue) {
        moduleSlider.value = storedModule || "0";
        moduleValue.textContent = storedModule || "0";
      }

      console.log(
        "✅ Loaded existing schedule:",
        selectedDaysArray.length,
        "days,",
        storedModule,
        "modules"
      );
    } else {
      // No schedule - reset to 0 BEFORE initializing
      const moduleSlider = document.getElementById("moduleSlider");
      const moduleValue = document.getElementById("moduleValue");
      const daysSlider = document.getElementById("daysCountSlider");
      const daysValue = document.getElementById("daysCountValue");

      if (moduleSlider && moduleValue) {
        moduleSlider.value = "0";
        moduleValue.textContent = "0";
      }

      if (daysSlider && daysValue) {
        daysSlider.value = "0";
        daysValue.textContent = "0";
      }

      // Reset checkboxes
      dayItems.forEach((item) => {
        const checkbox = item.querySelector("input");
        checkbox.checked = false;
      });

      // Reset display avatars
      updateDisplayAvatars(0);

      console.log("⚠️ No schedule - reset to 0");
    }

    // NOW initialize event listeners (after values are set)
    initDaysCountSlider();
    initModuleSlider();
  }, 100);
}

function closeScheduleModal() {
  scheduleModal.classList.add("hidden");
  scheduleModal.classList.remove("flex");
  document.body.style.overflow = "auto";
}

const confirmationModal = document.getElementById("confirmationModal");

function closeConfirmationModal() {
  confirmationModal.classList.add("hidden");
  confirmationModal.classList.remove("flex");
  document.body.style.overflow = "auto";
}

// Initialize module slider
function initModuleSlider() {
  const slider = document.getElementById("moduleSlider");
  const valueDisplay = document.getElementById("moduleValue");

  if (!slider || !valueDisplay) return;

  // DON'T load from storage - value is already set by loadScheduleForEdit()
  // Just use current slider value
  valueDisplay.textContent = slider.value;

  slider.addEventListener("input", (e) => {
    const value = e.target.value;
    valueDisplay.textContent = value;
  });
}

function initDaysCountSlider() {
  const slider = document.getElementById("daysCountSlider");
  const valueDisplay = document.getElementById("daysCountValue");

  if (!slider || !valueDisplay) return;

  slider.addEventListener("input", (e) => {
    const value = parseInt(e.target.value);
    valueDisplay.textContent = value;

    // Update display-only avatars and hidden checkboxes
    updateDisplayAvatars(value);
    updateCheckboxSelection(value);
  });
}

function updateDisplayAvatars(count) {
  // Update display-only avatars (visual feedback)
  const displayItems = document.querySelectorAll(".day-item-display");

  displayItems.forEach((item, index) => {
    const icon = item.querySelector(".day-icon");
    const img = item.querySelector(".day-icon-img");
    const label = item.querySelector("span");

    if (index < count) {
      icon.classList.remove("opacity-40");
      icon.classList.add("opacity-100", "shadow-md", "border-slate-300");
      icon.classList.remove("border-slate-200");
      img.src = emotSVGs[index];
      label.classList.remove("text-gray-400");
      label.classList.add("text-slate-700", "font-semibold");
    } else {
      icon.classList.add("opacity-40");
      icon.classList.remove("opacity-100", "shadow-md", "border-slate-300");
      icon.classList.add("border-slate-200");
      img.src = "../assets/emot-default.svg";
      label.classList.add("text-gray-400");
      label.classList.remove("text-slate-700", "font-semibold");
    }
  });
}

function updateCheckboxSelection(count) {
  // Update hidden checkboxes for data consistency
  dayItems.forEach((item, index) => {
    const checkbox = item.querySelector("input");

    if (index < count) {
      checkbox.checked = true;
    } else {
      checkbox.checked = false;
    }
  });
}

async function showScheduleModal() {
  // Check if this is an edit (user already has schedule)
  let isEditMode = false;
  let canEdit = false;
  let existingDaysCount = 0;
  let existingModule = "0";

  try {
    const token = localStorage.getItem("token");
    if (token) {
      const response = await fetch("/api/user/schedule-status", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result = await response.json();
        isEditMode = result.data.hasSchedule;
        canEdit = result.data.canEdit;

        // If user has schedule but cannot edit anymore
        if (isEditMode && !canEdit) {
          alert(
            "Anda sudah menggunakan kesempatan edit schedule. Schedule akan direset otomatis setiap minggu."
          );
          return;
        }

        // Load existing schedule data if in edit mode
        if (
          isEditMode &&
          result.data.selected_days &&
          result.data.selected_module
        ) {
          const daysArray = result.data.selected_days
            .split(",")
            .map((d) => parseInt(d))
            .filter((d) => d > 0);
          existingDaysCount = daysArray.length;
          existingModule = result.data.selected_module || "0";

          console.log("📅 Loading existing schedule:", {
            existingDaysCount,
            existingModule,
            daysArray,
          });

          // Update modal title for edit mode
          const modalTitle = document.querySelector("#scheduleModal h3");
          if (modalTitle) {
            modalTitle.textContent = "Edit Jadwal Belajar (Terakhir)";
          }
        }
      }
    }
  } catch (error) {
    console.error("Error checking schedule status:", error);
  }

  // Show modal first
  scheduleModal.classList.remove("hidden");
  scheduleModal.classList.add("flex");
  document.body.style.overflow = "hidden";

  // Initialize sliders and set values from database
  setTimeout(() => {
    // Days count slider
    const daysSlider = document.getElementById("daysCountSlider");
    const daysValue = document.getElementById("daysCountValue");

    if (daysSlider && daysValue) {
      // Set slider value from database
      daysSlider.value = existingDaysCount;
      daysValue.textContent = existingDaysCount;

      // Update visual display
      updateDisplayAvatars(existingDaysCount);
      updateCheckboxSelection(existingDaysCount);
    }

    // Module slider
    const moduleSlider = document.getElementById("moduleSlider");
    const moduleValue = document.getElementById("moduleValue");

    if (moduleSlider && moduleValue) {
      // Set slider value from database
      moduleSlider.value = existingModule;
      moduleValue.textContent = existingModule;
    }

    // Initialize event listeners (after setting values)
    initDaysCountSlider();
    initModuleSlider();

    console.log("📅 Modal initialized with:", {
      daysCount: existingDaysCount,
      module: existingModule,
    });
  }, 100);

  // Update progress days display
  await renderProgressDays();
}

function closeScheduleModal() {
  scheduleModal.classList.add("hidden");
  scheduleModal.classList.remove("flex");
  document.body.style.overflow = "auto";
}

function closeConfirmationModal() {
  confirmationModal.classList.add("hidden");
  confirmationModal.classList.remove("flex");
  document.body.style.overflow = "auto";
}

const dayItems = document.querySelectorAll(".day-item");
const emotSVGs = [
  "../assets/emot-first.svg",
  "../assets/emot-two.svg",
  "../assets/emot-three.svg",
  "../assets/emot-four.svg",
  "../assets/emot-first.svg",
  "../assets/emot-two.svg",
  "../assets/emot-three.svg",
];

// Remove click handlers - avatars are now display-only
// dayItems.forEach(...) - REMOVED - controlled by slider only

function saveSchedule() {
  // Get selected days as array of day numbers (0=Sunday, 1=Monday, etc.)
  const selectedDaysArray = Array.from(dayItems)
    .filter((item) => item.querySelector("input").checked)
    .map((item) => parseInt(item.getAttribute("data-day")));

  const moduleSlider = document.getElementById("moduleSlider");
  const selectedModule = moduleSlider ? moduleSlider.value : null;

  if (selectedDaysArray.length === 0 || !selectedModule) {
    alert("Silakan pilih minimal 1 hari dan target modul!");
    return;
  }

  // Save to database via API
  const daysString = selectedDaysArray.join(","); // e.g., "1,3,5" for Mon,Wed,Fri

  console.log("💾 Saving schedule:", {
    days: daysString,
    module: selectedModule,
  });

  if (window.saveScheduleSettings) {
    window
      .saveScheduleSettings(daysString, selectedModule)
      .then(async (result) => {
        console.log("✅ Schedule saved successfully:", result);

        // Clear cache and refresh from database
        if (window.clearCache) {
          window.clearCache();
        }

        // Refresh cache with latest data from database
        if (window.refreshCache) {
          await window.refreshCache();
          console.log("🔄 Cache refreshed with new schedule data");
        }

        closeScheduleModal();

        // Reset modal title for next time
        const modalTitle = document.querySelector("#scheduleModal h3");
        if (modalTitle) {
          modalTitle.textContent = "Atur Jadwal Belajar";
        }

        showConfirmationModal(selectedDaysArray.length, selectedModule);

        // Re-render all UI components with new schedule
        setTimeout(async () => {
          console.log("🔄 Updating all UI components after schedule save...");

          // Update progress days counter
          await renderProgressDays();

          // Update check-in cards
          if (window.renderWeeklyCheckin) {
            await window.renderWeeklyCheckin();
          }

          // Refresh schedule UI to show view mode
          await checkScheduleStatus();

          console.log("✅ All UI components updated with new schedule");
        }, 500);
      })
      .catch((error) => {
        console.error("❌ Error saving schedule:", error);

        // Check if error is due to expired token
        if (error.message && error.message.includes("Forbidden")) {
          alert("Sesi Anda telah berakhir. Silakan login kembali!");
          setTimeout(() => {
            localStorage.clear();
            window.location.href = "../login.html";
          }, 1500);
        } else {
          alert(
            "Gagal menyimpan jadwal: " + (error.message || "Unknown error")
          );
        }
      });
  } else {
    console.error(
      "❌ saveScheduleSettings not available - cannot save schedule"
    );
    alert("Gagal menyimpan jadwal. Silakan refresh halaman dan coba lagi.");
  }
}

function showConfirmationModal(days, module) {
  document.getElementById("confDays").textContent =
    days + " hari belajar per minggu";
  document.getElementById("confModules").textContent =
    "Target: " + module + " modul";
  confirmationModal.classList.remove("hidden");
  confirmationModal.classList.add("flex");
  document.body.style.overflow = "hidden";
}

window.addEventListener("DOMContentLoaded", () => {
  // Note: Schedule loading is now handled in showEditScheduleModal()
  // This avoids conflicts between page load and modal open

  console.log("📋 Schedule modal handlers initialized");
});

window.addEventListener("storage", function (e) {
  if (e.key === "selectedDays" || e.key === "selectedModule") {
    if (typeof renderProgressDays === "function") renderProgressDays();
    if (typeof renderStreak === "function") renderStreak();
  }
});

//////LEADERBOARD
async function viewLeaderboard() {
  const m = document.getElementById("leaderboardModal");
  if (!m) return;

  m.classList.remove("hidden");
  m.classList.add("flex");
  document.body.style.overflow = "hidden";

  // Load leaderboard data from API
  await loadLeaderboardData();
}

async function loadLeaderboardData() {
  const container = document.getElementById("leaderboardContent");
  if (!container) return;

  // Show loading
  container.innerHTML =
    '<div class="text-center py-8 text-gray-500">Loading...</div>';

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      container.innerHTML =
        '<div class="text-center py-8 text-red-500">Please login to view leaderboard</div>';
      return;
    }

    const response = await fetch("/api/user/leaderboard", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        container.innerHTML =
          '<div class="text-center py-8"><p class="text-red-500 mb-4">Sesi Anda telah berakhir</p><p class="text-gray-600 text-sm">Silakan logout dan login kembali untuk melihat leaderboard</p></div>';
        return;
      }
      throw new Error("Failed to fetch leaderboard");
    }

    const result = await response.json();
    const leaderboard = result.data || [];

    if (leaderboard.length === 0) {
      container.innerHTML =
        '<div class="text-center py-8 text-gray-500">No data available yet</div>';
      return;
    }

    // Render leaderboard
    renderLeaderboard(leaderboard, container);
  } catch (error) {
    console.error("Error loading leaderboard:", error);
    container.innerHTML =
      '<div class="text-center py-8 text-red-500">Failed to load leaderboard</div>';
  }
}

function renderLeaderboard(data, container) {
  const colors = [
    "bg-gradient-to-br from-pink-400 to-pink-600",
    "bg-gradient-to-br from-teal-400 to-teal-600",
    "bg-gradient-to-br from-purple-400 to-purple-600",
    "bg-gradient-to-br from-orange-400 to-orange-600",
    "bg-gradient-to-br from-cyan-400 to-cyan-600",
    "bg-gradient-to-br from-yellow-400 to-yellow-600",
  ];

  // Top 3
  let top3HTML = "";
  const top3Data = data.slice(0, 3);

  // Reorder: 2nd, 1st, 3rd for display
  const displayOrder =
    top3Data.length >= 2
      ? [top3Data[1], top3Data[0], top3Data[2]].filter(Boolean)
      : top3Data;

  const podiumConfigs = [
    {
      // Gold - Rank 1
      bgGradient: "from-amber-100 via-yellow-200 to-amber-100",
      badgeBg: "bg-gradient-to-br from-yellow-400 to-amber-500",
      avatarSize: "w-18 h-18",
      textSize: "text-2xl",
      scale: "scale-105",
      height: "h-36",
      borderColor: "border-yellow-400",
      shadow: "shadow-lg shadow-yellow-200",
      medal: "../assets/Gold Medal.svg",
      crownIcon: "👑",
    },
    {
      // Silver - Rank 2
      bgGradient: "from-slate-100 via-gray-200 to-slate-100",
      badgeBg: "bg-gradient-to-br from-slate-400 to-slate-600",
      avatarSize: "w-16 h-16",
      textSize: "text-xl",
      scale: "",
      height: "h-30",
      borderColor: "border-slate-400",
      shadow: "shadow-md shadow-slate-200",
      medal: "../assets/Silver Medal.svg",
      crownIcon: "🥈",
    },
    {
      // Bronze - Rank 3
      bgGradient: "from-orange-100 via-amber-200 to-orange-100",
      badgeBg: "bg-gradient-to-br from-orange-600 to-amber-700",
      avatarSize: "w-16 h-16",
      textSize: "text-xl",
      scale: "",
      height: "h-28",
      borderColor: "border-orange-500",
      shadow: "shadow-md shadow-orange-200",
      medal: "../assets/Bronze Medal.svg",
      crownIcon: "🥉",
    },
  ];

  top3HTML = displayOrder
    .map((user) => {
      const actualRank = user.rank - 1;
      const config = podiumConfigs[actualRank];
      const colorIndex = actualRank % colors.length;

      return `
      <div class="podium-item flex flex-col items-center w-32 ${config.scale}">
        <!-- Crown for rank 1 -->
        ${
          user.rank === 1
            ? `<div class="text-3xl mb-1 animate-bounce">${config.crownIcon}</div>`
            : ""
        }
        
        <!-- Podium Card -->
        <div class="relative w-full">
          <!-- Rank Badge -->
          <div class="absolute -top-3 left-1/2 -translate-x-1/2 w-8 h-8 ${
            config.badgeBg
          } rounded-full flex items-center justify-center text-white font-bold text-sm z-10 shadow-md">
            ${user.rank}
          </div>
          
          <!-- Card Container -->
          <div class="bg-gradient-to-br ${config.bgGradient} border-2 ${
        config.borderColor
      } rounded-2xl ${config.shadow} ${
        config.height
      } flex flex-col items-center justify-center pt-4 pb-3 px-2 relative overflow-hidden">
            <!-- Decorative Elements -->
            <div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${
              config.badgeBg
            } opacity-50"></div>
            
            <!-- Avatar -->
            <div class="${config.avatarSize} rounded-full ${
        colors[colorIndex]
      } shadow-lg flex items-center justify-center text-white font-bold ${
        config.textSize
      } mb-2 overflow-hidden">
              ${
                user.profile_picture
                  ? `<img src="${user.profile_picture}" alt="${user.name}" class="w-full h-full object-cover" />`
                  : user.initial
              }
            </div>
            
            <!-- Medal -->
            <div class="absolute -bottom-2 left-1/2 -translate-x-1/2 w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-md">
              <img src="${config.medal}" alt="medal" class="w-6 h-6" />
            </div>
          </div>
        </div>
        
        <!-- User Info -->
        <div class="text-center mt-3 w-full">
          <div class="text-sm font-bold text-slate-800 truncate px-1">${
            user.name
          }</div>
          <div class="text-xs font-semibold mt-1 px-2 py-1 rounded-full ${
            config.badgeBg
          } text-white inline-flex items-center gap-1">
            <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
            </svg>
            ${user.streak}
          </div>
        </div>
      </div>
    `;
    })
    .join("");

  // Rest of users (4-10)
  const restHTML = data
    .slice(3)
    .map((user, index) => {
      const colorIndex = (index + 3) % colors.length;
      return `
      <div class="flex items-center gap-3 p-3 rounded-lg ${
        index % 2 === 0 ? "bg-slate-50" : "bg-white"
      } border border-slate-200">
        <!-- Rank -->
        <div class="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm">
          ${user.rank}
        </div>
        
        <!-- Avatar -->
        <div class="w-10 h-10 rounded-full ${
          colors[colorIndex]
        } shadow-md flex items-center justify-center text-white font-bold overflow-hidden">
          ${
            user.profile_picture
              ? `<img src="${user.profile_picture}" alt="${user.name}" class="w-full h-full object-cover" />`
              : user.initial
          }
        </div>
        
        <!-- User Info -->
        <div class="flex-1">
          <div class="font-semibold text-slate-800 text-sm">${user.name}</div>
          <div class="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
            <svg class="w-3 h-3 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
            </svg>
            <span class="font-medium">${user.streak} Streak</span>
          </div>
        </div>
      </div>
    `;
    })
    .join("");

  container.innerHTML = `
    <!-- Top 3 Podium -->
    <div class="mb-5 bg-gradient-to-b from-slate-50 to-white rounded-xl p-5 border border-slate-200">
      <div class="flex justify-center items-end gap-4 px-2">
        ${top3HTML}
      </div>
    </div>
    
    <!-- Rest of List -->
    ${
      restHTML
        ? `
      <div class="space-y-2">
        <div class="text-xs font-semibold text-slate-500 uppercase tracking-wide px-2 mb-2">Peringkat Lainnya</div>
        ${restHTML}
      </div>
    `
        : ""
    }
  `;
}

function closeLeaderboardModal() {
  const m = document.getElementById("leaderboardModal");
  if (!m) return;
  m.classList.add("hidden");
  m.classList.remove("flex");
  document.body.style.overflow = "auto";
}

//////DAILY CHECK-IN SYSTEM
document.addEventListener("DOMContentLoaded", () => {
  const weeklyContainer = document.getElementById("weeklyCheckin");
  const DAILY_CHECKIN_KEY = "dailyCheckInData";

  const DailyCheckInStorage = {
    getAll() {
      return window.getUserItem
        ? window.getUserItem(DAILY_CHECKIN_KEY, {})
        : JSON.parse(localStorage.getItem(DAILY_CHECKIN_KEY) || "{}");
    },
    get(date) {
      return this.getAll()[date] || null;
    },
    save(date, data) {
      const all = this.getAll();
      all[date] = data;
      if (window.setUserItem) {
        window.setUserItem(DAILY_CHECKIN_KEY, all);
      } else {
        localStorage.setItem(DAILY_CHECKIN_KEY, JSON.stringify(all));
      }
    },
  };

  function formatDate(date) {
    // Format date in local timezone to avoid UTC conversion issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const dayNames = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];

  function getIndonesianMonthName(index) {
    return [
      "Januari",
      "Februari",
      "Maret",
      "April",
      "Mei",
      "Juni",
      "Juli",
      "Agustus",
      "September",
      "Oktober",
      "November",
      "Desember",
    ][index];
  }

  function getCurrentWeekDays() {
    // Use Indonesia timezone (WIB = UTC+7)
    const nowUTC = new Date();
    const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const today = new Date(indonesiaTime.getFullYear(), indonesiaTime.getMonth(), indonesiaTime.getDate());
    const day = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((day + 6) % 7));

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(d);
    }
    return days;
  }

  async function renderWeeklyCheckin() {
    // Force clear container
    weeklyContainer.innerHTML =
      "<div style='padding:20px;text-align:center;'>Loading...</div>";

    // Fetch check-in data directly from API (no localStorage cache)
    const checkInData = {};
    let userRegistrationDate = null;
    const token = localStorage.getItem("token");

    if (token) {
      try {
        // Fetch user profile to get registration date
        const profileResponse = await fetch(
          "/api/profile",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          if (profileData.user && profileData.user.created_at) {
            userRegistrationDate = new Date(profileData.user.created_at);
            userRegistrationDate.setHours(0,  0, 0, 0);
            console.log("👤 User registration date:", userRegistrationDate);
          }
        }

        // Fetch attendance for current month and previous month to cover week boundaries
        // Use Indonesia timezone (WIB = UTC+7)
        const nowUTC = new Date();
        const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
        const today = new Date(indonesiaTime.getFullYear(), indonesiaTime.getMonth(), indonesiaTime.getDate());
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();

        // Calculate previous month
        const prevDate = new Date(today);
        prevDate.setMonth(today.getMonth() - 1);
        const prevMonth = prevDate.getMonth() + 1;
        const prevYear = prevDate.getFullYear();

        console.log(
          `📅 Fetching attendance: ${prevMonth}/${prevYear} and ${currentMonth}/${currentYear}`
        );

        // Fetch both months
        const [currentResponse, prevResponse] = await Promise.all([
          fetch(
            `/api/attendance/history?month=${currentMonth}&year=${currentYear}&t=${Date.now()}`,
            {
              method: "GET",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                "Cache-Control": "no-cache, no-store, must-revalidate",
                Pragma: "no-cache",
              },
            }
          ),
          fetch(
            `/api/attendance/history?month=${prevMonth}&year=${prevYear}&t=${Date.now()}`,
            {
              method: "GET",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                "Cache-Control": "no-cache, no-store, must-revalidate",
                Pragma: "no-cache",
              },
            }
          ),
        ]);

        console.log(
          `✅ API Response - Current: ${currentResponse.ok}, Previous: ${prevResponse.ok}`
        );

        if (currentResponse.ok || prevResponse.ok) {
          const currentData = currentResponse.ok
            ? await currentResponse.json()
            : { data: [] };
          const prevData = prevResponse.ok
            ? await prevResponse.json()
            : { data: [] };

          // Combine both months
          const allData = [
            ...(currentData.data || []),
            ...(prevData.data || []),
          ];

          console.log("📊 Combined attendance data:", allData);

          // Convert API data to checkInData format
          allData.forEach((record) => {
            // Ensure we're using the date string consistently
            let dateStr = record.date;

            // If date is an object, convert to YYYY-MM-DD
            if (typeof dateStr !== "string") {
              const d = new Date(dateStr);
              dateStr = formatDate(d);
            }

            console.log(`  ✓ Processing: ${dateStr} = ${record.status}`);

            checkInData[dateStr] = {
              status: true,
              timestamp: record.check_in_time,
            };
          });

          console.log("✅ CheckInData ready:", Object.keys(checkInData).sort());
        }
      } catch (error) {
        console.error("❌ Error fetching attendance:", error);
      }
    }

    // Clear container before rendering
    weeklyContainer.innerHTML = "";

    const weekDays = getCurrentWeekDays();
    // Use Indonesia timezone (WIB = UTC+7)
    const nowUTC = new Date();
    const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const today = new Date(indonesiaTime.getFullYear(), indonesiaTime.getMonth(), indonesiaTime.getDate());
    const todayStr = formatDate(today);

    console.log("🎨 Rendering check-in cards for today:", todayStr);

    weekDays.forEach((dateObj) => {
      const dateStr = formatDate(dateObj);
      const monthName = getIndonesianMonthName(dateObj.getMonth());
      const d = dateObj.getDate();
      const year = dateObj.getFullYear();

      const dayName = dayNames[dateObj.getDay()];
      const checkData = checkInData[dateStr];
      const checkedIn = checkData && checkData.status === true;

      // Check if date is before user registration
      const dateObjNormalized = new Date(dateObj);
      dateObjNormalized.setHours(0, 0, 0, 0);
      const isBeforeRegistration =
        userRegistrationDate && dateObjNormalized < userRegistrationDate;

      let icon = "";
      let bg = "";
      let buttonText = "";
      let disabled = false;

      if (isBeforeRegistration) {
        // Date before user registration - Belum Aktif (user belum terdaftar saat hari ini)
        icon = `
          <svg xmlns="http://www.w3.org/2000/svg" fill="none"
            viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"
            class="w-5 h-5">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>`;
        bg = "bg-gray-400 text-white";
        buttonText = "Belum Aktif";
        disabled = true;
      } else if (checkedIn) {
        icon = `
          <svg xmlns="http://www.w3.org/2000/svg" fill="none"
            viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"
            class="w-7 h-7">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="m4.5 12.75 6 6 9-13.5" />
          </svg>`;
        bg = "bg-green-600 text-white";
        buttonText = "Submitted";
        disabled = true;
      } else if (dateStr < todayStr) {
        // Past days (after registration but not checked in) - Not Submitted
        icon = `
          <svg xmlns="http://www.w3.org/2000/svg" fill="none"
            viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"
            class="w-5 h-5">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M6 18L18 6M6 6l12 12" />
          </svg>`;
        bg = "bg-red-500 text-white";
        buttonText = "Not Submitted";
        disabled = true;
      } else if (dateStr === todayStr) {
        icon = `
          <svg xmlns="http://www.w3.org/2000/svg" fill="none"
            viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"
            class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M5 12h14" />
          </svg>`;
        bg = "border border-2 text-gray-600";
        buttonText = "Check-in Sekarang";
      } else {
        icon = `
          <svg xmlns="http://www.w3.org/2000/svg" fill="none"
            viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"
            class="w-5 h-5">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M5 12h14" />
          </svg>`;
        bg = "border border-2 text-gray-600";
        buttonText = "Belum Tersedia";
        disabled = true;
      }

      let buttonBg = "bg-slate-800 hover:bg-slate-900";
      if (disabled) {
        if (checkedIn) {
          buttonBg = "bg-green-500 cursor-not-allowed";
        } else if (buttonText === "Not Submitted") {
          buttonBg = "bg-red-400 cursor-not-allowed";
        } else {
          buttonBg = "bg-gray-400 cursor-not-allowed";
        }
      }

      const card = document.createElement("div");
      card.className =
        "flex flex-col items-center justify-between border rounded-md p-4 bg-white shadow-sm min-h-[180px]";

      card.innerHTML = `
        <div class="w-8 h-8 rounded-md flex items-center justify-center ${bg}">
          ${icon}
        </div>

        <h3 class="text-base font-semibold mt-2 text-slate-900">${dayName}</h3>
        <p class="text-xs text-slate-600 text-center">${d} ${monthName} ${year}</p>

        <button
          class="daily-btn mt-3 px-3 py-1.5 border rounded-md text-white font-medium text-xs transition ${buttonBg}"
          data-date="${dateStr}"
          ${disabled ? "disabled" : ""}>
          ${buttonText}
        </button>
      `;

      weeklyContainer.appendChild(card);
    });

    document.querySelectorAll(".daily-btn:not([disabled])").forEach((btn) => {
      btn.addEventListener("click", () => {
        const date = btn.dataset.date;
        handleQuickCheckIn(date);
      });
    });
  }

  async function handleQuickCheckIn(date) {
    console.log("🎯 handleQuickCheckIn called with date:", date);

    showCustomConfirm(
      "Check-in Harian",
      "Apakah kamu sudah belajar hari ini?",
      async () => {
        try {
          const token = localStorage.getItem("token");
          if (!token) {
            showSuccessNotification("Silakan login terlebih dahulu!");
            setTimeout(() => {
              window.location.href = "../login.html";
            }, 1500);
            return;
          }

          // Save directly to backend API (for History Daily)
          console.log("🔄 Sending check-in for date:", date);

          const response = await fetch(
            "/api/attendance/check-in",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                date: date,
                status: "present",
              }),
            }
          );

          console.log("📡 Check-in response status:", response.status);

          if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
              showSuccessNotification(
                "Token tidak valid. Silakan login kembali!"
              );
              setTimeout(() => {
                localStorage.clear();
                window.location.href = "../login.html";
              }, 1500);
              return;
            }
            const errorData = await response.json();
            throw new Error(errorData.message || "Check-in failed");
          }

          const responseData = await response.json();
          console.log("✅ Check-in saved to backend:", responseData);

          showSuccessNotification(
            "Check-in Berhasil!",
            "Tetap semangat belajar dan jaga konsistensi!"
          );

          // Reload halaman TANPA update streak (streak hanya update saat buka course_detail)
          console.log("🔄 Reloading check-in cards only...");
          setTimeout(() => {
            // Refresh hanya check-in cards, jangan update streak
            renderWeeklyCheckin();
          }, 1000);
        } catch (error) {
          console.error("Error during check-in:", error);
          showSuccessNotification("Error: " + error.message);
        }
      }
    );
  }

  // Export renderWeeklyCheckin to global scope
  window.renderWeeklyCheckin = renderWeeklyCheckin;

  renderWeeklyCheckin();
});

//////CUSTOM NOTIFICATION SYSTEM
function showCustomConfirm(title, message, onConfirm) {
  const modal = document.createElement("div");
  modal.className =
    "fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4";
  modal.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform animate-scale-in">
      <div class="flex items-center gap-3 mb-4">
        <div class="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
          <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2h4a3 3 0 013 3v1"/>
          </svg>
        </div>
        <h3 class="text-xl font-bold text-slate-900">${title}</h3>
      </div>
      <p class="text-slate-600 mb-6">${message}</p>
      <div class="flex gap-3">
        <button id="cancelBtn" class="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition">
          Batal
        </button>
        <button id="confirmBtn" class="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-blue-800 transition shadow-lg">
          Ya, Check-in
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const cancelBtn = modal.querySelector("#cancelBtn");
  const confirmBtn = modal.querySelector("#confirmBtn");

  cancelBtn.onclick = () => {
    modal.remove();
  };

  confirmBtn.onclick = () => {
    modal.remove();
    if (onConfirm) onConfirm();
  };
}

function showSuccessNotification(title, description) {
  const notification = document.createElement("div");
  notification.className = "fixed top-4 right-4 z-50 animate-slide-in";
  notification.innerHTML = `
    <div class="bg-gradient-to-r from-slate-800 to-slate-900 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 min-w-[340px] max-w-md border border-slate-700">
      <div class="flex-shrink-0 w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
        <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
        </svg>
      </div>
      <div class="flex-1">
        <p class="font-semibold text-base mb-0.5">${title}</p>
        <p class="text-sm text-slate-300">${description}</p>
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
    notification.classList.add("animate-slide-out");
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}



// Add CSS animations
const style = document.createElement("style");
style.textContent = `
  @keyframes scale-in {
    from {
      transform: scale(0.9);
      opacity: 0;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }
  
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
  
  @keyframes slide-out {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
  
  .animate-scale-in {
    animato
n
: scale-in 0.3s ease-out;
  }
  
  .animate-slide-in {
    animation: slide-in 0.3s ease-out;
  }
  
  .animate-slide-out {
    animation: slide-out 0.3s ease-in;
  }
`;
document.head.appendChild(style);

// ======================
// SCHEDULE VIEW/EDIT MODE
// ======================

// Check schedule status and show appropriate UI
async function checkScheduleStatus() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return;

    console.log("🔍 [checkScheduleStatus] Checking schedule status...");

    const response = await fetch("/api/user/schedule-status", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) throw new Error("Failed to fetch schedule status");

    const result = await response.json();
    const { hasSchedule, canEdit, selected_days, selected_module } =
      result.data;

    console.log(
      `✅ [checkScheduleStatus] Result: hasSchedule=${hasSchedule}, canEdit=${canEdit}, days=${selected_days}, module=${selected_module}`
    );

    const setScheduleBtn = document.getElementById("setScheduleBtn");
    const viewScheduleBtn = document.getElementById("viewScheduleBtn");

    if (hasSchedule) {
      // Show view schedule button
      console.log("📅 [checkScheduleStatus] Showing 'Lihat Jadwal' button");
      setScheduleBtn.style.display = "none";
      viewScheduleBtn.style.display = "flex";
    } else {
      // Show set schedule button
      console.log("➕ [checkScheduleStatus] Showing 'Atur Jadwal' button");
      setScheduleBtn.style.display = "flex";
      viewScheduleBtn.style.display = "none";
    }
  } catch (error) {
    console.error("Error checking schedule status:", error);
    // Default to showing set schedule button
    document.getElementById("setScheduleBtn").style.display = "flex";
    const viewBtn = document.getElementById("viewScheduleBtn");
    if (viewBtn) viewBtn.style.display = "none";
  }
}

// Show view schedule modal
async function showViewScheduleModal() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.error("❌ [showViewScheduleModal] No token found!");
      return;
    }

    console.log("📋 [showViewScheduleModal] Fetching schedule with token...");

    const response = await fetch("/api/user/schedule-status", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      console.error("❌ [showViewScheduleModal] API error:", response.status);
      throw new Error("Failed to fetch schedule");
    }

    const result = await response.json();
    console.log("📋 [showViewScheduleModal] API Response:", result);

    const { selected_days, selected_module, canEdit } = result.data;

    if (selected_days && selected_module) {
      console.log(
        `📋 [showViewScheduleModal] Displaying: ${selected_days} days, Module ${selected_module}, canEdit: ${canEdit}`
      );

      // Display in modal
      displayScheduleInModal(selected_days, selected_module, canEdit);

      // Show modal
      const modal = document.getElementById("viewScheduleModal");
      if (modal) {
        modal.classList.remove("hidden");
        modal.classList.add("flex");
        document.body.style.overflow = "hidden";
      }
    } else {
      console.error(
        "❌ [showViewScheduleModal] No schedule data:",
        result.data
      );
    }
  } catch (error) {
    console.error("Error showing view schedule modal:", error);
  }
}

// Close view schedule modal
function closeViewScheduleModal() {
  const modal = document.getElementById("viewScheduleModal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "auto";
  }
}

// Display schedule in modal
function displayScheduleInModal(selectedDaysStr, selectedModule, canEdit) {
  console.log(
    `📋 [displayScheduleInModal] Called with: days="${selectedDaysStr}", module="${selectedModule}", canEdit=${canEdit}`
  );

  const daysCountSpan = document.getElementById("viewScheduleDaysCount");
  const moduleNameSpan = document.getElementById("viewScheduleModuleName");
  const editBadge = document.getElementById("viewEditInfoBadge");
  const editBtn = document.getElementById("viewModalEditBtn");

  if (!selectedDaysStr) {
    console.error("❌ [displayScheduleInModal] No selectedDaysStr provided!");
    return;
  }

  const daysArray = selectedDaysStr
    .split(",")
    .map((d) => parseInt(d))
    .filter((d) => !isNaN(d));

  console.log(`📋 [displayScheduleInModal] Parsed days array:`, daysArray);

  // Update days count - FORCE UPDATE
  if (daysCountSpan) {
    const newDaysText = `${daysArray.length} hari/minggu`;
    daysCountSpan.innerHTML = newDaysText;
    daysCountSpan.textContent = newDaysText;
    console.log(
      `✅ [displayScheduleInModal] Set days count: ${newDaysText} (current value: "${daysCountSpan.textContent}")`
    );
  } else {
    console.error(
      "❌ [displayScheduleInModal] daysCountSpan element not found!"
    );
  }

  // Update module name - FORCE UPDATE
  if (moduleNameSpan) {
    const newModuleText = `Modul ${selectedModule}`;
    moduleNameSpan.innerHTML = newModuleText;
    moduleNameSpan.textContent = newModuleText;
    console.log(
      `✅ [displayScheduleInModal] Set module: ${newModuleText} (current value: "${moduleNameSpan.textContent}")`
    );
  } else {
    console.error(
      "❌ [displayScheduleInModal] moduleNameSpan element not found!"
    );
  }

  // Update edit badge and button
  if (editBadge && editBtn) {
    if (canEdit) {
      editBadge.textContent = "1x edit tersedia";
      editBadge.className =
        "text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded font-semibold";
      editBtn.style.display = "block";
      console.log(
        `✅ [displayScheduleInModal] Edit available - showing edit button`
      );
    } else {
      editBadge.textContent = "Edit sudah digunakan";
      editBadge.className =
        "text-xs bg-gray-100 text-gray-500 px-3 py-1 rounded font-semibold";
      editBtn.style.display = "none";
      console.log(`✅ [displayScheduleInModal] Edit used - hiding edit button`);
    }
  } else {
    console.error(
      "❌ [displayScheduleInModal] editBadge or editBtn element not found!"
    );
  }
}

// Old function kept for compatibility
function displayScheduleView(selectedDaysStr, selectedModule, canEdit = true) {
  // Deprecated - now using modal instead
  console.log("displayScheduleView called (deprecated)");

  if (!selectedDaysStr) return;

  const daysArray = selectedDaysStr
    .split(",")
    .map((d) => parseInt(d))
    .filter((d) => !isNaN(d));
  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  // Update count
  daysCountSpan.textContent = `${daysArray.length} hari/minggu`;

  // Update edit info badge
  if (editInfoBadge) {
    if (canEdit) {
      editInfoBadge.textContent = "1x edit tersedia";
      editInfoBadge.className =
        "text-xs bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full font-semibold";
    } else {
      editInfoBadge.textContent = "Edit sudah digunakan";
      editInfoBadge.className =
        "text-xs bg-gray-100 text-gray-500 px-3 py-1.5 rounded-full font-semibold";
    }
  }

  // Clear grid
  gridContainer.innerHTML = "";

  // Create day icons (1-7, matching the display order)
  for (let i = 1; i <= 7; i++) {
    const isActive = daysArray.includes(i);
    const dayDiv = document.createElement("div");
    dayDiv.className = "flex flex-col items-center gap-2";

    if (isActive) {
      // Active day - gradient background with glow effect
      dayDiv.innerHTML = `
        <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 border-2 border-slate-600">
          <img 
            src="../assets/emot-active.svg" 
            alt="day-${i}" 
            class="w-10 h-10 drop-shadow-lg"
          />
        </div>
        <div class="text-center">
          <span class="text-[10px] text-slate-500 font-medium block">${
            dayNames[i - 1]
          }</span>
          <span class="text-xs text-slate-800 font-bold block mt-0.5">Hari ${i}</span>
        </div>
      `;
    } else {
      // Inactive day - subtle styling
      dayDiv.innerHTML = `
        <div class="w-16 h-16 rounded-2xl bg-slate-100 border-2 border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-all duration-200">
          <img 
            src="../assets/emot-default.svg" 
            alt="day-${i}" 
            class="w-9 h-9 opacity-25"
          />
        </div>
        <div class="text-center">
          <span class="text-[10px] text-slate-400 font-medium block">${
            dayNames[i - 1]
          }</span>
          <span class="text-xs text-slate-400 font-medium block mt-0.5">Hari ${i}</span>
        </div>
      `;
    }

    gridContainer.appendChild(dayDiv);
  }

  // Update module name
  moduleNameSpan.textContent = `Modul ${selectedModule}`;
}

// Show edit schedule modal
function showEditScheduleModal() {
  // Reuse the same modal but indicate it's edit mode
  showScheduleModal();
}

// Load courses for dashboard
async function loadDashboardCourses() {
  const courseList = document.getElementById("dashboardCourseList");
  const token = localStorage.getItem("token");

  if (!courseList) {
    console.error("❌ Element dashboardCourseList not found!");
    return;
  }

  // Loading State
  const loadingHTML = `
    <div class="text-center py-12">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-slate-800 mb-2"></div>
        <p class="text-gray-500 font-medium">Sedang memuat...</p>
    </div>
  `;
  courseList.innerHTML = loadingHTML;

  if (!token) {
    const errorHTML = `
        <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative text-center">
            <strong class="font-bold">Akses Dibatasi!</strong>
            <span class="block sm:inline">Silakan login terlebih dahulu.</span>
        </div>
    `;
    courseList.innerHTML = errorHTML;
    return;
  }

  try {
    const response = await fetch("/api/courses", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
        throw new Error(`HTTP Error! Status: ${response.status}`);
    }

    const result = await response.json();
    
    console.log('📚 API /api/courses response:', result);

    if (result.success && result.data && result.data.length > 0) {
      // Filter out course with id 0 AND only show courses with progress > 0
      const courses = result.data.filter(c => {
        const hasProgress = (c.progress_percent || 0) > 0;
        const isValidId = c.id !== 0;
        return isValidId && hasProgress;
      });
      
      console.log(`📚 Filtered courses: ${courses.length} courses with progress > 0`);
      
      // DEBUG: Check first course modules
      if (courses.length > 0 && courses[0].modules) {
        console.log('📚 First course modules:', JSON.parse(JSON.stringify(courses[0].modules)));
        console.log('📚 Module 0 progress_percent:', courses[0].modules[0]?.progress_percent);
      }
      
      // Render all courses in single column
      if (courses.length > 0) {
        courseList.innerHTML = "";
        courses.forEach(course => {
          courseList.innerHTML += createDashboardCourseDropdown(course);
        });
      } else {
        courseList.innerHTML = `
          <p class="text-slate-500 text-sm italic text-center py-8">
            Belum ada kursus dengan progress.<br/>
            <span class="text-xs">Mulai belajar untuk melihat progress Anda!</span>
          </p>
        `;
      }
      
    } else {
      const emptyHTML = `
        <div class="flex flex-col items-center justify-center py-12 text-center">
            <svg class="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <h3 class="text-lg font-medium text-gray-900">Belum ada kursus</h3>
        </div>
      `;
      courseList.innerHTML = emptyHTML;
    }

  } catch (error) {
    console.error("❌ Error:", error);
    const errorHTML = `
        <div class="text-center text-red-500 py-10">
            <p class="font-bold">Gagal memuat data.</p>
            <button onclick="location.reload()" class="mt-4 text-blue-600 underline text-sm">Refresh</button>
        </div>
    `;
    courseList.innerHTML = errorHTML;
  }
}

// Create course dropdown HTML for dashboard (no action button)
function createDashboardCourseDropdown(course) {
  const title = course.title || "Judul Tidak Tersedia";
  const totalModules = course.total_modules || 0;
  const progressPercent = course.progress_percent || 0;
  const courseId = course.id;
  const modules = course.modules || [];

  // Icon color based on progress
  let iconColor = 'text-yellow-400';
  if (progressPercent === 100) iconColor = 'text-green-600';
  if (progressPercent === 0) iconColor = 'text-gray-400';

  // Icon type
  let iconPath = `<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16z" clip-rule="evenodd" />`;
  if (progressPercent === 100) {
    iconPath = `<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />`;
  }

  // Progress bar color
  let progressColor = 'bg-yellow-400';
  if (progressPercent === 100) progressColor = 'bg-green-600';
  if (progressPercent === 0) progressColor = 'bg-gray-300';

  // Create modules list HTML
  let modulesHTML = '';
  if (modules.length > 0) {
    console.log(`📚 [createDropdown] Course ${courseId} has ${modules.length} modules:`, modules);
    modulesHTML = modules.map((module, index) => {
      const moduleProgress = module.progress_percent || 0;
      const moduleNumber = module.position || (index + 1);
      let moduleTitle = module.title || 'Untitled';
      
      console.log(`  📘 Module ${index}: progress_percent=${module.progress_percent}, computed=${moduleProgress}%`);
      
      // Remove "Modul X :" prefix from title if it exists (database already has it)
      moduleTitle = moduleTitle.replace(/^Modul\s+\d+\s*:\s*/i, '');
      
      // Progress bar color for module
      let moduleBarColor = 'bg-gray-300';
      if (moduleProgress === 100) moduleBarColor = 'bg-green-500';
      else if (moduleProgress > 0) moduleBarColor = 'bg-blue-500';
      
      return `
        <div class="py-2 px-3 bg-slate-50 rounded">
          <div class="flex items-center justify-between mb-1">
            <span class="text-sm font-medium text-slate-700">Modul ${moduleNumber}: ${moduleTitle}</span>
            <span class="text-xs font-semibold ${moduleProgress === 100 ? 'text-green-600' : 'text-slate-500'}">${moduleProgress}%</span>
          </div>
          <div class="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div class="${moduleBarColor} h-full transition-all" style="width: ${moduleProgress}%"></div>
          </div>
        </div>
      `;
    }).join('');
  } else {
    modulesHTML = `<p class="text-slate-500 text-sm italic text-center py-4">Tidak ada modul tersedia.</p>`;
  }

  return `
    <div class="course-card border rounded-lg p-4">
      <!-- Header -->
      <button
        class="w-full flex items-center justify-between"
        onclick="toggleCourseDropdown('course-${courseId}')"
      >
        <div class="flex items-center gap-3">
          <svg class="w-4 h-4 ${iconColor}" viewBox="0 0 20 20" fill="currentColor">
            ${iconPath}
          </svg>
          <span class="text-base font-semibold text-slate-700">${title}</span>
        </div>

        <svg
          id="arrow-course-${courseId}"
          class="w-5 h-5 transition-transform"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fill-rule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clip-rule="evenodd"
          />
        </svg>
      </button>

      <!-- Progress -->
      <div class="progress-bar h-2 bg-gray-200 rounded-full mt-3 overflow-hidden">
        <div class="progress h-full ${progressColor} transition-all duration-300" style="width: ${progressPercent}%"></div>
      </div>
      <div class="progress-text text-xs text-slate-500 mt-2">
        ${progressPercent}% / 100%
      </div>

      <!-- Dropdown Content (Modules List) -->
      <div id="dropdown-course-${courseId}" class="hidden mt-4 space-y-3">
        <div class="border-t"></div>
        <div class="text-sm text-slate-600">
          <p class="font-semibold text-slate-700 mb-3">Detail progres:</p>
          <div class="space-y-2 max-h-96 overflow-y-auto">
            ${modulesHTML}
          </div>
        </div>
      </div>
    </div>
  `;
}

// Toggle course dropdown
function toggleCourseDropdown(id) {
  const dropdown = document.getElementById("dropdown-" + id);
  const arrow = document.getElementById("arrow-" + id);

  if (dropdown && arrow) {
    dropdown.classList.toggle("hidden");
    arrow.classList.toggle("rotate-180");
  }
}

// Call checkScheduleStatus when page loads
document.addEventListener("DOMContentLoaded", () => {
  checkScheduleStatus();
  loadDashboardCourses();
});



const notifToggle = document.getElementById("notifToggle");
const notifStatusText = document.getElementById("notifStatusText");


function initNotificationState() {
    const savedStatus = localStorage.getItem("notifStatus") || "off";
    

    if (notifToggle) {
        notifToggle.checked = (savedStatus === "on");
    }
    updateStatusUI(savedStatus);
}


function updateStatusUI(status) {
    if (notifStatusText) {
        if (status === "on") {
            notifStatusText.textContent = "Notifikasi aktif";
            notifStatusText.classList.remove("text-slate-500");
            notifStatusText.classList.add("text-green-600", "font-bold");
        } else {
            notifStatusText.textContent = "Notifikasi mati";
            notifStatusText.classList.remove("text-green-600", "font-bold");
            notifStatusText.classList.add("text-slate-500");
        }
    }
}


if (notifToggle) {
    notifToggle.addEventListener("change", async function() {
        const newStatus = this.checked ? "on" : "off";
        console.log(`🔘 Tombol Notifikasi Diklik -> ${newStatus}`);

        localStorage.setItem("notifStatus", newStatus);
        if (window.setUserItem) window.setUserItem("notifStatus", newStatus); 

        updateStatusUI(newStatus);

        await saveSettingsToBackend(newStatus);

        if (newStatus === "on") {
            requestBrowserPermission();
        } else {
            if (typeof showSuccessNotification === "function") {
                showSuccessNotification("Notifikasi dimatikan");
            }
        }
    });
}


async function saveSettingsToBackend(status) {
    const token = localStorage.getItem("token");
    if (!token) {
        console.warn("⚠️ User belum login, status tidak disimpan ke DB.");
        return;
    }

    try {
        const response = await fetch("/api/user/settings", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ notif_status: status })
        });

        if (response.ok) {
            console.log("✅ Database Backend BERHASIL diupdate:", status);
        } else {
            console.error("❌ Gagal update Database Backend.");
        }
    } catch (error) {
        console.error("❌ Error koneksi ke server:", error);
    }
}

async function requestBrowserPermission() {
    if (!("Notification" in window)) {
        alert("Browser tidak mendukung notifikasi.");
        return;
    }

    const permission = await Notification.requestPermission();
    
    if (permission === "granted") {
        if (typeof showSuccessNotification === "function") {
            showSuccessNotification("Notifikasi berhasil diaktifkan!");
        }
        
        
        new Notification("Notifikasi Aktif! ✅", {
            body: "Reminder belajar Aktif.",
            icon: "../assets/api-merah.svg"
        });
    } else {
        alert("Izin notifikasi ditolak . Mohon izinkan manual di ikon gembok URL.");
        

        notifToggle.checked = false;
        localStorage.setItem("notifStatus", "off");
        updateStatusUI("off");
        await saveSettingsToBackend("off");
    }
}


initNotificationState();

setInterval(() => {
  const now = new Date();
  
  const TARGET_JAM = 9;   
  const TARGET_MENIT = 0; 

  if (now.getHours() === TARGET_JAM && now.getMinutes() === TARGET_MENIT) {
      
      console.log("⏰ Jam 09:00 - Mengecek status belajar...");

      const notifStatus = localStorage.getItem("notifStatus"); 
      const todayIndex = now.getDay();
      
      const isLearned = Array.isArray(learnedDays) && learnedDays[todayIndex] === true;

      if (notifStatus === "on" && !isLearned) {
          
          console.log("🚀 MENGIRIM NOTIFIKASI PENGINGAT!");
          
          if (Notification.permission === "granted") {
             new Notification("🔥 Jangan Putus Streak!", {
                body: "Halo! Sudah jam 9 pagi nih. Yuk luangkan waktu sebentar untuk check-in materi!",
                icon: "../assets/api-merah.svg",
                requireInteraction: true
             });
          }
      }
  }
}, 60000); 

// Export functions for external use
window.updateStreakDisplay = updateStreakDisplay;
window.syncStreakFromLearning = syncStreakFromLearning;
window.checkScheduleStatus = checkScheduleStatus;
window.loadDashboardCourses = loadDashboardCourses;
window.toggleCourseDropdown = toggleCourseDropdown;
