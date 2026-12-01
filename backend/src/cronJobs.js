const cron = require('node-cron');
const db = require('./config/database');

const initCronJobs = () => {
  console.log('🕒 Sistem Cron Job Aktif (Jadwal: 09:00 WIB)...');

  
  cron.schedule('0 9 * * *', async () => {
    console.log('🔔 [CRON] Mengecek user yang belum belajar...');
    
    try {
      
      const now = new Date();
      const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

      const query = `
        SELECT u.id, u.name 
        FROM users u
        JOIN user_settings us ON u.id = us.user_id
        WHERE us.notif_status = 'on' 
        AND (us.today_learning_tracked IS NULL OR us.today_learning_tracked != ?)
      `;

      const [usersToNotify] = await db.query(query, [today]);

      if (usersToNotify.length > 0) {
        usersToNotify.forEach(user => {
          console.log(`📢 [NOTIFIKASI] Mengirim pengingat ke: ${user.name}`);
        });
      }
    } catch (error) {
      console.error('❌ Error Cron Job:', error);
    }
  }, {
    scheduled: true,
    timezone: "Asia/Jakarta"
  });
};

module.exports = initCronJobs;