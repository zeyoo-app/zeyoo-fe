/**
 * Arabic for texts the server sends in English: wallet entries, category names and the
 * reasons it gives when it refuses something. A text that isn't listed shows as sent.
 */
export const serverAr: Record<string, string> = {
  // Wallet entries
  'Unspent budget returned to wallet': 'إعادة الميزانية غير المصروفة إلى المحفظة',
  'Unspent budget refunded to card': 'إعادة الميزانية غير المصروفة إلى البطاقة',
  'Campaign funding': 'تمويل حملة',
  'Creator payout': 'دفعة لصانع محتوى',
  'Campaign earnings': 'أرباح حملة',
  Withdrawal: 'سحب',
  'Withdrawal on hold': 'سحب معلّق',
  'Withdrawal requested': 'طلب سحب',
  'Wallet top-up': 'شحن المحفظة',
  'Campaign paid from wallet': 'حملة مدفوعة من المحفظة',
  // Campaign categories
  Automotive: 'السيارات',
  'Beauty & Skincare': 'الجمال والعناية بالبشرة',
  'E-commerce & Retail': 'التجارة الإلكترونية والتجزئة',
  'Education & E-learning': 'التعليم والتعلّم الإلكتروني',
  'Entertainment & Media': 'الترفيه والإعلام',
  'Fashion & Apparel': 'الأزياء والملابس',
  'Finance & Fintech': 'المالية والتقنية المالية',
  'Fitness & Sports': 'اللياقة والرياضة',
  'Food & Beverage': 'المأكولات والمشروبات',
  'Gaming & Esports': 'الألعاب والرياضات الإلكترونية',
  'Health & Wellness': 'الصحة والعافية',
  'Home & Lifestyle': 'المنزل ونمط الحياة',
  'Music & Audio': 'الموسيقى والصوتيات',
  'Non-profit & Causes': 'المنظمات غير الربحية والقضايا الإنسانية',
  Other: 'أخرى',
  'Parenting & Family': 'الأسرة والأمومة',
  Pets: 'الحيوانات الأليفة',
  'Real Estate': 'العقارات',
  'Technology & Apps': 'التقنية والتطبيقات',
  'Travel & Hospitality': 'السفر والضيافة',
  // Reasons the server gives when it refuses something
  'Accept the campaign\'s terms to submit.': 'اقبل شروط الحملة لإرسال مشاركتك.',
  'The rate can\'t be higher than the campaign\'s standard reward.':
    'لا يمكن أن يتجاوز السعر المكافأة الأساسية للحملة.',
  'A closed campaign can no longer be edited.': 'لا يمكن تعديل حملة منتهية.',
  'A counter-offer must change the rate or the number of posts.':
    'يجب أن يغيّر العرض المقابل السعر أو عدد المنشورات.',
  'A live Local-only campaign needs at least one place.':
    'تحتاج الحملة المحلية النشطة إلى موقع واحد على الأقل.',
  'A live campaign can be extended, not shortened.': 'يمكن تمديد الحملة النشطة، لا تقصيرها.',
  'A live campaign can offer more perks, not fewer.': 'يمكن زيادة هدايا الحملة النشطة، لا تقليلها.',
  'A revision can only be submitted when changes are requested.':
    'لا يمكن إرسال نسخة معدّلة إلا عند طلب تعديلات.',
  'A submission already exists; submit a revision instead.':
    'توجد مشاركة بالفعل؛ أرسل نسخة معدّلة بدلاً منها.',
  'Account not found.': 'الحساب غير موجود.',
  'Add at least one place before publishing a Local-only campaign.':
    'أضف موقعاً واحداً على الأقل قبل نشر حملة محلية.',
  'Add the perk details before publishing.': 'أضف تفاصيل الهدية قبل النشر.',
  'Add your store address in Business Info first: creators use it to find you and redeem perks.':
    'أضف عنوان متجرك في معلومات النشاط أولاً: يستخدمه صنّاع المحتوى للوصول إليك واستلام الهدايا.',
  'All spots are taken.': 'اكتملت جميع الأماكن.',
  'Amount exceeds available balance. Recent earnings may still be clearing.':
    'المبلغ أكبر من الرصيد المتاح. قد تكون أرباحك الأخيرة قيد التسوية.',
  'An organization must keep at least one owner.': 'يجب أن يبقى مالك واحد على الأقل في المؤسسة.',
  'Application not found.': 'الطلب غير موجود.',
  'Authentication required.': 'يلزم تسجيل الدخول.',
  'Budget can only move between campaigns in the same currency.':
    'لا يمكن نقل الميزانية إلا بين حملات بالعملة نفسها.',
  'Campaign not found.': 'الحملة غير موجودة.',
  'Cannot invite creators to a closed campaign.': 'لا يمكن دعوة صنّاع المحتوى إلى حملة منتهية.',
  'Category not found.': 'الفئة غير موجودة.',
  'Choose at least one event.': 'اختر حدثاً واحداً على الأقل.',
  'Choose whether you are joining as a creator or a brand.':
    'اختر ما إذا كنت تنضم كصانع محتوى أو كعلامة تجارية.',
  'Choose which post these views are for.': 'اختر المنشور الذي تخصّه هذه المشاهدات.',
  'City not found.': 'المدينة غير موجودة.',
  'Clipping campaigns only count views read from the platform; they cannot be entered by hand.':
    'تحتسب حملات المقاطع المشاهدات المقروءة من المنصة فقط، ولا يمكن إدخالها يدوياً.',
  'Close the campaign before refunding its unspent budget.':
    'أغلق الحملة قبل استرداد ميزانيتها غير المصروفة.',
  'Close your live campaigns before deleting your account.': 'أغلق حملاتك النشطة قبل حذف حسابك.',
  'Connect your identity provider and verify a domain before enforcing SSO.':
    'اربط مزوّد الهوية ووثّق نطاقاً قبل فرض تسجيل الدخول الموحّد.',
  'Could not send a verification code. Try again shortly.': 'تعذّر إرسال رمز التحقق. حاول مرة أخرى بعد قليل.',
  'Creator not found.': 'صانع المحتوى غير موجود.',
  'Creator profile not found.': 'ملف صانع المحتوى غير موجود.',
  'Dispute not found.': 'النزاع غير موجود.',
  'Domain not found.': 'النطاق غير موجود.',
  'Enter a domain like acme.com.': 'أدخل نطاقاً مثل acme.com.',
  'Finish payout setup and identity verification (Tier 1) before withdrawing.':
    'أكمل إعداد استلام الأرباح وتوثيق الهوية (المستوى 1) قبل السحب.',
  'Follow-ups go out only while your offer is waiting for an answer.':
    'تُرسل المتابعات فقط ما دام عرضك بانتظار الرد.',
  'Images must be JPEG, PNG, WebP or HEIC.': 'يجب أن تكون الصور بصيغة JPEG أو PNG أو WebP أو HEIC.',
  'Instant withdrawals unlock at Tier 2 (Trusted).': 'يتاح السحب الفوري عند المستوى 2 (موثوق).',
  'Invitation not found in this campaign.': 'الدعوة غير موجودة في هذه الحملة.',
  'Invitation not found.': 'الدعوة غير موجودة.',
  'No voucher with that code for your store.': 'لا توجد قسيمة بهذا الرمز لمتجرك.',
  'Offer not found.': 'العرض غير موجود.',
  'On a Perk campaign only the number of posts can change.': 'في حملات الهدايا يمكن تغيير عدد المنشورات فقط.',
  'Only a deactivated staff account can be restored.': 'لا يمكن استعادة إلا حساب فريق معطّل.',
  'Only a new dispute can be taken into review.': 'لا يمكن بدء المراجعة إلا لنزاع جديد.',
  'Only a pending application can be reviewed.': 'لا يمكن مراجعة إلا طلب قيد المراجعة.',
  'Only a pending application can be withdrawn.': 'لا يمكن سحب إلا طلب قيد المراجعة.',
  'Only a pending invitation can be declined.': 'لا يمكن رفض إلا دعوة بانتظار الرد.',
  'Only a pending invitation can be revoked.': 'لا يمكن إلغاء إلا دعوة بانتظار الرد.',
  'Only a pending submission can be reviewed.': 'لا يمكن مراجعة إلا مشاركة قيد المراجعة.',
  'Only a published campaign can be closed.': 'لا يمكن إغلاق إلا حملة منشورة.',
  'Only an approved submission can be paid.': 'لا يمكن الدفع إلا لمشاركة مقبولة.',
  'Only an organization owner may perform this action.': 'هذا الإجراء متاح لمالك المؤسسة فقط.',
  'Only creator accounts can be invited.': 'يمكن دعوة حسابات صنّاع المحتوى فقط.',
  'Only the person who opened a dispute can escalate it.': 'لا يمكن تصعيد النزاع إلا لمن فتحه.',
  'Organization not found.': 'المؤسسة غير موجودة.',
  'Payout setup is not available right now. Please try again shortly.':
    'إعداد استلام الأرباح غير متاح الآن. حاول مرة أخرى بعد قليل.',
  'Pick a different campaign to move the budget to.': 'اختر حملة أخرى لنقل الميزانية إليها.',
  'Pick the store on the map so we can place it.': 'حدّد المتجر على الخريطة لنتمكن من تحديد موقعه.',
  'Place not found. Choose a city or district.': 'المكان غير موجود. اختر مدينة أو حياً.',
  'Public email domains cannot be used for SSO.':
    'لا يمكن استخدام نطاقات البريد العامة لتسجيل الدخول الموحّد.',
  'Single sign-on could not be completed.': 'تعذّر إكمال تسجيل الدخول الموحّد.',
  'Single sign-on is not configured on this server.': 'تسجيل الدخول الموحّد غير مُعدّ على هذا الخادم.',
  'Single sign-on is not included in your plan. Contact Zeyoo to turn it on.':
    'تسجيل الدخول الموحّد غير مشمول في باقتك. تواصل مع زيو لتفعيله.',
  'Single sign-on is not set up for this email domain. Sign in another way.':
    'تسجيل الدخول الموحّد غير مُعدّ لنطاق هذا البريد. سجّل الدخول بطريقة أخرى.',
  'Submission has no content to review.': 'لا يوجد محتوى لمراجعته في هذه المشاركة.',
  'Submission not found.': 'المشاركة غير موجودة.',
  'Support is still within its response time for this dispute.':
    'ما زال فريق الدعم ضمن مهلة الرد على هذا النزاع.',
  'That email belongs to a creator account. Invite a different email for your team.':
    'هذا البريد يخص حساب صانع محتوى. ادعُ بريداً آخر إلى فريقك.',
  'That file is not a supported video.': 'صيغة هذا الفيديو غير مدعومة.',
  'That username is already taken.': 'اسم المستخدم هذا محجوز.',
  'The Perks plan is not purchasable yet.': 'باقة الهدايا غير متاحة للشراء بعد.',
  'The SSO service is unavailable. Try again shortly.':
    'خدمة تسجيل الدخول الموحّد غير متاحة. حاول مرة أخرى بعد قليل.',
  'The amount must be larger than the instant withdrawal fee.':
    'يجب أن يكون المبلغ أكبر من رسوم السحب الفوري.',
  'The brand declined your participation in this campaign.': 'رفضت العلامة التجارية مشاركتك في هذه الحملة.',
  'The campaign budget cannot go below zero.': 'لا يمكن أن تقل ميزانية الحملة عن صفر.',
  'The campaign does not have that much unspent budget.':
    'لا تملك الحملة هذا القدر من الميزانية غير المصروفة.',
  'The creator has not configured a payout account.': 'لم يُعدّ صانع المحتوى حساب استلام الأرباح.',
  'The redeem-by date must be on or after the campaign end date.':
    'يجب أن يكون آخر موعد للاستخدام في يوم انتهاء الحملة أو بعده.',
  'The video has not finished uploading yet.': 'لم يكتمل رفع الفيديو بعد.',
  'This account is already disconnected.': 'هذا الحساب غير مرتبط بالفعل.',
  'This account is already verified.': 'هذا الحساب موثّق بالفعل.',
  'This account is suspended.': 'هذا الحساب موقوف.',
  'This address was already emailed an invite. People not on Zeyoo get one email and no follow-ups.':
    'أُرسلت دعوة إلى هذا البريد من قبل. يتلقى غير المسجّلين في زيو رسالة واحدة بدون متابعات.',
  'This campaign has ended.': 'انتهت هذه الحملة.',
  'This campaign has no unspent budget to refund.': 'لا توجد ميزانية غير مصروفة لاستردادها في هذه الحملة.',
  'This campaign is not accepting submissions.': 'لا تستقبل هذه الحملة مشاركات.',
  'This campaign is not open for applications.': 'هذه الحملة غير مفتوحة للطلبات.',
  'This campaign is not taking new participants.': 'لا تستقبل هذه الحملة مشاركين جدداً.',
  'This campaign is private; an invitation is required to apply.': 'هذه الحملة خاصة؛ تحتاج إلى دعوة للتقديم.',
  'This code is invalid or has expired.': 'الرمز غير صحيح أو انتهت صلاحيته.',
  'This creator has already been invited.': 'تمت دعوة صانع المحتوى هذا من قبل.',
  'This creator has not submitted to the campaign.': 'لم يرسل صانع المحتوى هذا مشاركة إلى الحملة.',
  'This creator isn\'t receiving offers from your brand right now.':
    'لا يستقبل صانع المحتوى هذا عروضاً من علامتك التجارية حالياً.',
  'This dispute has already been escalated.': 'تم تصعيد هذا النزاع بالفعل.',
  'This dispute is closed.': 'هذا النزاع مغلق.',
  'This domain is already on your list.': 'هذا النطاق موجود في قائمتك.',
  'This domain is already verified by another organization.': 'وثّقت مؤسسة أخرى هذا النطاق بالفعل.',
  'This invitation is no longer open.': 'لم تعد هذه الدعوة متاحة.',
  'This offer has already been answered.': 'تم الرد على هذا العرض بالفعل.',
  'This person already has staff access.': 'يملك هذا الشخص صلاحية بالفعل.',
  'This sign-in link is invalid or has expired.': 'رابط تسجيل الدخول غير صالح أو انتهت صلاحيته.',
  'This user is already a member.': 'هذا المستخدم عضو بالفعل.',
  'This voucher belongs to someone else.': 'هذه القسيمة تخص شخصاً آخر.',
  'Too many failed location checks today. Try again tomorrow.':
    'محاولات كثيرة للتحقق من الموقع اليوم. حاول غداً.',
  'Too many searches. Try again in a minute.': 'عمليات بحث كثيرة. حاول بعد دقيقة.',
  'Too many codes requested for this email. Try again later.': 'طُلبت رموز كثيرة لهذا البريد. حاول لاحقاً.',
  'Too many codes requested for this number. Try again later.': 'طُلبت رموز كثيرة لهذا الرقم. حاول لاحقاً.',
  'Upload the video first, then submit it.': 'ارفع الفيديو أولاً ثم أرسله.',
  'User not found.': 'المستخدم غير موجود.',
  'Verification is already in progress.': 'التوثيق جارٍ بالفعل.',
  'Views can only be recorded for a pending or approved submission.':
    'لا تُسجّل المشاهدات إلا لمشاركة قيد المراجعة أو مقبولة.',
  'Views can only be synced for an approved submission.': 'لا تُحدّث المشاهدات إلا لمشاركة مقبولة.',
  'Views on this post are final: they froze 30 days after posting or when the campaign closed.':
    'مشاهدات هذا المنشور نهائية: توقفت بعد 30 يوماً من النشر أو عند إغلاق الحملة.',
  'Voucher not found.': 'القسيمة غير موجودة.',
  'We could not find that address. Check it, or pick the store on the map.':
    'لم نعثر على هذا العنوان. تحقق منه أو حدّد المتجر على الخريطة.',
  'Withdrawal not found.': 'عملية السحب غير موجودة.',
  'You already have an open dispute about this.': 'لديك نزاع مفتوح بهذا الخصوص.',
  'You already joined this campaign.': 'انضممت إلى هذه الحملة من قبل.',
  'You already submitted a post for this campaign.': 'أرسلت منشوراً لهذه الحملة من قبل.',
  'You are not a member of this organization.': 'لست عضواً في هذه المؤسسة.',
  'You can no longer join this campaign.': 'لم يعد بإمكانك الانضمام إلى هذه الحملة.',
  'You can only leave before submitting your post.': 'لا يمكنك الانسحاب إلا قبل إرسال منشورك.',
  'You can only revise your own submission.': 'يمكنك تعديل مشاركتك فقط.',
  'You can only withdraw your own application.': 'يمكنك سحب طلبك فقط.',
  'You cannot change your own role.': 'لا يمكنك تغيير دورك.',
  'You cannot remove your own access.': 'لا يمكنك إزالة صلاحيتك.',
  'You do not have access to this campaign.': 'لا تملك صلاحية الوصول إلى هذه الحملة.',
  'You do not have access to this dispute.': 'لا تملك صلاحية الوصول إلى هذا النزاع.',
  'You do not have access to this submission.': 'لا تملك صلاحية الوصول إلى هذه المشاركة.',
  'You have already applied to this campaign.': 'قدّمت على هذه الحملة من قبل.',
  'You have no Perks plan to change.': 'لا توجد لديك باقة هدايا لتغييرها.',
  'You have not joined this campaign.': 'لم تنضم إلى هذه الحملة.',
  'You still have a balance or a withdrawal in progress. Withdraw it before deleting your account.':
    'ما زال لديك رصيد أو عملية سحب جارية. اسحب رصيدك قبل حذف حسابك.',
  'Your 3 days to resubmit ran out and your spot was released.':
    'انتهت مهلة إعادة الإرسال (3 أيام) وأُتيح مكانك لغيرك.',
  'Your 7 days to post ran out and your spot was released.': 'انتهت مهلة النشر (7 أيام) وأُتيح مكانك لغيرك.',
  'Your company requires you to sign in with SSO. Choose "Sign in with SSO".':
    'تتطلب شركتك تسجيل الدخول الموحّد. اختر «تسجيل الدخول عبر SSO».',
  'Your card was declined.': 'رُفضت بطاقتك.',
  'Your wallet balance does not cover this budget and the Zeyoo fee. Add funds or pay by card.':
    'رصيد محفظتك لا يغطي هذه الميزانية ورسوم زيو. أضف رصيداً أو ادفع بالبطاقة.',
};
