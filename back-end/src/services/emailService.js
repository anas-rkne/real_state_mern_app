// src/services/emailService.js
const nodemailer = require('nodemailer');

// ==================== EMAIL TRANSPORTER SETUP ====================

// Create transporter based on environment
const createTransporter = () => {
  // For development/testing with ethereal.email
  if (process.env.NODE_ENV === 'development' && !process.env.EMAIL_HOST) {
    return nodemailer.createTestAccount().then(account => {
      return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: account.user,
          pass: account.pass,
        },
      });
    });
  }
  
  // For production with real SMTP
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

let transporter = null;
let testAccount = null;

// Initialize transporter
const initTransporter = async () => {
  if (!transporter) {
    if (process.env.NODE_ENV === 'development' && !process.env.EMAIL_HOST) {
      testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log('📧 Ethereal email account created for testing');
      console.log(`   Preview URL: https://ethereal.email/messages`);
    } else {
      transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
    }
  }
  return transporter;
};

// ==================== GENERIC SEND EMAIL FUNCTION ====================

const sendEmail = async (options) => {
  try {
    await initTransporter();
    
    const mailOptions = {
      from: `"عقارات سوريا" <${process.env.EMAIL_FROM || 'noreply@realestate.com'}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    };
    
    const info = await transporter.sendMail(mailOptions);
    
    // Log preview URL for ethereal (development only)
    if (process.env.NODE_ENV === 'development' && !process.env.EMAIL_HOST) {
      console.log(`📧 Email preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
    
    console.log(`✅ Email sent to: ${options.to}`);
    return { success: true, messageId: info.messageId, previewUrl: nodemailer.getTestMessageUrl(info) };
  } catch (error) {
    console.error('❌ Email sending error:', error);
    return { success: false, error: error.message };
  }
};

// ==================== EMAIL TEMPLATES ====================

// Common email template wrapper
const getEmailTemplate = (title, content, buttonText = null, buttonUrl = null) => {
  return `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          margin: 0;
          padding: 0;
          background-color: #f4f4f4;
        }
        .container {
          max-width: 600px;
          margin: 50px auto;
          padding: 20px;
          background-color: #ffffff;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
          text-align: center;
          padding: 20px 0;
          border-bottom: 2px solid #e0e0e0;
        }
        .logo {
          font-size: 28px;
          font-weight: bold;
          color: #2c3e50;
        }
        .logo span {
          color: #3498db;
        }
        .content {
          padding: 30px 20px;
        }
        .greeting {
          font-size: 18px;
          margin-bottom: 20px;
        }
        .button {
          display: inline-block;
          padding: 12px 30px;
          margin: 20px 0;
          background-color: #3498db;
          color: #ffffff;
          text-decoration: none;
          border-radius: 5px;
          font-weight: bold;
          text-align: center;
        }
        .button:hover {
          background-color: #2980b9;
        }
        .footer {
          text-align: center;
          padding: 20px;
          font-size: 12px;
          color: #777;
          border-top: 1px solid #e0e0e0;
        }
        .warning {
          background-color: #fff3cd;
          border: 1px solid #ffc107;
          padding: 10px;
          border-radius: 5px;
          font-size: 12px;
          margin: 20px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">🏠 <span>عقارات</span> سوريا</div>
        </div>
        <div class="content">
          ${content}
          ${buttonText && buttonUrl ? `
            <div style="text-align: center;">
              <a href="${buttonUrl}" class="button">${buttonText}</a>
            </div>
          ` : ''}
        </div>
        <div class="footer">
          <p>&copy; 2024 عقارات سوريا. جميع الحقوق محفوظة.</p>
          <p>هذا بريد إلكتروني آلي، يرجى عدم الرد عليه.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// ==================== SPECIFIC EMAIL FUNCTIONS ====================

// Send verification email
const sendVerificationEmail = async (user, token) => {
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  const verificationUrl = `${baseUrl}/api/v1/auth/verify-email?verificationToken=${token}`;
  
  const content = `
    <div class="greeting">
      <strong>مرحباً ${user.name}،</strong>
    </div>
    <p>شكراً لتسجيلك في منصة <strong>عقارات سوريا</strong>. يرجى تأكيد بريدك الإلكتروني لتفعيل حسابك.</p>
    <p>بعد التأكيد، ستتمكن من:</p>
    <ul>
      <li>✓ نشر عقاراتك للبيع أو الإيجار</li>
      <li>✓ البحث عن عقارات مناسبة</li>
      <li>✓ التواصل مع الملاك والوسطاء</li>
      <li>✓ حفظ العقارات المفضلة</li>
    </ul>
    <div class="warning">
      <strong>⚠️ ملاحظة:</strong> هذا الرابط صالح لمدة 24 ساعة فقط.
    </div>
    <p style="font-size: 12px; color: #999; margin-top: 20px;">
      إذا لم تقم بإنشاء هذا الحساب، يرجى تجاهل هذا البريد.
    </p>
  `;
  
  return await sendEmail({
    to: user.email,
    subject: 'تأكيد البريد الإلكتروني - عقارات سوريا',
    html: getEmailTemplate('تأكيد البريد الإلكتروني', content, 'تأكيد البريد الإلكتروني', verificationUrl),
    text: `مرحباً ${user.name}،\n\nشكراً لتسجيلك. يرجى تأكيد بريدك الإلكتروني من خلال زيارة الرابط التالي:\n${verificationUrl}\n\nهذا الرابط صالح لمدة 24 ساعة.`,
  });
};

// Send reset password email
const sendResetPasswordEmail = async (user, token) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const resetUrl = `${frontendUrl}/reset-password?token=${token}`;
  
  const content = `
    <div class="greeting">
      <strong>مرحباً ${user.name}،</strong>
    </div>
    <p>لقد تلقينا طلباً لإعادة تعيين كلمة المرور لحسابك في منصة <strong>عقارات سوريا</strong>.</p>
    <p>إذا كنت أنت من طلب إعادة التعيين، يرجى النقر على الزر أدناه:</p>
    <div class="warning">
      <strong>⚠️ ملاحظة مهمة:</strong>
      <ul>
        <li>هذا الرابط صالح لمدة ساعة واحدة فقط</li>
        <li>لأسباب أمنية، ستحتاج إلى إعادة تعيين كلمة المرور مرة أخرى إذا انتهت صلاحية الرابط</li>
      </ul>
    </div>
    <p style="font-size: 12px; color: #999; margin-top: 20px;">
      إذا لم تقم بطلب إعادة تعيين كلمة المرور، يرجى تجاهل هذا البريد. لن يتم تغيير كلمة المرور الخاصة بك.
    </p>
  `;
  
  return await sendEmail({
    to: user.email,
    subject: 'إعادة تعيين كلمة المرور - عقارات سوريا',
    html: getEmailTemplate('إعادة تعيين كلمة المرور', content, 'إعادة تعيين كلمة المرور', resetUrl),
    text: `مرحباً ${user.name}،\n\nلقد تلقينا طلباً لإعادة تعيين كلمة المرور.\n\nلإعادة تعيين كلمة المرور، يرجى زيارة الرابط التالي:\n${resetUrl}\n\nهذا الرابط صالح لمدة ساعة واحدة فقط.`,
  });
};

// Send welcome email after successful verification
const sendWelcomeEmail = async (user) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const loginUrl = `${frontendUrl}/login`;
  
  const content = `
    <div class="greeting">
      <strong>مرحباً ${user.name}،</strong>
    </div>
    <p>🎉 <strong>تهانينا! تم تفعيل حسابك بنجاح</strong> 🎉</p>
    <p>نرحب بك في منصة <strong>عقارات سوريا</strong>، أكبر منصة عقارية في سوريا.</p>
    <p>يمكنك الآن:</p>
    <ul>
      <li>🏠 نشر عقاراتك للبيع أو الإيجار</li>
      <li>🔍 البحث عن عقارات مناسبة باستخدام فلتر متقدم</li>
      <li>💬 التواصل مع الملاك والوسطاء مباشرة</li>
      <li>⭐ حفظ العقارات المفضلة لديك</li>
      <li>📊 متابعة إحصائيات عقاراتك</li>
    </ul>
    <p>نتمنى لك تجربة ممتعة!</p>
  `;
  
  return await sendEmail({
    to: user.email,
    subject: 'مرحباً بك في عقارات سوريا - تم تفعيل حسابك',
    html: getEmailTemplate('مرحباً بك في المنصة', content, 'تسجيل الدخول', loginUrl),
    text: `مرحباً ${user.name}،\n\nتهانينا! تم تفعيل حسابك بنجاح.\n\nيمكنك الآن تسجيل الدخول والبدء في استخدام المنصة:\n${loginUrl}`,
  });
};

// Send property status update email
const sendPropertyStatusEmail = async (property, newStatus, owner) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const propertyUrl = `${frontendUrl}/properties/${property._id}`;
  
  const statusMessages = {
    published: 'تم نشر عقارك بنجاح وأصبح متاحاً للمشترين',
    sold: 'تم بيع عقارك. تهانينا!',
    rented: 'تم تأجير عقارك. تهانينا!',
    archived: 'تم أرشفة عقارك',
    rejected: 'تم رفع عقارك، يرجى مراجعة البيانات',
  };
  
  const statusTitle = {
    published: 'تم النشر',
    sold: 'تم البيع',
    rented: 'تم التأجير',
    archived: 'تمت الأرشفة',
    rejected: 'تم الرفض',
  };
  
  const content = `
    <div class="greeting">
      <strong>مرحباً ${owner.name}،</strong>
    </div>
    <p>نود إعلامك بتحديث حالة عقارك:</p>
    <div style="background-color: #e8f4f8; padding: 15px; border-radius: 5px; margin: 15px 0;">
      <h3 style="margin: 0 0 10px 0;">${property.title}</h3>
      <p><strong>السعر:</strong> ${property.price.toLocaleString()} $</p>
      <p><strong>الموقع:</strong> ${property.location.city}، ${property.location.area}</p>
      <p><strong>الحالة الجديدة:</strong> ${statusTitle[newStatus] || newStatus}</p>
    </div>
    <p>${statusMessages[newStatus] || `تم تغيير حالة العقار إلى ${newStatus}`}</p>
  `;
  
  return await sendEmail({
    to: owner.email,
    subject: `تحديث حالة العقار: ${property.title} - عقارات سوريا`,
    html: getEmailTemplate('تحديث حالة العقار', content, 'عرض التفاصيل', propertyUrl),
    text: `مرحباً ${owner.name}،\n\nتم تغيير حالة عقارك "${property.title}" إلى ${newStatus}.\n\nلمزيد من التفاصيل، يرجى زيارة الرابط التالي:\n${propertyUrl}`,
  });
};

// Send new interest notification email
const sendNewInterestEmail = async (property, user, owner) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const interestsUrl = `${frontendUrl}/properties/${property._id}/interests`;
  
  const content = `
    <div class="greeting">
      <strong>مرحباً ${owner.name}،</strong>
    </div>
    <p>📢 <strong>لديك طلب اهتمام جديد بعقارك!</strong></p>
    <div style="background-color: #e8f4f8; padding: 15px; border-radius: 5px; margin: 15px 0;">
      <h3 style="margin: 0 0 10px 0;">${property.title}</h3>
      <p><strong>المهتم:</strong> ${user.name}</p>
      <p><strong>البريد الإلكتروني:</strong> ${user.email}</p>
      <p><strong>رقم الهاتف:</strong> ${user.phone || 'غير متوفر'}</p>
    </div>
    <p>يمكنك مراجعة طلب الاهتمام والتواصل مع المهتم من خلال حسابك على المنصة.</p>
  `;
  
  return await sendEmail({
    to: owner.email,
    subject: `طلب اهتمام جديد بعقارك: ${property.title} - عقارات سوريا`,
    html: getEmailTemplate('طلب اهتمام جديد', content, 'مراجعة الطلبات', interestsUrl),
    text: `مرحباً ${owner.name}،\n\nلديك طلب اهتمام جديد بعقارك "${property.title}" من ${user.name}.\n\nلمراجعة الطلب: ${interestsUrl}`,
  });
};

// Send new message notification email
const sendNewMessageEmail = async (conversation, message, sender, receiver) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const conversationUrl = `${frontendUrl}/conversations/${conversation._id}`;
  
  const content = `
    <div class="greeting">
      <strong>مرحباً ${receiver.name}،</strong>
    </div>
    <p>📩 <strong>لديك رسالة جديدة من ${sender.name}</strong></p>
    <div style="background-color: #f0f0f0; padding: 15px; border-radius: 5px; margin: 15px 0;">
      <p style="margin: 0;">${message.content}</p>
    </div>
    <p>للرد على الرسالة، يرجى النقر على الزر أدناه.</p>
  `;
  
  return await sendEmail({
    to: receiver.email,
    subject: `رسالة جديدة من ${sender.name} - عقارات سوريا`,
    html: getEmailTemplate('رسالة جديدة', content, 'عرض الرسالة', conversationUrl),
    text: `مرحباً ${receiver.name}،\n\nلديك رسالة جديدة من ${sender.name}:\n\n"${message.content}"\n\nللرد: ${conversationUrl}`,
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendResetPasswordEmail,
  sendWelcomeEmail,
  sendPropertyStatusEmail,
  sendNewInterestEmail,
  sendNewMessageEmail,
};