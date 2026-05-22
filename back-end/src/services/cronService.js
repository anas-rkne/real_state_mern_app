// src/services/cronService.js
const cron = require('node-cron');
const Property = require('../models/Property');
const City = require('../models/City');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { cleanupTempImages } = require('./imageService');
const { sendEmail } = require('./emailService');

// ==================== EXPIRED PROPERTIES ====================

// Schedule: Every day at midnight (00:00)
const scheduleExpiredProperties = () => {
  cron.schedule('0 0 * * *', async () => {
    console.log('🕐 Running expired properties check...', new Date().toISOString());
    
    try {
      // Find expired published properties
      const expiredProperties = await Property.find({
        expiresAt: { $lt: new Date() },
        status: 'published',
      }).populate('owner', 'name email');
      
      console.log(`📊 Found ${expiredProperties.length} expired properties`);
      
      for (const property of expiredProperties) {
        // Update property status to archived
        property.status = 'archived';
        await property.save();
        
        // Send notification to owner
        await Notification.create({
          user: property.owner._id,
          title: 'انتهاء صلاحية الإعلان',
          message: `عقارك "${property.title}" انتهت صلاحيته وتم أرشفته تلقائياً. يمكنك تجديد الإعلان من خلال لوحة التحكم.`,
          type: 'system',
          priority: 'medium',
          metadata: { propertyId: property._id },
          actionUrl: `/properties/${property._id}/renew`,
        });
        
        // Send email notification
        await sendEmail({
          to: property.owner.email,
          subject: 'انتهاء صلاحية إعلان عقارك - عقارات سوريا',
          html: `
            <h2>مرحباً ${property.owner.name}</h2>
            <p>نود إعلامك بأن إعلان عقارك <strong>${property.title}</strong> قد انتهت صلاحيته وتم أرشفته تلقائياً.</p>
            <p>يمكنك تجديد الإعلان من خلال حسابك على المنصة.</p>
            <a href="${process.env.FRONTEND_URL}/properties/${property._id}/renew">تجديد الإعلان</a>
          `,
          text: `مرحباً ${property.owner.name},\n\nإعلان عقارك "${property.title}" قد انتهت صلاحيته وتم أرشفته تلقائياً.\n\nيمكنك تجديد الإعلان من خلال حسابك على المنصة.`,
        });
      }
      
      console.log(`✅ Archived ${expiredProperties.length} expired properties`);
    } catch (error) {
      console.error('❌ Error in expired properties job:', error);
    }
  });
  
  console.log('📅 Scheduled expired properties check: Every day at midnight');
};

// ==================== TEMP FILES CLEANUP ====================

// Schedule: Every 6 hours
const scheduleCleanupTempFiles = () => {
  cron.schedule('0 */6 * * *', async () => {
    console.log('🕐 Running temp files cleanup...', new Date().toISOString());
    
    try {
      const deletedCount = await cleanupTempImages(24);
      console.log(`✅ Cleaned up ${deletedCount} temporary files`);
    } catch (error) {
      console.error('❌ Error in temp files cleanup job:', error);
    }
  });
  
  console.log('📅 Scheduled temp files cleanup: Every 6 hours');
};

// ==================== UPDATE CITY STATS ====================

// Schedule: Every day at 1:00 AM
const scheduleUpdateCityStats = () => {
  cron.schedule('0 1 * * *', async () => {
    console.log('🕐 Running city stats update...', new Date().toISOString());
    
    try {
      const cities = await City.find({ isActive: true });
      let updatedCount = 0;
      
      for (const city of cities) {
        try {
          await city.updateStats();
          updatedCount++;
        } catch (error) {
          console.error(`Failed to update stats for city ${city.name}:`, error.message);
        }
      }
      
      console.log(`✅ Updated statistics for ${updatedCount} cities`);
    } catch (error) {
      console.error('❌ Error in city stats update job:', error);
    }
  });
  
  console.log('📅 Scheduled city stats update: Every day at 1:00 AM');
};

// ==================== DELETE OLD NOTIFICATIONS ====================

// Schedule: Every day at 2:00 AM
const scheduleDeleteOldNotifications = () => {
  cron.schedule('0 2 * * *', async () => {
    console.log('🕐 Running old notifications cleanup...', new Date().toISOString());
    
    try {
      // Delete read notifications older than 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const result = await Notification.deleteMany({
        read: true,
        readAt: { $lt: thirtyDaysAgo },
      });
      
      console.log(`✅ Deleted ${result.deletedCount} old read notifications`);
      
      // Also delete expired notifications (TTL index handles this, but we can do extra cleanup)
      const expiredResult = await Notification.deleteMany({
        expiresAt: { $lt: new Date() },
      });
      
      if (expiredResult.deletedCount > 0) {
        console.log(`✅ Deleted ${expiredResult.deletedCount} expired notifications`);
      }
    } catch (error) {
      console.error('❌ Error in old notifications cleanup job:', error);
    }
  });
  
  console.log('📅 Scheduled old notifications cleanup: Every day at 2:00 AM');
};

// ==================== WEEKLY DIGEST ====================

// Schedule: Every Monday at 8:00 AM
const scheduleSendWeeklyDigest = () => {
  cron.schedule('0 8 * * 1', async () => {
    console.log('🕐 Running weekly digest...', new Date().toISOString());
    
    try {
      // Calculate date range for last week
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      
      // Get all active users
      const users = await User.find({ isActive: true, isVerified: true });
      
      // Get weekly statistics
      const newProperties = await Property.countDocuments({
        createdAt: { $gte: oneWeekAgo },
        status: 'published',
      });
      
      const newUsers = await User.countDocuments({
        createdAt: { $gte: oneWeekAgo },
      });
      
      const topProperties = await Property.find({
        status: 'published',
      })
        .sort({ views: -1 })
        .limit(5)
        .select('title price location.city views');
      
      let sentCount = 0;
      
      for (const user of users) {
        // Get user-specific statistics
        const userPropertiesCount = await Property.countDocuments({
          owner: user._id,
          status: 'published',
        });
        
        const userInterestsCount = await Property.countDocuments({
          owner: user._id,
          status: 'published',
        }).populate('interests');
        
        // Send digest email
        await sendEmail({
          to: user.email,
          subject: '📊 ملخصك الأسبوعي - عقارات سوريا',
          html: `
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
              <meta charset="UTF-8">
              <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { text-align: center; padding: 20px 0; border-bottom: 2px solid #3498db; }
                .logo { font-size: 24px; font-weight: bold; color: #2c3e50; }
                .stats { background-color: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; }
                .stat-item { display: inline-block; width: 45%; margin: 5px; padding: 10px; background: white; border-radius: 5px; }
                .stat-number { font-size: 24px; font-weight: bold; color: #3498db; }
                .property-list { list-style: none; padding: 0; }
                .property-item { padding: 10px; border-bottom: 1px solid #eee; }
                .footer { text-align: center; padding: 20px; font-size: 12px; color: #777; border-top: 1px solid #eee; margin-top: 20px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <div class="logo">🏠 عقارات سوريا</div>
                  <h2>ملخصك الأسبوعي</h2>
                </div>
                
                <div class="stats">
                  <h3>📈 إحصائيات المنصة لهذا الأسبوع</h3>
                  <div class="stat-item">
                    <div class="stat-number">${newProperties}</div>
                    <div>عقار جديد</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-number">${newUsers}</div>
                    <div>مستخدم جديد</div>
                  </div>
                </div>
                
                <div>
                  <h3>🏆 أكثر 5 عقارات مشاهدة</h3>
                  <ul class="property-list">
                    ${topProperties.map(p => `
                      <li class="property-item">
                        <strong>${p.title}</strong><br>
                        📍 ${p.location.city} | 💰 ${p.price.toLocaleString()} $ | 👁️ ${p.views} مشاهدة
                      </li>
                    `).join('')}
                  </ul>
                </div>
                
                <div class="footer">
                  <p>يمكنك إلغاء استلام هذه الرسائل من إعدادات حسابك.</p>
                  <p>&copy; 2024 عقارات سوريا</p>
                </div>
              </div>
            </body>
            </html>
          `,
          text: `
            📊 ملخصك الأسبوعي - عقارات سوريا
            
            إحصائيات هذا الأسبوع:
            - ${newProperties} عقار جديد
            - ${newUsers} مستخدم جديد
            
            أكثر العقارات مشاهدة:
            ${topProperties.map((p, i) => `${i + 1}. ${p.title} - ${p.location.city} - ${p.views} مشاهدة`).join('\n')}
            
            لمشاهدة المزيد، يرجى زيارة المنصة.
          `,
        });
        
        sentCount++;
        
        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      console.log(`✅ Sent weekly digest to ${sentCount} users`);
    } catch (error) {
      console.error('❌ Error in weekly digest job:', error);
    }
  });
  
  console.log('📅 Scheduled weekly digest: Every Monday at 8:00 AM');
};

// ==================== PROPERTY RENEWAL REMINDER ====================

// Schedule: Every day at 10:00 AM
const schedulePropertyRenewalReminder = () => {
  cron.schedule('0 10 * * *', async () => {
    console.log('🕐 Running property renewal reminder...', new Date().toISOString());
    
    try {
      // Find properties expiring in 3 days
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
      
      const expiringProperties = await Property.find({
        expiresAt: { $lte: threeDaysFromNow, $gt: new Date() },
        status: 'published',
      }).populate('owner', 'name email');
      
      console.log(`📊 Found ${expiringProperties.length} properties expiring in 3 days`);
      
      for (const property of expiringProperties) {
        const daysLeft = Math.ceil((property.expiresAt - new Date()) / (1000 * 60 * 60 * 24));
        
        await Notification.create({
          user: property.owner._id,
          title: 'إعلانك على وشك الانتهاء',
          message: `عقارك "${property.title}" سينتهي خلال ${daysLeft} يوم. جدد إعلانك الآن ليبقى متاحاً.`,
          type: 'system',
          priority: 'high',
          metadata: { propertyId: property._id },
          actionUrl: `/properties/${property._id}/renew`,
        });
        
        await sendEmail({
          to: property.owner.email,
          subject: 'تذكير: إعلانك على وشك الانتهاء - عقارات سوريا',
          html: `
            <h2>مرحباً ${property.owner.name}</h2>
            <p>نود تذكيرك بأن إعلان عقارك <strong>${property.title}</strong> سينتهي خلال ${daysLeft} يوماً.</p>
            <p>لتجديد الإعلان والحفاظ على ظهوره للمشترين، يرجى النقر على الزر أدناه:</p>
            <a href="${process.env.FRONTEND_URL}/properties/${property._id}/renew">تجديد الإعلان</a>
          `,
          text: `مرحباً ${property.owner.name},\n\nإعلان عقارك "${property.title}" سينتهي خلال ${daysLeft} يوماً.\n\nلتجديد الإعلان: ${process.env.FRONTEND_URL}/properties/${property._id}/renew`,
        });
      }
    } catch (error) {
      console.error('❌ Error in property renewal reminder job:', error);
    }
  });
  
  console.log('📅 Scheduled property renewal reminder: Every day at 10:00 AM');
};

// ==================== DATABASE BACKUP REMINDER ====================

// Schedule: Every Sunday at 3:00 AM
const scheduleDatabaseBackupReminder = () => {
  cron.schedule('0 3 * * 0', async () => {
    console.log('🕐 Running database backup reminder...', new Date().toISOString());
    
    try {
      // This is just a reminder - actual backup should be handled by database system
      console.log('💾 Database backup reminder: Consider backing up your database');
      
      // Send email to admin about backup
      const adminUsers = await User.find({ role: 'admin', isActive: true });
      
      for (const admin of adminUsers) {
        await sendEmail({
          to: admin.email,
          subject: '📀 تذكير: نسخ احتياطي لقاعدة البيانات',
          html: `
            <h2>تذكير أسبوعي</h2>
            <p>هذا تذكير بأخذ نسخة احتياطية من قاعدة البيانات.</p>
            <p>التاريخ: ${new Date().toLocaleDateString('ar-EG')}</p>
            <p>يُنصح بأخذ نسخة احتياطية أسبوعياً للحفاظ على بيانات المنصة.</p>
          `,
          text: `تذكير أسبوعي: يرجى أخذ نسخة احتياطية من قاعدة البيانات. التاريخ: ${new Date().toLocaleDateString()}`,
        });
      }
    } catch (error) {
      console.error('❌ Error in database backup reminder job:', error);
    }
  });
  
  console.log('📅 Scheduled database backup reminder: Every Sunday at 3:00 AM');
};

// ==================== INITIALIZE ALL CRON JOBS ====================

const initializeCronJobs = () => {
  console.log('\n🕐 Initializing Cron Jobs...\n');
  
  scheduleExpiredProperties();
  scheduleCleanupTempFiles();
  scheduleUpdateCityStats();
  scheduleDeleteOldNotifications();
  scheduleSendWeeklyDigest();
  schedulePropertyRenewalReminder();
  scheduleDatabaseBackupReminder();
  
  console.log('\n✅ All cron jobs initialized successfully!\n');
};

module.exports = {
  initializeCronJobs,
  scheduleExpiredProperties,
  scheduleCleanupTempFiles,
  scheduleUpdateCityStats,
  scheduleDeleteOldNotifications,
  scheduleSendWeeklyDigest,
  schedulePropertyRenewalReminder,
  scheduleDatabaseBackupReminder,
};