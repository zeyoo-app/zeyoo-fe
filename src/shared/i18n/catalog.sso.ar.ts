/**
 * Arabic for enterprise single sign-on (sign-in, the SSO settings page, the back
 * office switch). Kept apart from the main catalog and merged in translate.ts.
 */
export const ssoAr: Record<string, string> = {
  // Sign-in
  'Sign in with SSO': 'تسجيل الدخول عبر SSO',
  "Use your work email. We'll send you to your company's sign-in page.":
    'استخدم بريد العمل. سننقلك إلى صفحة تسجيل الدخول الخاصة بشركتك.',
  'Work email': 'بريد العمل',
  "Single sign-on is not set up for this email's company. Sign in with your email code instead.":
    'تسجيل الدخول الموحّد غير مُعدّ لشركة هذا البريد. سجّل الدخول برمز البريد الإلكتروني بدلاً من ذلك.',
  'Could not start single sign-on. Please try again.': 'تعذّر بدء تسجيل الدخول الموحّد. حاول مرة أخرى.',
  'Try SSO again': 'أعد المحاولة عبر SSO',
  'Your company requires you to sign in with SSO.': 'تشترط شركتك تسجيل الدخول عبر SSO.',
  'That sign-in took too long or was already used. Please try again.':
    'استغرق تسجيل الدخول وقتاً طويلاً أو استُخدم من قبل. حاول مرة أخرى.',
  "Your company's sign-in returned an email outside its verified domains. Ask your IT admin to check the SSO setup.":
    'أعاد نظام تسجيل الدخول في شركتك بريداً خارج نطاقاتها الموثّقة. اطلب من مسؤول تقنية المعلومات مراجعة إعداد SSO.',
  'This email belongs to a creator account. Sign in with your email code instead.':
    'هذا البريد مرتبط بحساب صانع محتوى. سجّل الدخول برمز البريد الإلكتروني بدلاً من ذلك.',
  'This account is suspended.': 'هذا الحساب موقوف.',
  'Single sign-on could not be completed. Please try again or contact your IT admin.':
    'تعذّر إكمال تسجيل الدخول الموحّد. حاول مرة أخرى أو تواصل مع مسؤول تقنية المعلومات.',

  // Settings -> Single sign-on
  'Single sign-on': 'تسجيل الدخول الموحّد (SSO)',
  'Sign in with your company account': 'سجّل الدخول بحساب شركتك',
  'Let your team sign in with your company account.': 'اسمح لفريقك بتسجيل الدخول بحساب الشركة.',
  'Only an organization owner can manage single sign-on.':
    'يمكن لمالك المؤسسة فقط إدارة تسجيل الدخول الموحّد.',
  'Single sign-on is not turned on for your organization': 'تسجيل الدخول الموحّد غير مفعّل لمؤسستك',
  'SSO with Microsoft Entra ID, Google Workspace, Okta or any SAML or OIDC provider is part of the Enterprise plan. Contact Zeyoo support to turn it on.':
    'تسجيل الدخول الموحّد عبر Microsoft Entra ID أو Google Workspace أو Okta أو أي مزوّد SAML أو OIDC جزء من باقة المؤسسات. تواصل مع دعم Zeyoo لتفعيله.',
  'Step {step}': 'الخطوة {step}',
  Done: 'تم',
  'Copy {label}': 'نسخ {label}',
  'Verify your email domain': 'وثّق نطاق بريدك الإلكتروني',
  "Add the domain your team's emails use, then publish the TXT record at your DNS provider. DNS changes can take a few minutes to show.":
    'أضف النطاق الذي يستخدمه بريد فريقك، ثم انشر سجل TXT لدى مزوّد DNS. قد تستغرق تغييرات DNS بضع دقائق لتظهر.',
  Verified: 'موثّق',
  'Not verified': 'غير موثّق',
  'TXT record name (host)': 'اسم سجل TXT (المضيف)',
  'TXT record value': 'قيمة سجل TXT',
  'We could not find the record yet. Check it is published, then try again.':
    'لم نعثر على السجل بعد. تأكّد من نشره ثم حاول مرة أخرى.',
  'Check now': 'تحقّق الآن',
  'Remove {domain}?': 'إزالة {domain}؟',
  'People on this domain will no longer be sent to your identity provider.':
    'لن يُوجَّه أصحاب هذا النطاق إلى مزوّد الهوية بعد الآن.',
  Remove: 'إزالة',
  Domain: 'النطاق',
  'Add domain': 'إضافة نطاق',
  'Connect your identity provider': 'اربط مزوّد الهوية',
  'Connected to {provider} with {protocol}.': 'مرتبط بـ {provider} عبر {protocol}.',
  Replace: 'استبدال',
  'Disconnect your identity provider?': 'فصل مزوّد الهوية؟',
  'SSO sign-in stops working and SSO is no longer required.':
    'سيتوقف تسجيل الدخول عبر SSO ولن يعود إلزامياً.',
  Disconnect: 'فصل',
  'Identity provider': 'مزوّد الهوية',
  Protocol: 'البروتوكول',
  'ACS URL (Reply URL)': 'رابط ACS (رابط الرد)',
  'Entity ID (Audience)': 'معرّف الكيان (الجمهور)',
  'Redirect URI': 'رابط إعادة التوجيه',
  'Identity provider metadata (XML)': 'بيانات تعريف مزوّد الهوية (XML)',
  'Identity provider metadata URL': 'رابط بيانات تعريف مزوّد الهوية',
  'Issuer URL': 'رابط المُصدِر',
  'Client ID': 'معرّف العميل',
  'Client secret': 'سرّ العميل',
  'Paste metadata XML instead': 'الصق بيانات التعريف بصيغة XML بدلاً من ذلك',
  'Use a metadata URL instead': 'استخدم رابط بيانات التعريف بدلاً من ذلك',
  'Could not save. Check the details and try again.': 'تعذّر الحفظ. راجع البيانات وحاول مرة أخرى.',
  'Save connection': 'حفظ الربط',
  Cancel: 'إلغاء',
  'Choose how people join': 'اختر طريقة انضمام الأشخاص',
  'Role for people joining through SSO': 'الدور للمنضمّين عبر SSO',
  'Default role': 'الدور الافتراضي',
  Member: 'عضو',
  Owner: 'مالك',
  'The first time someone signs in with SSO, their account is created and joins your organization with this role.':
    'عند أول تسجيل دخول لشخص عبر SSO يُنشأ حسابه وينضم إلى مؤسستك بهذا الدور.',
  'Require SSO': 'فرض SSO',
  'People on your verified domains can only sign in with SSO: email codes, phone codes and Google or Apple sign-in are turned off for them. Owners can still sign in with an email code, in case your provider has a problem.':
    'لن يتمكّن أصحاب نطاقاتك الموثّقة من تسجيل الدخول إلا عبر SSO: تُعطَّل لهم رموز البريد والهاتف وتسجيل الدخول عبر Google أو Apple. يبقى بإمكان المالكين تسجيل الدخول برمز البريد الإلكتروني تحسّباً لأي عطل لدى المزوّد.',
  'Verify a domain and connect your provider first.': 'وثّق نطاقاً واربط مزوّد الهوية أولاً.',
  'Require SSO for your team?': 'فرض SSO على فريقك؟',
  'Test SSO sign-in with one teammate before turning this on.':
    'جرّب تسجيل الدخول عبر SSO مع أحد أعضاء الفريق قبل تفعيل هذا الخيار.',
  'Something went wrong. Please try again.': 'حدث خطأ ما. حاول مرة أخرى.',

  // Provider guides
  'Other SAML or OIDC provider': 'مزوّد SAML أو OIDC آخر',
  'In the Microsoft Entra admin center, open Enterprise applications and choose New application, then Create your own application (non-gallery).':
    'في مركز إدارة Microsoft Entra افتح Enterprise applications واختر New application ثم Create your own application (non-gallery).',
  'Open Single sign-on and choose SAML.': 'افتح Single sign-on واختر SAML.',
  'Under Basic SAML Configuration, set Identifier (Entity ID) and Reply URL (Assertion Consumer Service URL) to the values below.':
    'في Basic SAML Configuration اضبط Identifier (Entity ID) وReply URL (Assertion Consumer Service URL) على القيم أدناه.',
  'Under Attributes & Claims, keep the email address as the Unique User Identifier (Name ID).':
    'في Attributes & Claims أبقِ البريد الإلكتروني معرّفاً فريداً للمستخدم (Name ID).',
  'Assign the users or groups who should use Zeyoo.': 'عيّن المستخدمين أو المجموعات الذين سيستخدمون Zeyoo.',
  'Copy the App Federation Metadata Url from SAML Certificates and paste it here.':
    'انسخ App Federation Metadata Url من SAML Certificates والصقه هنا.',
  'In the Microsoft Entra admin center, open App registrations and choose New registration.':
    'في مركز إدارة Microsoft Entra افتح App registrations واختر New registration.',
  'Add a Web redirect URI with the value below.': 'أضف رابط إعادة توجيه من نوع Web بالقيمة أدناه.',
  'Under Certificates & secrets, create a client secret.': 'في Certificates & secrets أنشئ سرّ عميل.',
  'Paste the issuer https://login.microsoftonline.com/<tenant-id>/v2.0, the Application (client) ID and the secret here.':
    'الصق المُصدِر https://login.microsoftonline.com/<tenant-id>/v2.0 ومعرّف التطبيق (العميل) والسرّ هنا.',
  'In the Google Admin console, go to Apps, then Web and mobile apps, and choose Add custom SAML app.':
    'في وحدة تحكّم المشرف في Google انتقل إلى Apps ثم Web and mobile apps واختر Add custom SAML app.',
  'On the Google Identity Provider details page, choose Download metadata.':
    'في صفحة Google Identity Provider details اختر Download metadata.',
  'Set ACS URL and Entity ID to the values below, and Name ID format to EMAIL with Primary email.':
    'اضبط ACS URL وEntity ID على القيم أدناه، وصيغة Name ID على EMAIL مع Primary email.',
  'Turn the app on for the organizational units or groups who should use Zeyoo.':
    'فعّل التطبيق للوحدات التنظيمية أو المجموعات التي ستستخدم Zeyoo.',
  'Open the metadata file you downloaded in a text editor and paste its contents here.':
    'افتح ملف بيانات التعريف الذي نزّلته في محرّر نصوص والصق محتواه هنا.',
  'In the Okta Admin Console, go to Applications and choose Create App Integration, then SAML 2.0.':
    'في Okta Admin Console انتقل إلى Applications واختر Create App Integration ثم SAML 2.0.',
  'Set Single sign-on URL and Audience URI (SP Entity ID) to the values below.':
    'اضبط Single sign-on URL وAudience URI (SP Entity ID) على القيم أدناه.',
  'Set Name ID format to EmailAddress and Application username to Email.':
    'اضبط صيغة Name ID على EmailAddress واسم المستخدم في التطبيق على Email.',
  'Assign the people or groups who should use Zeyoo.': 'عيّن الأشخاص أو المجموعات الذين سيستخدمون Zeyoo.',
  'On the Sign On tab, copy the Metadata URL and paste it here.': 'في تبويب Sign On انسخ Metadata URL والصقه هنا.',
  'In the Okta Admin Console, choose Create App Integration, then OIDC and Web Application.':
    'في Okta Admin Console اختر Create App Integration ثم OIDC وWeb Application.',
  'Add the sign-in redirect URI below.': 'أضف رابط إعادة التوجيه لتسجيل الدخول أدناه.',
  'Paste your Okta issuer (for example https://your-company.okta.com), the client ID and the client secret here.':
    'الصق مُصدِر Okta (مثلاً https://your-company.okta.com) ومعرّف العميل وسرّه هنا.',
  'Create a SAML 2.0 application at your identity provider.': 'أنشئ تطبيق SAML 2.0 لدى مزوّد الهوية.',
  'Use the ACS URL and Entity ID below. Send the email address as the Name ID.':
    'استخدم ACS URL وEntity ID أدناه، وأرسل البريد الإلكتروني بصفته Name ID.',
  'Paste the identity provider metadata URL here, or its metadata XML.':
    'الصق رابط بيانات تعريف مزوّد الهوية هنا، أو بيانات التعريف بصيغة XML.',
  'Create an OpenID Connect web application at your identity provider.':
    'أنشئ تطبيق ويب OpenID Connect لدى مزوّد الهوية.',
  'Use the redirect URI below.': 'استخدم رابط إعادة التوجيه أدناه.',
  'Paste the issuer URL, client ID and client secret here.': 'الصق رابط المُصدِر ومعرّف العميل وسرّه هنا.',

  // Back office
  'Single sign-on for {name}': 'تسجيل الدخول الموحّد لـ {name}',
  Failed: 'فشل',
};
