
// --- LOG DEBUGGING ---
console.log("🔥 SCRIPT MY_COURSE.JS MULAI DIMUAT!");

// 1. EVENT LISTENER UTAMA
document.addEventListener("DOMContentLoaded", async () => {
  console.log("✅ Halaman Selesai Loading (DOMContentLoaded)");

  if (window.loadUserProfile) {
    console.log("👤 Memuat profil user...");
    window.loadUserProfile();
  }

  console.log("🚀 Memanggil loadCourses()...");
  await loadCourses();
});

// 2. FUNGSI AMBIL DATA DARI BACKEND
async function loadCourses() {
  const grid = document.getElementById("courseGrid");
  const token = localStorage.getItem("token");

  if (!grid) {
    console.error("❌ FATAL: Elemen dengan ID 'courseGrid' tidak ditemukan di HTML!");
    return;
  }

  // Loading State
  grid.innerHTML = `
    <div class="col-span-1 lg:col-span-2 text-center py-12">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-slate-800 mb-2"></div>
        <p class="text-gray-500 font-medium">Sedang memuat materi belajar...</p>
    </div>
  `;

  if (!token) {
    console.warn("⚠️ User belum login");
    grid.innerHTML = `
        <div class="col-span-1 lg:col-span-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative text-center">
            <strong class="font-bold">Akses Dibatasi!</strong>
            <span class="block sm:inline">Silakan login terlebih dahulu untuk melihat materi.</span>
        </div>
    `;
    return;
  }

  try {
    console.log("📡 Mengirim request ke: /api/courses");
    
    const response = await fetch("/api/courses", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    console.log("📥 Status Response:", response.status);

    if (!response.ok) {
        throw new Error(`HTTP Error! Status: ${response.status}`);
    }

    const result = await response.json();
    console.log("📦 Data Diterima:", result);

    if (result.success && result.data && result.data.length > 0) {
      // Filter out course with id 0
      const courses = result.data.filter(c => c.id !== 0);
      
      console.log(`✅ Menampilkan ${courses.length} kursus.`);
      grid.innerHTML = ""; // Bersihkan loading
      
      if (courses.length > 0) {
        courses.forEach(course => {
          grid.innerHTML += createCard(course);
        });
      } else {
        grid.innerHTML = `
          <div class="col-span-1 lg:col-span-2 flex flex-col items-center justify-center py-12 text-center bg-white border border-gray-200 rounded-lg border-dashed">
              <svg class="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <h3 class="text-lg font-medium text-gray-900">Belum ada kursus</h3>
              <p class="text-gray-500">Materi pembelajaran belum tersedia saat ini.</p>
          </div>
        `;
      }
    } else {
      console.log("⚠️ Data kosong.");
      grid.innerHTML = `
        <div class="col-span-1 lg:col-span-2 flex flex-col items-center justify-center py-12 text-center bg-white border border-gray-200 rounded-lg border-dashed">
            <svg class="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <h3 class="text-lg font-medium text-gray-900">Belum ada kursus</h3>
            <p class="text-gray-500">Materi pembelajaran belum tersedia saat ini.</p>
        </div>
      `;
    }

  } catch (error) {
    console.error("❌ Error Fetching:", error);
    grid.innerHTML = `
        <div class="col-span-1 lg:col-span-2 text-center text-red-500 py-10">
            <p class="font-bold">Gagal memuat data.</p>
            <p class="text-sm text-gray-400 mt-2">${error.message}</p>
            <button onclick="location.reload()" class="mt-4 text-blue-600 underline text-sm hover:text-blue-800">Coba Refresh Halaman</button>
        </div>
    `;
  }
}

// 3. FUNGSI MEMBUAT KARTU HTML (UI)
function createCard(course) {
  // Ambil nilai dengan nilai default agar aman
  const title = course.title || "Judul Tidak Tersedia";
  const description = course.description || "Belajar skill baru untuk meningkatkan karirmu.";
  const level = course.level || "Beginner";
  const iconUrl = course.icon_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(title)}&background=random&color=fff`;
  const totalModules = course.total_modules || 0;
  const progressPercent = course.progress_percent || 0;
  const btnText = course.btn_text || 'Mulai Belajar';
  const courseId = course.id;

  // Logic Warna Badge Level
  let badgeColor = 'bg-blue-100 text-blue-700'; // Default Intermediate
  if (level === 'Beginner') badgeColor = 'bg-green-100 text-green-700';
  if (level === 'Advanced') badgeColor = 'bg-orange-100 text-orange-700';
  
  // Logic Warna Progress Bar
  let progressColor = 'bg-blue-600'; // Default biru (sedang berjalan)
  if (progressPercent === 0) progressColor = 'bg-gray-300'; // Abu-abu (belum mulai)
  if (progressPercent === 100) progressColor = 'bg-green-500'; // Hijau (selesai)

  // Logic Tombol (Beda warna jika sudah mulai)
  const btnClass = progressPercent > 0 
    ? 'bg-slate-800 text-white hover:bg-slate-900' // Gelap (Lanjut)
    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'; // Terang (Mulai)

  return `
    <article class="bg-white rounded-md p-6 border border-gray-300 hover:shadow-lg transition flex flex-col justify-between h-full group">
      <div class="flex gap-4">
        <div class="w-16 h-16 flex-shrink-0 bg-white border border-gray-200 rounded-lg flex items-center justify-center p-2 overflow-hidden group-hover:border-slate-400 transition">
          <img src="../assets/iconmodul.svg" alt="${title}" class="w-full h-full object-contain">
        </div>
        <div>
          <h3 class="text-lg font-bold text-gray-900 leading-tight group-hover:text-blue-600 transition">
            ${title}
          </h3>
          <p class="text-sm text-gray-600 mt-2 line-clamp-2">
            ${description}
          </p>
          <span class="inline-block mt-2 text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded ${badgeColor}">
            ${level}
          </span>
        </div>
      </div>

      <div class="mt-6 border-t border-gray-100 pt-4">
        <div class="flex justify-between text-sm font-medium text-gray-700 mb-2">
          <span class="text-slate-500">${totalModules} Modul</span>
          <span class="${progressPercent === 100 ? 'text-green-600' : 'text-blue-600'} font-bold">
            ${progressPercent}%
          </span>
        </div>

        <div class="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
          <div class="${progressColor} h-2 rounded-full transition-all duration-500" style="width: ${progressPercent}%"></div>
        </div>

        <a href="../course/course_detail.html?id=${courseId}" 
           class="mt-4 block text-center w-full text-sm font-semibold px-4 py-2.5 rounded-md transition shadow-sm ${btnClass}">
          ${btnText}
        </a>
      </div>
    </article>
  `;
}