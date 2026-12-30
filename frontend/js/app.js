const SUPABASE_URL = "https://xhylsqklstulpyjffeod.supabase.co";
const SUPABASE_KEY = "sb_publishable_0JULiVNL3jNJ6zJi6i7DgQ_3iieOtEL";
const SITE_URL = "https://diluka-ui.github.io/PROJECT-ATLAS/";
const API_URL = "https://project-atlas-wniz.onrender.com";
const BUCKET = "vault-files";
const MAX_FILE = 5 * 1024 * 1024;

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);

// ---------- Translations ----------
const I18N = {
  en: {
    aiSummarize: "Summarize notes with AI",
    aiWarning: "Your notes will be decrypted and sent to Google Gemini to create the summary. Only do this if you are comfortable with that.",
    aiConfirm: "Send your notes to Google Gemini for summarizing?",
    aiWorking: "Contacting AI server (it may take up to a minute to wake up)...",
    aiNoNotes: "No notes to summarize.",
    aiFailed: "AI request failed: ",
    appTagline: "Your secure digital ecosystem",
    login: "Login",
    register: "Register",
    email: "Email",
    password: "Password",
    passwordMin: "Password (min 8)",
    fullName: "Full name",
    createAccount: "Create account",

    verifyEmail: "Verify your email",
    otpInstruction: "Enter the 6-digit code sent to your email address.",
    otpCode: "6-digit verification code",
    verifyCode: "Verify code",
    resendCode: "Resend code",
    resendWait: "Resend code in {n}s",
    backToRegister: "Back to registration",
    otpSent: "Verification code sent. Check your email.",
    otpVerified: "Email verified. You can now log in.",
    otpInvalid: "Enter the 6-digit code.",
    otpResent: "A new verification code has been sent.",
    otpExpired: "The code may have expired. Request a new code.",
    otpPending: "Please verify your email before logging in.",

    welcomeBack: "Welcome back,",
    vault: "Vault",
    notes: "Notes",
    files: "Files",
    locked: "Locked",
    unlocked: "Unlocked",
    homeInfo: "Your notes and files are encrypted on this device. Only you hold the vault password.",
    openNotes: "Open Notes",
    home: "Home",
    profile: "Profile",
    vaultPassword: "Vault password",
    unlockVault: "Unlock vault",
    createVault: "Create vault",
    vaultEnter: "Enter your vault password.",
    vaultCreateMsg: "Create a vault password (min 8). If you forget it, your data cannot be recovered.",
    vaultUnsupported: "This browser does not support secure device storage.",
    lockVault: "Lock vault",
    noteTitle: "Title (optional)",
    noteText: "Private note (encrypted on this device)",
    saveNote: "Save note",
    updateNote: "Update note",
    cancel: "Cancel",
    search: "Search notes...",
    noNotes: "No notes yet.",
    noMatch: "No matching notes.",
    pin: "Pin",
    unpin: "Unpin",
    edit: "Edit",
    delete: "Delete",
    backupTitle: "Optional encrypted cloud backup",
    backupNotes: "Backup notes to cloud",
    restoreNotes: "Restore notes from cloud",
    restorePass: "Vault password used for the backup",
    addFile: "Add encrypted file",
    fileHint: "Max 5 MB per file. Encrypted on this device before saving.",
    unlockFirst: "Unlock your vault in the Notes tab first.",
    goNotes: "Go to Notes",
    noFiles: "No files yet.",
    download: "Download",
    backupFiles: "Backup files to cloud",
    restoreFiles: "Restore files from cloud",
    settings: "Settings",
    lightMode: "Light mode",
    darkMode: "Dark mode",
    saveName: "Save name",
    logout: "Logout",
    creating: "Creating account...",
    accountCreated: "Account created.",
    loggingIn: "Logging in...",
    nameEmpty: "Name cannot be empty.",
    saving: "Saving...",
    nameUpdated: "Name updated.",
    couldNotSave: "Could not save: ",
    vaultPassShort: "Vault password must be at least 8 characters.",
    noteUpdated: "Note updated.",
    backingUp: "Backing up...",
    backupSaved: "Backup saved (encrypted).",
    backupFailed: "Backup failed: ",
    enterBackupPass: "Enter the vault password used for the backup.",
    restoring: "Restoring...",
    noBackup: "No backup found.",
    restored: "Restored. New notes added: {n}",
    restoreFailed: "Restore failed: ",
    fileTooBig: "File is larger than 5 MB: ",
    fileAdded: "File encrypted and saved.",
    filesBackingUp: "Backing up files...",
    filesBackedUp: "Files backed up: {n}",
    filesRestored: "Files restored: {n}",
    noFilesLocal: "No files to back up.",
    wrongVault: "Wrong vault password.",
    wrongBackupPass: "Wrong password for this backup.",
    deleteConfirm: "Delete this item?",

    forgotPassword: "Forgot password?",
    resetTitle: "Reset password",
    resetInstruction: "Enter your account email. We will send a 6-digit code.",
    sendResetCode: "Send code",
    sendingCode: "Sending code...",
    resetCodeSent: "If this email has an account, a code has been sent.",
    resetCodeInstruction: "Enter the 6-digit code and your new password.",
    newPassword: "New password (min 8)",
    setNewPassword: "Set new password",
    passwordShort: "Password must be at least 8 characters.",
    passwordUpdated: "Password updated. Please log in.",
    backToLogin: "Back to login",

    exportTitle: "Export notes to a file (not encrypted)",
    exportTxt: "Export as text",
    exportJson: "Export as JSON",
    exportConfirm: "The exported file is NOT encrypted. Anyone who gets it can read your notes. Keep it somewhere safe. Continue?",
    exportNone: "No notes to export.",
    exportDone: "Notes exported.",

    changePassword: "Change account password",
    changePasswordHint: "This is your login password, not your vault password.",
    currentPassword: "Current password",
    updatePassword: "Update password",
    wrongCurrentPassword: "Current password is incorrect.",
    passwordSame: "New password must be different from the current one.",
    passwordChanged: "Password changed.",

    controlCenter: "Control Center",
    ccPlan: "Plan",
    storageFull: "Your cloud storage limit is reached.",
    upgrade: "Upgrade",
    reqPlan: "Request plan", reqNote: "Note / payment reference (optional)", reqSend: "Send request", reqMine: "My plan requests", reqAdmin: "Admin: pending requests", reqCancel: "Cancel request", reqOk: "Approve", reqNo: "Reject", reqSure: "Confirm: {a} for {e}?", reqDone: "Done", reqDup: "You already have a pending request.", reqUntil: "Valid until", st_pending: "Pending", st_approved: "Approved", st_rejected: "Rejected", st_cancelled: "Cancelled",
    passwords: "Passwords", pwTitle: "Title (e.g. Gmail)", pwUser: "Username / email", pwPass: "Password", pwUrl: "Website (optional)", pwNote: "Note (optional)",
    pwGenerate: "Generate strong password", pwLen: "Length", pwSave: "Save entry", pwUpdate: "Update entry", pwShow: "Show", pwHide: "Hide", pwCopy: "Copy password",
    pwCopied: "Copied. The clipboard is cleared after 30 seconds.", pwCopyFail: "Could not copy.", pwNone: "No saved passwords yet.", pwSearch: "Search passwords",
    pwHint: "Saved on this device, encrypted with your vault password. Turn on Backup Vault (Home > Apps) to keep an encrypted cloud copy.",
    pwDelConfirm: "Delete this entry?", pwNeedTitle: "Enter a title.", pwNeedPass: "Enter a password.", pwNoType: "Choose at least one character type.",
    pwS0: "Very weak", pwS1: "Weak", pwS2: "Fair", pwS3: "Good", pwS4: "Strong",
    searchAll: "Search notes, files, passwords and contacts", searchLocked: "Unlock the vault to search.", searchNone: "No results.",
    notifTitle: "Notifications", notifNone: "No notifications.", notifMarkAll: "Mark all as read", notifDeleteAll: "Delete all", notifDeleteConfirm: "Delete all notifications?",
    n_request_new: "New plan request: {email} wants {plan}.", n_request_approved: "Your {plan} plan was approved. Valid until {expires}.",
    n_request_rejected: "Your {plan} plan request was rejected.", n_plan_ended: "Your {plan} plan has ended. You are back on Free.",
    n_plan_expiring: "Your {plan} plan ends on {expires}.", n_new_device: "A new device signed in: {label}",
    coTitle: "Upgrade to {plan}: LKR {price} every {n} month(s)",
    coFirst: "First name",
    coLast: "Last name",
    coPhone: "Phone (e.g. 0771234567)",
    coAddress: "Address",
    coCity: "City",
    coNote: "You will be sent to PayHere to pay by card. Your card details never reach PROJECT-ATLAS. The plan is renewed automatically each period.",
    coPay: "Continue to PayHere",
    coWorking: "Preparing payment...",
    billFailed: "Could not start the payment: ",
    billReturn: "Back from PayHere. Your plan updates once the payment is confirmed (up to a minute).",
    billCancelled: "Payment cancelled.",
    billTitle: "Usage and billing", billAi: "AI used this month", billStorage: "Cloud files used",
    billPrice: "Plan price", billNone: "No payment has been taken yet.",
    planTitle: "Plans", planFree: "Free", planMonths: "{n} month(s)", planStorage: "Cloud storage",
    planAi: "AI counts", planUnlimited: "Unlimited (fair use)", planSecurity: "Security",
    planE2ee: "E2EE (planned)", planCurrent: "Current plan", planError: "Plans could not be loaded.",
    planNote: "Pay manually, then send a plan request. An admin approves it. E2EE is not yet.",
    ccEmailStatus: "Email",
    ccVerified: "Verified",
    ccNotVerified: "Not verified",
    ccMemberSince: "Member since",
    ccLastSignIn: "Last sign-in",
    ccVault: "Vault",
    devices: "Devices that signed in",
    thisDevice: "This device",
    noDevices: "No devices recorded yet.",
    devicesHint: "Devices that sign in are listed here. New devices also appear in Notifications. A removed device appears again if it signs in later.",
    removeDevice: "Remove device",
    removeDeviceConfirm: "Remove this device from the list?",
    deviceRemoved: "Device removed.",
    lastSeen: "Last seen",

    vaultPwTitle: "Change vault password",
    vaultPwHint: "Re-encrypts all notes and files on this device. Unlock the vault first. Cloud backups made earlier still need the OLD password, so make a new backup afterwards.",
    currentVaultPassword: "Current vault password",
    newVaultPassword: "New vault password (min 8)",
    changeVaultPassword: "Change vault password",
    vaultPwConfirm: "Re-encrypt all notes and files with the new vault password? If you forget it, your data cannot be recovered.",
    vaultPwSame: "New vault password must be different.",
    vaultPwWorking: "Re-encrypting your data...",
    vaultPwChanged: "Vault password changed. Make a new cloud backup: older backups still need the old password.",
    vaultPwSkipped: " Items that could not be read were left unchanged: {n}",
  },

  si: {
    aiSummarize: "AI මගින් සටහන් සාරාංශ කරන්න",
    aiWarning: "ඔබේ සටහන් විසංකේතනය කර සාරාංශය සෑදීමට Google Gemini වෙත යවනු ලැබේ. ඒ ගැන ඔබ සතුටු නම් පමණක් මෙය කරන්න.",
    aiConfirm: "සාරාංශ කිරීමට ඔබේ සටහන් Google Gemini වෙත යවන්නද?",
    aiWorking: "AI සේවාදායකය අමතමින්...",
    aiNoNotes: "සාරාංශ කිරීමට සටහන් නැත.",
    aiFailed: "AI ඉල්ලීම අසාර්ථකයි: ",
    appTagline: "ඔබේ ආරක්ෂිත ඩිජිටල් පද්ධතිය",
    login: "ඇතුල් වන්න",
    register: "ලියාපදිංචි වන්න",
    email: "ඊමේල්",
    password: "මුරපදය",
    passwordMin: "මුරපදය (අවම 8)",
    fullName: "සම්පූර්ණ නම",
    createAccount: "ගිණුම සාදන්න",

    verifyEmail: "ඔබේ ඊමේල් ලිපිනය තහවුරු කරන්න",
    otpInstruction: "ඔබේ ඊමේල් ලිපිනයට එවූ ඉලක්කම් 6ක කේතය ඇතුළත් කරන්න.",
    otpCode: "ඉලක්කම් 6ක කේතය",
    verifyCode: "කේතය තහවුරු කරන්න",
    resendCode: "කේතය නැවත යවන්න",
    resendWait: "තත්පර {n}කින් නැවත යවන්න",
    backToRegister: "ලියාපදිංචියට ආපසු",
    otpSent: "තහවුරු කිරීමේ කේතය යැව්වා. ඊමේල් පරීක්ෂා කරන්න.",
    otpVerified: "ඊමේල් ලිපිනය තහවුරු කළා. දැන් ඇතුල් විය හැකියි.",
    otpInvalid: "ඉලක්කම් 6ක කේතය ඇතුළත් කරන්න.",
    otpResent: "නව තහවුරු කිරීමේ කේතයක් යැව්වා.",
    otpExpired: "කේතය කල් ඉකුත් වී තිබිය හැකියි. නව කේතයක් ඉල්ලන්න.",
    otpPending: "ඇතුල් වීමට පෙර ඊමේල් ලිපිනය තහවුරු කරන්න.",

    welcomeBack: "නැවත සාදරයෙන් පිළිගනිමු,",
    vault: "ගබඩාව",
    notes: "සටහන්",
    files: "ගොනු",
    locked: "අගුළු දමා ඇත",
    unlocked: "විවෘතයි",
    homeInfo: "ඔබේ සටහන් සහ ගොනු මෙම උපාංගයේම සංකේතනය කර ඇත. ගබඩා මුරපදය ඇත්තේ ඔබ සතුව පමණි.",
    openNotes: "සටහන් විවෘත කරන්න",
    home: "මුල් පිටුව",
    profile: "පැතිකඩ",
    vaultPassword: "ගබඩා මුරපදය",
    unlockVault: "ගබඩාව විවෘත කරන්න",
    createVault: "ගබඩාව සාදන්න",
    vaultEnter: "ඔබේ ගබඩා මුරපදය ඇතුළත් කරන්න.",
    vaultCreateMsg: "ගබඩා මුරපදයක් සාදන්න (අවම 8). එය අමතක වුවහොත් දත්ත ප්‍රතිසාධනය කළ නොහැක.",
    vaultUnsupported: "මෙම බ්‍රවුසරය ආරක්ෂිත උපාංග ගබඩාවට සහාය නොදක්වයි.",
    lockVault: "ගබඩාව අගුළු දමන්න",
    noteTitle: "මාතෘකාව (විකල්ප)",
    noteText: "පෞද්ගලික සටහන",
    saveNote: "සටහන සුරකින්න",
    updateNote: "සටහන යාවත්කාලීන කරන්න",
    cancel: "අවලංගු කරන්න",
    search: "සටහන් සොයන්න...",
    noNotes: "තවම සටහන් නැත.",
    noMatch: "ගැලපෙන සටහන් නැත.",
    pin: "ඇමිණීම",
    unpin: "ඇමිණීම ඉවත් කරන්න",
    edit: "සංස්කරණය",
    delete: "මකන්න",
    backupTitle: "විකල්ප සංකේතිත වලාකුළු උපස්ථය",
    backupNotes: "සටහන් වලාකුළට උපස්ථ කරන්න",
    restoreNotes: "වලාකුළෙන් සටහන් ප්‍රතිසාධනය",
    restorePass: "උපස්ථයට භාවිත කළ ගබඩා මුරපදය",
    addFile: "සංකේතිත ගොනුවක් එක් කරන්න",
    fileHint: "ගොනුවකට උපරිම 5 MB.",
    unlockFirst: "පළමුව සටහන් ටැබයේ ගබඩාව විවෘත කරන්න.",
    goNotes: "සටහන් වෙත යන්න",
    noFiles: "තවම ගොනු නැත.",
    download: "බාගන්න",
    backupFiles: "ගොනු වලාකුළට උපස්ථ කරන්න",
    restoreFiles: "වලාකුළෙන් ගොනු ප්‍රතිසාධනය",
    settings: "සැකසුම්",
    lightMode: "ලා තේමාව",
    darkMode: "අඳුරු තේමාව",
    saveName: "නම සුරකින්න",
    logout: "ඉවත් වන්න",
    creating: "ගිණුම සාදමින්...",
    accountCreated: "ගිණුම සාදා ඇත.",
    loggingIn: "ඇතුල් වෙමින්...",
    nameEmpty: "නම හිස් විය නොහැක.",
    saving: "සුරකිමින්...",
    nameUpdated: "නම යාවත්කාලීන කළා.",
    couldNotSave: "සුරැකීමට නොහැකි විය: ",
    vaultPassShort: "ගබඩා මුරපදය අවම අකුරු 8ක් විය යුතුය.",
    noteUpdated: "සටහන යාවත්කාලීන කළා.",
    backingUp: "උපස්ථ කරමින්...",
    backupSaved: "උපස්ථය සුරැකිණි.",
    backupFailed: "උපස්ථය අසාර්ථකයි: ",
    enterBackupPass: "උපස්ථයට භාවිත කළ ගබඩා මුරපදය ඇතුළත් කරන්න.",
    restoring: "ප්‍රතිසාධනය කරමින්...",
    noBackup: "උපස්ථයක් හමු නොවීය.",
    restored: "ප්‍රතිසාධනය කළා. එක් කළ සටහන්: {n}",
    restoreFailed: "ප්‍රතිසාධනය අසාර්ථකයි: ",
    fileTooBig: "ගොනුව 5 MB ට වැඩියි: ",
    fileAdded: "ගොනුව සංකේතනය කර සුරැකිණි.",
    filesBackingUp: "ගොනු උපස්ථ කරමින්...",
    filesBackedUp: "උපස්ථ කළ ගොනු: {n}",
    filesRestored: "ප්‍රතිසාධනය කළ ගොනු: {n}",
    noFilesLocal: "උපස්ථ කිරීමට ගොනු නැත.",
    wrongVault: "ගබඩා මුරපදය වැරදියි.",
    wrongBackupPass: "මෙම උපස්ථයට මුරපදය වැරදියි.",
    deleteConfirm: "මෙය මකන්නද?",

    forgotPassword: "මුරපදය අමතකද?",
    resetTitle: "මුරපදය යළි සකසන්න",
    resetInstruction: "ඔබේ ගිණුමේ ඊමේල් ලිපිනය ඇතුළත් කරන්න. ඉලක්කම් 6ක කේතයක් එවනු ඇත.",
    sendResetCode: "කේතය යවන්න",
    sendingCode: "කේතය යවමින්...",
    resetCodeSent: "මෙම ඊමේල් ලිපිනයට ගිණුමක් තිබේ නම් කේතයක් යැව්වා.",
    resetCodeInstruction: "ඉලක්කම් 6ක කේතය සහ ඔබේ නව මුරපදය ඇතුළත් කරන්න.",
    newPassword: "නව මුරපදය (අවම 8)",
    setNewPassword: "නව මුරපදය සකසන්න",
    passwordShort: "මුරපදය අවම අකුරු 8ක් විය යුතුය.",
    passwordUpdated: "මුරපදය යාවත්කාලීන කළා. දැන් ඇතුල් වන්න.",
    backToLogin: "ඇතුල් වීමට ආපසු",

    exportTitle: "සටහන් ගොනුවකට ගන්න (සංකේතනය නොකළ)",
    exportTxt: "පෙළ ලෙස ගන්න",
    exportJson: "JSON ලෙස ගන්න",
    exportConfirm: "අපනයනය කළ ගොනුව සංකේතනය කර නැත. එය ලබාගන්නා ඕනෑම කෙනෙකුට ඔබේ සටහන් කියවිය හැක. ආරක්ෂිත තැනක තබන්න. ඉදිරියට යන්නද?",
    exportNone: "අපනයනය කිරීමට සටහන් නැත.",
    exportDone: "සටහන් අපනයනය කළා.",

    changePassword: "ගිණුම් මුරපදය වෙනස් කරන්න",
    changePasswordHint: "මෙය ඔබේ ඇතුල් වීමේ මුරපදයයි, ගබඩා (vault) මුරපදය නොවේ.",
    currentPassword: "වත්මන් මුරපදය",
    updatePassword: "මුරපදය යාවත්කාලීන කරන්න",
    wrongCurrentPassword: "වත්මන් මුරපදය වැරදියි.",
    passwordSame: "නව මුරපදය වත්මන් මුරපදයට වඩා වෙනස් විය යුතුය.",
    passwordChanged: "මුරපදය වෙනස් කළා.",

    controlCenter: "පාලන මධ්‍යස්ථානය",
    ccPlan: "සැලසුම",
    storageFull: "ඔබගේ cloud ගබඩා සීමාව පිරී ඇත.",
    upgrade: "උසස් කරන්න",
    reqPlan: "Plan එක ඉල්ලන්න", reqNote: "සටහන / ගෙවීම් reference (අවශ්‍ය නම්)", reqSend: "ඉල්ලීම යවන්න", reqMine: "මගේ plan ඉල්ලීම්", reqAdmin: "Admin: බලාපොරොත්තු ඉල්ලීම්", reqCancel: "ඉල්ලීම අවලංගු කරන්න", reqOk: "අනුමත කරන්න", reqNo: "ප්‍රතික්ෂේප කරන්න", reqSure: "තහවුරු කරන්න: {e} — {a}?", reqDone: "හරි", reqDup: "බලාපොරොත්තු ඉල්ලීමක් දැනටමත් තියෙනවා.", reqUntil: "වලංගු දිනය", st_pending: "බලාපොරොත්තුවෙන්", st_approved: "අනුමතයි", st_rejected: "ප්‍රතික්ෂේපයි", st_cancelled: "අවලංගුයි",
    passwords: "මුරපද", pwTitle: "මාතෘකාව (උදා: Gmail)", pwUser: "පරිශීලක නාමය / ඊමේල්", pwPass: "මුරපදය", pwUrl: "වෙබ් අඩවිය (අවශ්‍ය නම්)", pwNote: "සටහන (අවශ්‍ය නම්)",
    pwGenerate: "ශක්තිමත් මුරපදයක් සාදන්න", pwLen: "දිග", pwSave: "සුරකින්න", pwUpdate: "යාවත්කාලීන කරන්න", pwShow: "පෙන්වන්න", pwHide: "සඟවන්න", pwCopy: "මුරපදය පිටපත් කරන්න",
    pwCopied: "පිටපත් කළා. තත්පර 30කින් clipboard එක හිස් වේ.", pwCopyFail: "පිටපත් කළ නොහැකි විය.", pwNone: "සුරකින ලද මුරපද තාම නැත.", pwSearch: "මුරපද සොයන්න",
    pwHint: "මෙම උපාංගයේ සුරකින අතර vault මුරපදයෙන් සංකේතනය කෙරේ. සංකේතිත cloud පිටපතක් තබාගැනීමට Backup Vault (මුල් පිටුව > යෙදුම්) සක්‍රිය කරන්න.",
    pwDelConfirm: "මෙම සටහන මකන්නද?", pwNeedTitle: "මාතෘකාවක් ඇතුළත් කරන්න.", pwNeedPass: "මුරපදයක් ඇතුළත් කරන්න.", pwNoType: "අක්ෂර වර්ගයක් අවම වශයෙන් එකක් තෝරන්න.",
    pwS0: "ඉතා දුර්වල", pwS1: "දුර්වල", pwS2: "මධ්‍යම", pwS3: "හොඳයි", pwS4: "ශක්තිමත්",
    searchAll: "සටහන්, ගොනු, මුරපද, සම්බන්ධතා සොයන්න", searchLocked: "සෙවීමට vault එක අගුළු හරින්න.", searchNone: "ප්‍රතිඵල නැත.",
    notifTitle: "දැනුම්දීම්", notifNone: "දැනුම්දීම් නැත.", notifMarkAll: "සියල්ල කියවූ ලෙස සලකුණු කරන්න", notifDeleteAll: "සියල්ල මකන්න", notifDeleteConfirm: "සියලු දැනුම්දීම් මකන්නද?",
    n_request_new: "නව plan ඉල්ලීමක්: {email} ට {plan} ඕනි.", n_request_approved: "ඔබේ {plan} plan එක අනුමත විය. {expires} දක්වා වලංගුයි.",
    n_request_rejected: "ඔබේ {plan} plan ඉල්ලීම ප්‍රතික්ෂේප විය.", n_plan_ended: "ඔබේ {plan} plan එක අවසන් විය. දැන් Free plan එකේ ඇත.",
    n_plan_expiring: "ඔබේ {plan} plan එක {expires} දින අවසන් වේ.", n_new_device: "අලුත් උපාංගයකින් ඇතුල් විය: {label}",
    coTitle: "{plan} සඳහා උසස් කිරීම: මාස {n}කට රු. {price}",
    coFirst: "මුල් නම",
    coLast: "අවසන් නම",
    coPhone: "දුරකථනය (උදා: 0771234567)",
    coAddress: "ලිපිනය",
    coCity: "නගරය",
    coNote: "කාඩ්පතෙන් ගෙවීමට ඔබව PayHere වෙත යොමු කෙරේ. ඔබේ කාඩ්පත් තොරතුරු කිසිදා PROJECT-ATLAS වෙත නොපැමිණේ. සැලසුම සෑම කාලයකටම ස්වයංක්‍රීයව අලුත් වේ.",
    coPay: "PayHere වෙත ඉදිරියට",
    coWorking: "ගෙවීම සූදානම් කරමින්...",
    billFailed: "ගෙවීම අරඹන්න නොහැකි විය: ",
    billReturn: "PayHere වෙතින් ආපසු ආවා. ගෙවීම තහවුරු වූ පසු ඔබේ සැලසුම යාවත්කාලීන වේ (තත්පර 60ක් පමණ).",
    billCancelled: "ගෙවීම අවලංගු කළා.",
    billTitle: "භාවිතය සහ බිල්පත්", billAi: "මේ මාසයේ AI භාවිතය", billStorage: "Cloud files භාවිතය",
    billPrice: "සැලසුමේ මිල", billNone: "තවම කිසිදු ගෙවීමක් අය කර නැත.",
    planTitle: "සැලසුම්", planFree: "නොමිලේ", planMonths: "මාස {n}", planStorage: "Cloud ගබඩාව",
    planAi: "AI වාර ගණන", planUnlimited: "සීමා රහිත (සාධාරණ භාවිතය)", planSecurity: "ආරක්ෂාව",
    planE2ee: "E2EE (ඉදිරියට)", planCurrent: "දැනට පවතින සැලසුම", planError: "සැලසුම් පූරණය කළ නොහැකි විය.",
    planNote: "අතින් ගෙවා plan ඉල්ලීමක් යවන්න. Admin අනුමත කරයි. E2EE තාම නැත.",
    ccEmailStatus: "ඊමේල්",
    ccVerified: "තහවුරු කර ඇත",
    ccNotVerified: "තහවුරු කර නැත",
    ccMemberSince: "සාමාජිකත්වය ආරම්භය",
    ccLastSignIn: "අවසන් ඇතුල් වීම",
    ccVault: "ගබඩාව",
    devices: "ඇතුල් වූ උපාංග",
    thisDevice: "මෙම උපාංගය",
    noDevices: "තවම උපාංග සටහන් වී නැත.",
    devicesHint: "ඇතුල් වන උපාංග මෙහි පෙන්වයි. අලුත් උපාංග දැනුම්දීම් වලත් පෙන්වයි. ඉවත් කළ උපාංගයක් නැවත ඇතුල් වුවහොත් යළි පෙන්වයි.",
    removeDevice: "උපාංගය ඉවත් කරන්න",
    removeDeviceConfirm: "මෙම උපාංගය ලැයිස්තුවෙන් ඉවත් කරන්නද?",
    deviceRemoved: "උපාංගය ඉවත් කළා.",
    lastSeen: "අවසන් වරට",

    vaultPwTitle: "ගබඩා මුරපදය වෙනස් කරන්න",
    vaultPwHint: "මෙම උපාංගයේ සියලු සටහන් සහ ගොනු නැවත සංකේතනය කරයි. පළමුව ගබඩාව විවෘත කරන්න. කලින් කළ වලාකුළු උපස්ථ සඳහා තවමත් පරණ මුරපදය අවශ්‍යයි, ඒ නිසා පසුව අලුත් උපස්ථයක් කරන්න.",
    currentVaultPassword: "වත්මන් ගබඩා මුරපදය",
    newVaultPassword: "නව ගබඩා මුරපදය (අවම 8)",
    changeVaultPassword: "ගබඩා මුරපදය වෙනස් කරන්න",
    vaultPwConfirm: "සියලු සටහන් සහ ගොනු නව ගබඩා මුරපදයෙන් නැවත සංකේතනය කරන්නද? එය අමතක වුවහොත් දත්ත ප්‍රතිසාධනය කළ නොහැක.",
    vaultPwSame: "නව ගබඩා මුරපදය වෙනස් විය යුතුය.",
    vaultPwWorking: "ඔබේ දත්ත නැවත සංකේතනය කරමින්...",
    vaultPwChanged: "ගබඩා මුරපදය වෙනස් කළා. අලුත් වලාකුළු උපස්ථයක් කරන්න: පරණ උපස්ථවලට තවමත් පරණ මුරපදය අවශ්‍යයි.",
    vaultPwSkipped: " කියවිය නොහැකි වූ අයිතම නොවෙනස්ව තබා ඇත: {n}",
  },
};

// ---------- State ----------
let lang = "en";
let theme = "dark";
let currentUser = null;
let noticeTimer = null;
let editingId = null;
let notesCache = [];
const counts = { notes: null, files: null };

function load(k) {
  try { return localStorage.getItem(k); }
  catch (e) { return null; }
}

function store(k, v) {
  try { localStorage.setItem(k, v); }
  catch (e) {}
}

function t(key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  if (vars) {
    Object.keys(vars).forEach((k) => {
      s = s.replace("{" + k + "}", vars[k]);
    });
  }
  return s;
}

function errText(e) {
  const m = (e && e.message) || String(e);
  if (m === "Wrong vault password") return t("wrongVault");
  if (m === "Wrong password for this backup") return t("wrongBackupPass");
  return m;
}

function notice(msg) {
  $("notice").textContent = msg || "";
  clearTimeout(noticeTimer);
  if (msg) {
    noticeTimer = setTimeout(() => {
      $("notice").textContent = "";
    }, 5000);
  }
}

// ---------- Theme & language ----------
function updateToolLabels() {
  document.querySelectorAll('[data-action="theme"]').forEach((b) => {
    b.textContent = theme === "dark" ? t("lightMode") : t("darkMode");
  });

  document.querySelectorAll('[data-action="lang"]').forEach((b) => {
    b.textContent = lang === "en" ? "සිංහල" : "English";
  });
}

function applyTheme(th) {
  theme = th;
  document.documentElement.setAttribute("data-theme", th);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", th === "dark" ? "#0a0a0a" : "#faf6ea");
  }

  store("atlas-theme", th);
  updateToolLabels();
}

function applyI18n() {
  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });

  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });

  updateToolLabels();

  if ($("otp-view") && !$("otp-view").classList.contains("hidden")) {
    $("resend-otp-btn").textContent = resendSeconds > 0
      ? t("resendWait", { n: resendSeconds })
      : t("resendCode");
  }

  if ($("reset-view") && !$("reset-view").classList.contains("hidden")) {
    $("reset-resend-btn").textContent = resetSeconds > 0
      ? t("resendWait", { n: resetSeconds })
      : t("resendCode");
  }

  setNoteFormMode();
  setPwFormMode();
  updatePwMeter();
  updateHome();
  renderControlCenter();
  renderNotifications();
  rerenderApps();
}

document.querySelectorAll('[data-action="theme"]').forEach((b) => {
  b.addEventListener("click", () => {
    applyTheme(theme === "dark" ? "light" : "dark");
  });
});

document.querySelectorAll('[data-action="lang"]').forEach((b) => {
  b.addEventListener("click", async () => {
    lang = lang === "en" ? "si" : "en";
    store("atlas-lang", lang);
    applyI18n();
    if (currentUser) await refreshVaultUI();
  });
});

// ---------- Auth & OTP ----------
let pendingOtpEmail = "";
let resendTimer = null;
let resendSeconds = 0;

function showOtpView(email) {
  pendingOtpEmail = email;
  $("otp-email").textContent = email;

  $("login-form").classList.add("hidden");
  $("register-form").classList.add("hidden");
  document.querySelector(".tabs").classList.add("hidden");

  $("otp-view").classList.remove("hidden");
  $("otp-code").value = "";
  $("otp-code").focus();

  startResendTimer(60);
}

function hideOtpView() {
  $("otp-view").classList.add("hidden");
  $("login-form").classList.add("hidden");
  $("register-form").classList.remove("hidden");
  document.querySelector(".tabs").classList.remove("hidden");

  document.querySelectorAll(".tab[data-tab]").forEach((x) => {
    x.classList.toggle("active", x.dataset.tab === "register");
  });

  clearInterval(resendTimer);
  resendTimer = null;
  resendSeconds = 0;
}

function startResendTimer(seconds) {
  clearInterval(resendTimer);

  resendSeconds = seconds;
  const button = $("resend-otp-btn");

  button.disabled = true;
  button.textContent = t("resendWait", { n: resendSeconds });

  resendTimer = setInterval(() => {
    resendSeconds--;

    if (resendSeconds <= 0) {
      clearInterval(resendTimer);
      resendTimer = null;
      button.disabled = false;
      button.textContent = t("resendCode");
      return;
    }

    button.textContent = t("resendWait", { n: resendSeconds });
  }, 1000);
}

document.querySelectorAll(".tab[data-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab[data-tab]").forEach((x) => {
      x.classList.remove("active");
    });

    tab.classList.add("active");

    const isLogin = tab.dataset.tab === "login";

    $("login-form").classList.toggle("hidden", !isLogin);
    $("register-form").classList.toggle("hidden", isLogin);
    $("otp-view").classList.add("hidden");

    notice("");
  });
});

// Register
$("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = $("reg-name").value.trim();
  const email = $("reg-email").value.trim();
  const password = $("reg-password").value;

  if (!name) return notice(t("nameEmpty"));

  notice(t("creating"));

  const button = e.submitter || e.target.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  try {
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: SITE_URL,
      },
    });

    if (error) throw error;

    if (data.user && !data.session) {
      showOtpView(email);
      notice(t("otpSent"));
    } else if (data.session) {
      notice(t("accountCreated"));
      e.target.reset();
    } else {
      showOtpView(email);
      notice(t("otpSent"));
    }
  } catch (error) {
    notice(error.message || String(error));
  } finally {
    if (button) button.disabled = false;
  }
});

// Verify OTP
$("otp-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const token = $("otp-code").value.trim();

  if (!/^\d{6}$/.test(token)) {
    return notice(t("otpInvalid"));
  }

  const button = $("verify-otp-btn");
  button.disabled = true;

  notice(t("loggingIn"));

  try {
    const { data: otpData, error } = await sb.auth.verifyOtp({
      email: pendingOtpEmail,
      token,
      type: "signup",
    });

    if (error) throw error;

    clearInterval(resendTimer);
    resendTimer = null;

    // verifyOtp already signed the user in: onAuthStateChange opens the app.
    if (otpData && otpData.session) {
      $("otp-view").classList.add("hidden");
      $("login-form").classList.remove("hidden");
      $("register-form").classList.add("hidden");
      document.querySelector(".tabs").classList.remove("hidden");
      document.querySelectorAll(".tab[data-tab]").forEach((x) => {
        x.classList.toggle("active", x.dataset.tab === "login");
      });
      $("register-form").reset();
      pendingOtpEmail = "";
      notice("");
      return;
    }

    $("otp-view").classList.add("hidden");
    $("login-form").classList.remove("hidden");
    $("register-form").classList.add("hidden");
    document.querySelector(".tabs").classList.remove("hidden");

    document.querySelectorAll(".tab[data-tab]").forEach((x) => {
      x.classList.toggle("active", x.dataset.tab === "login");
    });

    $("login-email").value = pendingOtpEmail;
    $("login-password").value = "";

    $("register-form").reset();
    pendingOtpEmail = "";

    notice(t("otpVerified"));

  } catch (error) {
    const message = error.message || String(error);

    notice(/expired|invalid|otp/i.test(message)
      ? t("otpExpired")
      : message);

  } finally {
    button.disabled = false;
  }
});

// Resend OTP
$("resend-otp-btn").addEventListener("click", async () => {
  if (!pendingOtpEmail) return;

  const button = $("resend-otp-btn");
  button.disabled = true;

  notice(t("creating"));

  try {
    const { error } = await sb.auth.resend({
      type: "signup",
      email: pendingOtpEmail,
      options: {
        emailRedirectTo: SITE_URL,
      },
    });

    if (error) throw error;

    startResendTimer(60);
    notice(t("otpResent"));

  } catch (error) {
    button.disabled = false;
    button.textContent = t("resendCode");
    notice(error.message || String(error));
  }
});

// Back to registration
$("back-register-btn").addEventListener("click", () => {
  hideOtpView();
  notice("");
});

// ---------- Password reset (email code) ----------
// While the reset is in progress the recovery code signs the user in, so
// onAuthStateChange must not open the app until the new password is saved.
let recoveryActive = false;
let recoveryVerified = false;
let resetEmail = "";
let resetTimer = null;
let resetSeconds = 0;

function stopResetTimer() {
  clearInterval(resetTimer);
  resetTimer = null;
  resetSeconds = 0;
}

function startResetTimer(seconds) {
  stopResetTimer();

  resetSeconds = seconds;
  const button = $("reset-resend-btn");

  button.disabled = true;
  button.textContent = t("resendWait", { n: resetSeconds });

  resetTimer = setInterval(() => {
    resetSeconds--;

    if (resetSeconds <= 0) {
      stopResetTimer();
      button.disabled = false;
      button.textContent = t("resendCode");
      return;
    }

    button.textContent = t("resendWait", { n: resetSeconds });
  }, 1000);
}

function showResetView() {
  $("login-form").classList.add("hidden");
  $("register-form").classList.add("hidden");
  $("otp-view").classList.add("hidden");
  document.querySelector(".tabs").classList.add("hidden");

  $("reset-email").value = $("login-email").value.trim();
  $("reset-email-form").classList.remove("hidden");
  $("reset-code-form").classList.add("hidden");
  $("reset-view").classList.remove("hidden");

  notice("");
}

function hideResetView() {
  stopResetTimer();

  $("reset-view").classList.add("hidden");
  $("reset-code-form").reset();
  $("reset-code-form").classList.add("hidden");
  $("reset-email-form").classList.remove("hidden");

  $("login-form").classList.remove("hidden");
  $("register-form").classList.add("hidden");
  document.querySelector(".tabs").classList.remove("hidden");

  document.querySelectorAll(".tab[data-tab]").forEach((x) => {
    x.classList.toggle("active", x.dataset.tab === "login");
  });

  notice("");
}

async function sendResetCode(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: SITE_URL,
  });

  if (error) throw error;

  resetEmail = email;
  $("reset-email-shown").textContent = email;
  $("reset-email-form").classList.add("hidden");
  $("reset-code-form").classList.remove("hidden");
  $("reset-code").focus();

  startResetTimer(60);
  notice(t("resetCodeSent"));
}

$("forgot-btn").addEventListener("click", showResetView);

$("reset-email-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = $("reset-email").value.trim();
  const button = e.submitter || e.target.querySelector('button[type="submit"]');

  if (button) button.disabled = true;
  notice(t("sendingCode"));

  try {
    await sendResetCode(email);
  } catch (error) {
    notice(error.message || String(error));
  } finally {
    if (button) button.disabled = false;
  }
});

$("reset-resend-btn").addEventListener("click", async () => {
  if (!resetEmail) return;

  const button = $("reset-resend-btn");
  button.disabled = true;
  notice(t("sendingCode"));

  try {
    await sendResetCode(resetEmail);
  } catch (error) {
    button.disabled = false;
    button.textContent = t("resendCode");
    notice(error.message || String(error));
  }
});

$("reset-code-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const token = $("reset-code").value.trim();
  const password = $("reset-new-password").value;

  if (!/^\d{6}$/.test(token)) return notice(t("otpInvalid"));
  if (password.length < 8) return notice(t("passwordShort"));

  const button = e.submitter || e.target.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  recoveryActive = true;

  try {
    // The code is single-use: if saving the password fails, a retry
    // skips verification and only calls updateUser again.
    if (!recoveryVerified) {
      const { error } = await sb.auth.verifyOtp({
        email: resetEmail,
        token,
        type: "recovery",
      });

      if (error) throw error;
      recoveryVerified = true;
    }

    const { error: updateError } = await sb.auth.updateUser({ password });
    if (updateError) throw updateError;

    const email = resetEmail;

    recoveryActive = false;
    recoveryVerified = false;
    resetEmail = "";

    hideResetView();
    await sb.auth.signOut();

    $("login-email").value = email;
    $("login-password").value = "";
    notice(t("passwordUpdated"));

  } catch (error) {
    if (!recoveryVerified) recoveryActive = false;

    const message = error.message || String(error);

    notice(!recoveryVerified && /expired|invalid|otp|token/i.test(message)
      ? t("otpExpired")
      : message);

  } finally {
    if (button) button.disabled = false;
  }
});

$("reset-back-btn").addEventListener("click", async () => {
  const wasVerified = recoveryVerified;

  recoveryActive = false;
  recoveryVerified = false;
  resetEmail = "";

  hideResetView();

  if (wasVerified) await sb.auth.signOut();
});

// Login
$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  notice(t("loggingIn"));

  const { error } = await sb.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value,
  });

  if (error) {
    if (/not confirmed|email_not_confirmed/i.test(error.message || "")) {
      notice(t("otpPending"));
    } else {
      notice(error.message);
    }
    return;
  }

  notice("");
  e.target.reset();
});

// Logout
$("logout-btn").addEventListener("click", async () => {
  await sb.auth.signOut();
});

// ---------- Navigation ----------
const pageHooks = {}; // page name -> function run when the page opens (set by apps.js, backup.js, support.js)

function showPage(name) {
  document.querySelectorAll(".page").forEach((el) => {
    el.classList.toggle("hidden", el.id !== "page-" + name);
  });

  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.page === name);
  });

  window.scrollTo(0, 0);

  if (name === "profile" && currentUser) loadControlCenter();
  if (name === "notifications" && currentUser) { renderNotifications(); loadNotifications(); }
  if (pageHooks[name] && currentUser) pageHooks[name]();
  if (typeof adsOnPage === "function") adsOnPage(name);
}

document.querySelectorAll("[data-go]").forEach((b) => {
  b.addEventListener("click", () => showPage(b.dataset.go));
});

document.querySelectorAll(".nav-btn").forEach((b) => {
  b.addEventListener("click", () => showPage(b.dataset.page));
});

$("go-notes").addEventListener("click", () => showPage("notes"));
$("go-notes-2").addEventListener("click", () => showPage("notes"));

// ---------- Views ----------
function setName(name) {
  $("home-name").textContent = name;
  $("profile-name").value = name;
  $("avatar").textContent = (name || "?").trim().charAt(0).toUpperCase();
}

function updateHome() {
  const unlocked = Vault.isUnlocked();

  $("stat-vault").textContent = unlocked ? t("unlocked") : t("locked");
  $("stat-notes").textContent =
    unlocked && counts.notes !== null ? String(counts.notes) : "-";

  $("stat-files").textContent =
    unlocked && counts.files !== null ? String(counts.files) : "-";
}

async function showView(session) {
  const loggedIn = !!session;

  $("auth-view").classList.toggle("hidden", loggedIn);
  $("app-view").classList.toggle("hidden", !loggedIn);

  if (!loggedIn) {
    Vault.lock();
    currentUser = null;
    notesCache = [];
    counts.notes = null;
    counts.files = null;
    resetNoteForm();
    clearPasswordsUI();
    clearSearch();
    clearAppsUI();
    stopNotifPolling();
    $("ai-result").classList.add("hidden");
    updateHome();
    return;
  }

  notice("");

  currentUser = session.user;

  $("home-email").textContent = session.user.email;
  $("profile-email").textContent = session.user.email;

  const { data, error } = await sb
    .from("profiles")
    .select("full_name")
    .eq("id", session.user.id)
    .maybeSingle();

  setName((!error && data && data.full_name) || session.user.email);

  showPage("home");
  await refreshVaultUI();

  registerDevice(session);
  startNotifPolling();
  loadControlCenter();
  showBillingReturn();
}

// ---------- Profile ----------
$("profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!currentUser) return;

  const name = $("profile-name").value.trim();

  if (!name) return notice(t("nameEmpty"));

  notice(t("saving"));

  const { error } = await sb
    .from("profiles")
    .update({ full_name: name })
    .eq("id", currentUser.id);

  if (error) return notice(t("couldNotSave") + error.message);

  setName(name);
  notice(t("nameUpdated"));
});

// ---------- Change account password ----------
// Re-checking the current password signs in again, which fires auth events;
// ignore them so the app does not jump back to Home.
let passwordChangeBusy = false;

$("password-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!currentUser) return;

  const current = $("pw-current").value;
  const next = $("pw-new").value;

  if (next.length < 8) return notice(t("passwordShort"));
  if (next === current) return notice(t("passwordSame"));

  const button = e.submitter || e.target.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  passwordChangeBusy = true;
  notice(t("saving"));

  try {
    const check = await sb.auth.signInWithPassword({
      email: currentUser.email,
      password: current,
    });

    if (check.error) {
      return notice(t("wrongCurrentPassword"));
    }

    const { error } = await sb.auth.updateUser({ password: next });
    if (error) throw error;

    e.target.reset();
    notice(t("passwordChanged"));

  } catch (error) {
    notice(error.message || String(error));

  } finally {
    passwordChangeBusy = false;
    if (button) button.disabled = false;
  }
});

// ---------- Control Center & devices ----------
const ccData = { plan: null, planId: null, plans: [], aiUsed: null, bytes: null, devices: [], loaded: false };
let deviceCallAt = 0;

function getDeviceId() {
  let id = load("atlas-device");

  if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
    id = crypto.randomUUID();
    store("atlas-device", id);
    // No usable storage: skip device tracking instead of raising false alerts.
    if (load("atlas-device") !== id) return null;
  }

  return id;
}

function deviceLabel() {
  const ua = navigator.userAgent || "";

  const browser =
    /Edg\//.test(ua) ? "Edge" :
    /OPR\/|Opera/.test(ua) ? "Opera" :
    /Firefox\//.test(ua) ? "Firefox" :
    /Chrome\//.test(ua) ? "Chrome" :
    /Safari\//.test(ua) ? "Safari" : "Browser";

  const os =
    /Android/.test(ua) ? "Android" :
    /iPhone|iPad|iPod/.test(ua) ? "iOS" :
    /Windows/.test(ua) ? "Windows" :
    /Mac OS X|Macintosh/.test(ua) ? "macOS" :
    /Linux/.test(ua) ? "Linux" : "unknown OS";

  return browser + " on " + os;
}

// Fire and forget: the backend may be asleep (Render Free), so never block the UI.
async function registerDevice(session) {
  try {
    const id = getDeviceId();
    if (!id || !session || !session.access_token) return;
    if (Date.now() - deviceCallAt < 60 * 60 * 1000) return;
    deviceCallAt = Date.now();

    const res = await fetch(API_URL + "/device/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + session.access_token,
      },
      body: JSON.stringify({ device_id: id, label: deviceLabel() }),
    });

    if (!res.ok) throw new Error("HTTP " + res.status);

    loadControlCenter();
  } catch (e) {
    deviceCallAt = 0;
  }
}

async function loadControlCenter() {
  if (!currentUser) return;

  try {
    const up = await sb
      .from("user_plans")
      .select("plan_id,expires_at,source")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    const exp = up.data && up.data.expires_at;
    const grace = up.data && up.data.source === "payhere" ? 259200000 : 0;
    const live = !exp || new Date(exp).getTime() + grace > Date.now();
    const planId = (!up.error && up.data && live && up.data.plan_id) || "free";
    ccData.expires = live ? exp : null;
    ccData.source = (up.data && live && up.data.source) || null;

    const [mine, adm, pay] = await Promise.all([
      sb.from("plan_requests").select("id,plan_id,status,created_at").eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(5),
      sb.rpc("is_billing_admin"),
      sb.from("app_settings").select("value").eq("key", "payment_instructions").maybeSingle(),
    ]);
    ccData.requests = mine.data || [];
    ccData.payText = (pay.data && pay.data.value) || "";
    ccData.isAdmin = adm.data === true;
    const q = ccData.isAdmin ? await sb.rpc("admin_list_plan_requests") : null;
    ccData.queue = (q && q.data) || [];

    const pl = await sb
      .from("plans")
      .select("name")
      .eq("id", planId)
      .maybeSingle();

    ccData.plan = (!pl.error && pl.data && pl.data.name) || planId;

    const all = await sb
      .from("plans")
      .select("id,name,sort_order,price_lkr,billing_period_months,storage_limit_bytes,ai_request_limit,ai_unlimited,security_tier")
      .order("sort_order");

    ccData.planId = up.error ? null : planId;
    ccData.plans = all.error ? [] : all.data || [];

    // Month boundary in Sri Lanka time (UTC+5:30), matching the database.
    const month = new Date(Date.now() + 19800000).toISOString().slice(0, 7) + "-01";
    const use = await sb
      .from("ai_usage")
      .select("used")
      .eq("user_id", currentUser.id)
      .eq("month", month)
      .maybeSingle();
    ccData.aiUsed = use.error ? null : (use.data ? use.data.used : 0);

    const files = await sb.storage.from(BUCKET).list(currentUser.id, { limit: 1000 });
    ccData.bytes = files.error ? null
      : files.data.reduce((sum, f) => sum + ((f.metadata && f.metadata.size) || 0), 0);

    const dv = await sb
      .from("devices")
      .select("device_id,label,last_seen")
      .order("last_seen", { ascending: false });

    ccData.devices = dv.error ? [] : dv.data || [];
    ccData.loaded = true;

  } catch (e) {
    ccData.loaded = false;
  }

  renderControlCenter();
}

function ccRow(key, value) {
  const li = document.createElement("li");

  const k = document.createElement("span");
  k.className = "cc-key";
  k.textContent = key;

  const v = document.createElement("span");
  v.className = "cc-val";
  v.textContent = value;

  li.append(k, v);
  return li;
}

function fmtDate(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

function renderBilling() {
  const list = $("billing-list");
  if (!list) return;

  list.innerHTML = "";
  const plan = ccData.plans.find((p) => p.id === ccData.planId);
  if (!currentUser || !plan) return;

  const price = plan.price_lkr
    ? "LKR " + plan.price_lkr.toLocaleString("en-US") + " / " +
      t("planMonths", { n: plan.billing_period_months })
    : t("planFree");
  const limit = plan.ai_unlimited ? t("planUnlimited") : plan.ai_request_limit;
  const gb = Number((plan.storage_limit_bytes / 1073741824).toFixed(1));

  list.append(
    ccRow(t("billPrice"), price),
    ccRow(t("billAi"), (ccData.aiUsed ?? "-") + " / " + limit),
    ccRow(t("billStorage"),
      (ccData.bytes === null ? "-" : (ccData.bytes / 1048576).toFixed(2) + " MB") + " / " + gb + " GB")
  );
}

function renderPlanCatalog() {
  const box = $("plan-catalog");
  if (!box) return;

  box.innerHTML = "";
  if (!currentUser) return;

  if (!ccData.plans.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = ccData.loaded ? t("planError") : "…";
    box.append(p);
    return;
  }

  ccData.plans.forEach((plan) => {
    const active = plan.id === ccData.planId;
    const card = document.createElement("div");
    card.className = "plan-card" + (active ? " active" : "");

    const add = (tag, cls, text) => {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      card.append(el);
      return el;
    };

    add("strong", "plan-name", plan.name);
    if (active) add("span", "plan-badge", t("planCurrent"));

    add("p", "plan-price", plan.price_lkr
      ? "LKR " + plan.price_lkr.toLocaleString("en-US") + " / " +
        t("planMonths", { n: plan.billing_period_months })
      : t("planFree"));

    const details = add("ul", "plan-details", "");
    const gb = Number((plan.storage_limit_bytes / 1073741824).toFixed(1));

    details.append(
      ccRow(t("planStorage"), gb + " GB"),
      ccRow(t("planAi"), plan.ai_unlimited ? t("planUnlimited") : String(plan.ai_request_limit ?? "-")),
      ccRow(t("planSecurity"), plan.security_tier === "e2ee" ? t("planE2ee") : "E2A")
    );

    const curPlan = ccData.plans.find((p) => p.id === ccData.planId);
    const paidLive = !!curPlan && curPlan.price_lkr > 0 && !!ccData.expires;
    const lower = paidLive && plan.sort_order < curPlan.sort_order;
    if (lower) {
      add("p", "muted file-hint", t("planLater", { d: fmtDate(ccData.expires) }));
    } else if (paidLive && ccData.source !== "payhere" && plan.sort_order > curPlan.sort_order && plan.price_lkr > 0) {
      // Same formula as approve_plan_request in the database (preview only; the database decides).
      const rem = Math.max(0, (new Date(ccData.expires).getTime() - Date.now()) / 86400000);
      const bonus = Math.min(366, Math.floor(rem * (curPlan.price_lkr / curPlan.billing_period_months) / (plan.price_lkr / plan.billing_period_months)));
      if (bonus > 0) add("p", "muted file-hint", t("planCredit", { n: Math.ceil(rem), d: bonus }));
    }

    if (plan.price_lkr > 0 && !lower && !(ccData.requests || []).some((r) => r.status === "pending")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn";
      btn.textContent = t("reqPlan");
      btn.addEventListener("click", () => openRequest(plan));
      card.append(btn);
    }

    box.append(card);
  });
}

function renderControlCenter() {
  renderBilling();
  renderPlanCatalog();
  renderRequests();

  const list = $("cc-list");
  const devs = $("cc-devices");

  if (!list || !devs) return;

  list.innerHTML = "";
  devs.innerHTML = "";

  if (!currentUser) return;

  list.append(
    ccRow(t("ccPlan"), ccData.plan || "-"),
    ccRow(
      t("ccEmailStatus"),
      currentUser.email_confirmed_at ? t("ccVerified") : t("ccNotVerified")
    ),
    ccRow(t("ccMemberSince"), currentUser.created_at
      ? new Date(currentUser.created_at).toLocaleDateString() : "-"),
    ccRow(t("ccLastSignIn"), fmtDate(currentUser.last_sign_in_at)),
    ccRow(t("ccVault"), Vault.isUnlocked() ? t("unlocked") : t("locked"))
  );

  if (!ccData.devices.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t("noDevices");
    devs.appendChild(li);
    return;
  }

  const mine = load("atlas-device");

  ccData.devices.forEach((d) => {
    const li = document.createElement("li");
    const main = document.createElement("div");
    main.className = "item-main";

    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = d.label || "Unknown device";

    const isMine = mine && d.device_id === mine;

    if (isMine) {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = t("thisDevice");
      title.appendChild(badge);
    }

    const sub = document.createElement("div");
    sub.className = "item-sub";
    sub.textContent = t("lastSeen") + ": " + fmtDate(d.last_seen);

    main.append(title, sub);
    li.appendChild(main);

    if (!isMine) {
      const actions = document.createElement("div");
      actions.className = "item-actions";

      actions.append(
        iconBtn(ICONS.trash, t("removeDevice"), "del", async () => {
          if (!confirm(t("removeDeviceConfirm"))) return;

          const { error } = await sb
            .from("devices")
            .delete()
            .eq("device_id", d.device_id);

          if (error) return notice(error.message);

          notice(t("deviceRemoved"));
          await loadControlCenter();
        })
      );

      li.appendChild(actions);
    }

    devs.appendChild(li);
  });
}

// ---------- Manual plan requests ----------
let requestPlan = null;

function openRequest(plan) {
  requestPlan = plan;
  $("request-title").textContent = plan.name + " · LKR " + plan.price_lkr.toLocaleString("en-US") + " / " + t("planMonths", { n: plan.billing_period_months });
  $("request-pay").textContent = ccData.payText;
  $("request-note").placeholder = t("reqNote");
  $("request-form").classList.remove("hidden");
  $("request-form").scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeRequest() {
  requestPlan = null;
  $("request-note").value = "";
  $("request-form").classList.add("hidden");
}

$("request-cancel").addEventListener("click", closeRequest);

$("request-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !requestPlan) return;
  $("request-send").disabled = true;
  const { error } = await sb.from("plan_requests").insert({
    user_id: currentUser.id, plan_id: requestPlan.id, note: $("request-note").value.trim() || null,
  });
  $("request-send").disabled = false;
  if (error) return notice(error.code === "23505" ? t("reqDup") : /PLAN_DOWNGRADE_LATER/.test(error.message) ? t("reqDowngrade") : error.message);
  closeRequest();
  notice(t("reqDone"));
  await loadControlCenter();
});

function reqButton(label, run) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ghost small";
  b.textContent = label;
  b.addEventListener("click", async () => {
    b.disabled = true;
    const res = await run();
    if (res && res.error) notice(res.error.message);
    await loadControlCenter();
  });
  return b;
}

function renderRequests() {
  const mine = $("request-list");
  const queue = $("admin-list");
  mine.innerHTML = "";
  queue.innerHTML = "";
  $("admin-box").classList.toggle("hidden", !(currentUser && ccData.isAdmin));
  if (!currentUser) return closeRequest();

  if (ccData.expires) mine.append(ccRow(t("reqUntil"), fmtDate(ccData.expires)));
  if (ccData.planId && ccData.planId !== "free" && ccData.source !== "payhere") {
    const li = ccRow(t("cancelPlanLabel"), "");
    li.append(reqButton(t("cancelPlan"), async () => {
      if (!confirm(t("cancelConfirm"))) return null;
      const res = await sb.rpc("cancel_my_plan");
      if (!res.error) notice(t("cancelDone"));
      return res;
    }));
    mine.append(li);
  }

  (ccData.requests || []).forEach((r) => {
    const plan = ccData.plans.find((p) => p.id === r.plan_id);
    const li = ccRow((plan ? plan.name : r.plan_id) + " · " + fmtDate(r.created_at), t("st_" + r.status));
    if (r.status === "pending") {
      li.append(reqButton(t("reqCancel"), () =>
        sb.from("plan_requests").update({ status: "cancelled" }).eq("id", r.id)));
    }
    mine.append(li);
  });

  if (!ccData.isAdmin) return;
  (ccData.queue || []).forEach((r) => {
    const li = ccRow(r.email + " → " + r.plan_name, "LKR " + r.price_lkr + " / " + t("planMonths", { n: r.months }));
    const info = document.createElement("div");
    info.className = "item-sub";
    info.textContent = [r.note, r.current_plan, r.expires_at && fmtDate(r.expires_at)].filter(Boolean).join(" · ");
    li.append(info);
    [[true, t("reqOk")], [false, t("reqNo")]].forEach(([ok, label]) => {
      li.append(reqButton(label, () => confirm(t("reqSure", { a: label, e: r.email }))
        ? sb.rpc("admin_decide_plan_request", { p_id: r.id, p_approve: ok }) : null));
    });
    queue.append(li);
  });
}

// ---------- Upgrade with PayHere ----------
let checkoutPlan = null;

function openCheckout(plan) {
  checkoutPlan = plan;

  $("checkout-title").textContent = t("coTitle", {
    plan: plan.name,
    price: plan.price_lkr.toLocaleString("en-US"),
    n: plan.billing_period_months,
  });

  const parts = ($("profile-name").value || "").trim().split(/\s+/);
  $("co-first").value = parts[0] || "";
  $("co-last").value = parts.slice(1).join(" ");

  $("checkout-form").classList.remove("hidden");
  $("checkout-form").scrollIntoView({ behavior: "smooth", block: "center" });
}

$("co-cancel").addEventListener("click", () => {
  checkoutPlan = null;
  $("checkout-form").classList.add("hidden");
});

$("checkout-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!currentUser || !checkoutPlan) return;

  const button = $("co-pay");
  button.disabled = true;
  notice(t("coWorking"));

  try {
    const { data } = await sb.auth.getSession();
    const token = data && data.session && data.session.access_token;

    if (!token) throw new Error("Not logged in");

    const res = await fetch(API_URL + "/billing/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        plan_id: checkoutPlan.id,
        first_name: $("co-first").value.trim(),
        last_name: $("co-last").value.trim(),
        phone: $("co-phone").value.trim(),
        address: $("co-address").value.trim(),
        city: $("co-city").value.trim(),
      }),
    });

    const out = await res.json().catch(() => ({}));

    if (!res.ok) {
      const detail = Array.isArray(out.detail) ? "Invalid details" : out.detail;
      throw new Error(detail || "HTTP " + res.status);
    }

    // Hand the signed fields to PayHere. The card is entered on PayHere's own page.
    const form = document.createElement("form");
    form.method = "POST";
    form.action = out.action;

    Object.keys(out.fields).forEach((name) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = out.fields[name];
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();

  } catch (err) {
    notice(t("billFailed") + errText(err));
    button.disabled = false;
  }
});

// Back from PayHere: the plan changes when PayHere's server notification arrives.
// Read the flag at start, show the message once the user is signed in (showView clears notices).
const billingReturn = new URLSearchParams(location.search).get("billing");
let billingReturnShown = false;

if (billingReturn) history.replaceState(null, "", location.pathname);

function showBillingReturn() {
  if (!billingReturn || billingReturnShown) return;
  billingReturnShown = true;

  if (billingReturn === "return") {
    notice(t("billReturn"));
    [4000, 12000, 30000].forEach((ms) =>
      setTimeout(() => { if (currentUser) loadControlCenter(); }, ms)
    );
  } else {
    notice(t("billCancelled"));
  }
}

// ---------- Change vault password ----------
$("vault-pw-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!currentUser) return;

  if (!Vault.isUnlocked()) return notice(t("unlockFirst"));

  const current = $("vpw-current").value;
  const next = $("vpw-new").value;

  if (next.length < 8) return notice(t("vaultPassShort"));
  if (next === current) return notice(t("vaultPwSame"));
  if (!confirm(t("vaultPwConfirm"))) return;

  const button = e.submitter || e.target.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  notice(t("vaultPwWorking"));

  try {
    const res = await Vault.changePassword(current, next);

    e.target.reset();

    notice(
      t("vaultPwChanged") +
      (res.skipped ? t("vaultPwSkipped", { n: res.skipped }) : "")
    );

  } catch (err) {
    notice(errText(err));

  } finally {
    if (button) button.disabled = false;
  }
});

// ---------- Icons ----------
const SVG_OPEN =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="';

const SVG_MID =
  '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">';

const ICONS = {
  star: (filled) =>
    SVG_OPEN + (filled ? "currentColor" : "none") + SVG_MID +
    '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',

  edit:
    SVG_OPEN + "none" + SVG_MID +
    '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',

  trash:
    SVG_OPEN + "none" + SVG_MID +
    '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg>',

  download:
    SVG_OPEN + "none" + SVG_MID +
    '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>',
};

function iconBtn(svg, label, cls, onClick) {
  const b = document.createElement("button");

  b.type = "button";
  b.className = "icon-btn" + (cls ? " " + cls : "");
  b.innerHTML = svg;
  b.title = label;
  b.setAttribute("aria-label", label);
  b.addEventListener("click", onClick);

  return b;
}

// ---------- Vault UI ----------
async function refreshVaultUI() {
  if (!currentUser) return;

  if (!Vault.isSupported()) {
    $("vault-msg").textContent = t("vaultUnsupported");
    $("vault-btn").disabled = true;
    return;
  }

  const unlocked = Vault.isUnlocked();

  $("vault-lock").classList.toggle("hidden", unlocked);
  $("vault-open").classList.toggle("hidden", !unlocked);
  $("files-locked").classList.toggle("hidden", unlocked);
  $("files-open").classList.toggle("hidden", !unlocked);
  $("pw-locked").classList.toggle("hidden", unlocked);
  $("pw-open").classList.toggle("hidden", !unlocked);

  if (unlocked) {
    await renderNotes();
    await renderFiles();
    await renderPasswords();
    await refreshAppsAfterUnlock();
    maybeAutoBackup();
    return;
  }

  clearAppsUI();

  updateHome();

  const exists = await Vault.hasVault(currentUser.id);

  $("vault-btn").textContent =
    exists ? t("unlockVault") : t("createVault");

  $("vault-msg").textContent =
    exists ? t("vaultEnter") : t("vaultCreateMsg");
}

$("vault-btn").addEventListener("click", async () => {
  const pass = $("vault-pass").value;

  if (pass.length < 8) {
    return notice(t("vaultPassShort"));
  }

  try {
    const exists = await Vault.hasVault(currentUser.id);

    if (exists) {
      await Vault.unlock(currentUser.id, pass);
    } else {
      await Vault.create(currentUser.id, pass);
    }

    $("vault-pass").value = "";
    notice("");

    await refreshVaultUI();

  } catch (e) {
    notice(errText(e));
  }
});

$("lock-btn").addEventListener("click", async () => {
  Vault.lock();
  notesCache = [];
  counts.notes = null;
  counts.files = null;

  resetNoteForm();
  clearPasswordsUI();
  clearSearch();
  clearAppsUI();
  $("ai-result").classList.add("hidden");

  await refreshVaultUI();
});

// ---------- Notes ----------
function setNoteFormMode() {
  $("note-save").textContent =
    editingId ? t("updateNote") : t("saveNote");

  $("note-cancel").classList.toggle("hidden", !editingId);
}

function resetNoteForm() {
  editingId = null;
  $("note-title").value = "";
  $("note-text").value = "";
  setNoteFormMode();
}

async function renderNotes() {
  notesCache = await Vault.listNotes();
  counts.notes = notesCache.length;

  updateHome();
  drawNotes();
}

function drawNotes() {
  const q = $("note-search").value.trim().toLowerCase();
  const list = $("notes");

  list.innerHTML = "";

  const shown = notesCache.filter((n) =>
    !q || (n.title + " " + n.text).toLowerCase().includes(q)
  );

  if (!shown.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t(notesCache.length ? "noMatch" : "noNotes");
    list.appendChild(li);
    return;
  }

  shown.forEach((n) => {
    const li = document.createElement("li");
    const main = document.createElement("div");

    main.className = "item-main";

    if (n.title) {
      const ti = document.createElement("div");
      ti.className = "item-title";
      ti.textContent = n.title;
      main.appendChild(ti);
    }

    const tx = document.createElement("div");
    tx.className = "item-text";
    tx.textContent = n.text;
    main.appendChild(tx);

    const sub = document.createElement("div");
    sub.className = "item-sub";
    sub.textContent = new Date(n.updated).toLocaleString();
    main.appendChild(sub);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    actions.append(
      iconBtn(
        ICONS.star(n.pinned),
        t(n.pinned ? "unpin" : "pin"),
        n.pinned ? "on" : "",
        async () => {
          try {
            await Vault.updateNote(n.id, {
              title: n.title,
              text: n.text,
              pinned: !n.pinned,
            });

            await renderNotes();
          } catch (e) {
            notice(errText(e));
          }
        }
      ),

      iconBtn(ICONS.edit, t("edit"), "", () => {
        editingId = n.id;
        $("note-title").value = n.title;
        $("note-text").value = n.text;

        setNoteFormMode();

        $("note-form").scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }),

      iconBtn(ICONS.trash, t("delete"), "del", async () => {
        if (!confirm(t("deleteConfirm"))) return;

        await Vault.deleteNote(n.id);

        if (editingId === n.id) {
          resetNoteForm();
        }

        await renderNotes();
      })
    );

    li.append(main, actions);
    list.appendChild(li);
  });
}

$("note-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = $("note-title").value.trim();
  const text = $("note-text").value;

  try {
    if (editingId) {
      const old = notesCache.find((n) => n.id === editingId);

      await Vault.updateNote(editingId, {
        title,
        text,
        pinned: old ? old.pinned : false,
      });

      notice(t("noteUpdated"));

    } else {
      await Vault.addNote({
        title,
        text,
        pinned: false,
      });
    }

    resetNoteForm();
    await renderNotes();

  } catch (err) {
    notice(errText(err));
  }
});

$("note-cancel").addEventListener("click", resetNoteForm);
$("note-search").addEventListener("input", drawNotes);

// ---------- Files ----------
function fmtSize(n) {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / 1024 / 1024).toFixed(2) + " MB";
}

async function renderFiles() {
  const files = await Vault.listFiles();

  counts.files = files.length;
  updateHome();

  const list = $("files");
  list.innerHTML = "";

  if (!files.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t("noFiles");
    list.appendChild(li);
    return;
  }

  files.forEach((f) => {
    const li = document.createElement("li");
    const main = document.createElement("div");

    main.className = "item-main";

    const name = document.createElement("div");
    name.className = "item-title";
    name.textContent = f.name;

    const sub = document.createElement("div");
    sub.className = "item-sub";
    sub.textContent =
      fmtSize(f.size) + " · " + new Date(f.created).toLocaleDateString();

    main.append(name, sub);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    actions.append(
      iconBtn(ICONS.download, t("download"), "", async () => {
        try {
          const file = await Vault.readFile(f.id);
          const url = URL.createObjectURL(file.blob);

          const a = document.createElement("a");
          a.href = url;
          a.download = file.name;

          document.body.appendChild(a);
          a.click();
          a.remove();

          setTimeout(() => URL.revokeObjectURL(url), 10000);

        } catch (e) {
          notice(errText(e));
        }
      }),

      iconBtn(ICONS.trash, t("delete"), "del", async () => {
        if (!confirm(t("deleteConfirm"))) return;

        await Vault.deleteFile(f.id);
        await renderFiles();
      })
    );

    li.append(main, actions);
    list.appendChild(li);
  });
}

$("pick-file").addEventListener("click", () => {
  $("file-input").click();
});

$("file-input").addEventListener("change", async (e) => {
  const picked = Array.from(e.target.files || []);

  for (const file of picked) {
    if (file.size > MAX_FILE) {
      notice(t("fileTooBig") + file.name);
      continue;
    }

    try {
      await Vault.addFile(file);
      notice(t("fileAdded"));
    } catch (err) {
      notice(errText(err));
    }
  }

  e.target.value = "";
  await renderFiles();
});

function readText(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();

    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);

    r.readAsText(blob);
  });
}

// Files backup
$("files-backup-btn").addEventListener("click", async () => {
  if (!currentUser || !Vault.isUnlocked()) return;

  try {
    const files = await Vault.listFiles();

    if (!files.length) {
      return notice(t("noFilesLocal"));
    }

    notice(t("filesBackingUp"));

    let n = 0;

    for (const f of files) {
      const json = await Vault.exportFile(f.id);

      const blob = new Blob([json], {
        type: "application/json",
      });

      const { error } = await sb.storage
        .from(BUCKET)
        .upload(
          currentUser.id + "/" + f.id + ".json",
          blob,
          {
            upsert: true,
            contentType: "application/json",
          }
        );

      if (error) {
        // The database rejects uploads that would pass the plan's storage limit.
        if (/row-level security/i.test(error.message || "")) throw new Error(t("storageFull"));
        throw error;
      }

      n++;
    }

    notice(t("filesBackedUp", { n }));

  } catch (e) {
    notice(t("backupFailed") + errText(e));
  }
});

// Files restore
$("files-restore-btn").addEventListener("click", async () => {
  if (!currentUser || !Vault.isUnlocked()) return;

  const pass = $("files-restore-pass").value;

  if (!pass) {
    return notice(t("enterBackupPass"));
  }

  notice(t("restoring"));

  try {
    const { data: items, error } = await sb.storage
      .from(BUCKET)
      .list(currentUser.id, { limit: 1000 });

    if (error) throw error;

    const objs = (items || []).filter(
      (i) => i.name && i.name.endsWith(".json")
    );

    if (!objs.length) {
      return notice(t("noBackup"));
    }

    const cache = {};
    let added = 0;

    for (const o of objs) {
      const { data: blob, error: e2 } = await sb.storage
        .from(BUCKET)
        .download(currentUser.id + "/" + o.name);

      if (e2) throw e2;

      if (
        await Vault.importFile(
          await readText(blob),
          pass,
          cache
        )
      ) {
        added++;
      }
    }

    $("files-restore-pass").value = "";

    await renderFiles();

    notice(t("filesRestored", { n: added }));

  } catch (e) {
    notice(t("restoreFailed") + errText(e));
  }
});

// ---------- Notes cloud backup ----------
$("backup-btn").addEventListener("click", async () => {
  if (!currentUser || !Vault.isUnlocked()) return;

  notice(t("backingUp"));

  try {
    const blob = await Vault.exportBackup();

    const { data, error } = await sb
      .from("backups")
      .insert({
        user_id: currentUser.id,
        device_label: navigator.platform || "device",
        encrypted_blob: blob,
      })
      .select("id")
      .single();

    if (error) throw error;

    const del = await sb
      .from("backups")
      .delete()
      .eq("user_id", currentUser.id)
      .neq("id", data.id);

    if (del.error) throw del.error;

    notice(t("backupSaved"));

  } catch (e) {
    notice(t("backupFailed") + errText(e));
  }
});

// Notes restore
$("restore-btn").addEventListener("click", async () => {
  if (!currentUser || !Vault.isUnlocked()) return;

  const pass = $("restore-pass").value;

  if (!pass) {
    return notice(t("enterBackupPass"));
  }

  notice(t("restoring"));

  try {
    const { data, error } = await sb
      .from("backups")
      .select("encrypted_blob")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return notice(t("noBackup"));
    }

    const added = await Vault.importBackup(
      data.encrypted_blob,
      pass
    );

    $("restore-pass").value = "";

    await renderNotes();

    notice(t("restored", { n: added }));

  } catch (e) {
    notice(t("restoreFailed") + errText(e));
  }
});

// ---------- Notes export ----------
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = name;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function exportNotes(format) {
  if (!currentUser || !Vault.isUnlocked()) return;

  if (!notesCache.length) {
    return notice(t("exportNone"));
  }

  if (!confirm(t("exportConfirm"))) return;

  const day = new Date().toISOString().slice(0, 10);
  let blob;
  let name;

  if (format === "json") {
    const data = notesCache.map((n) => ({
      title: n.title,
      text: n.text,
      pinned: !!n.pinned,
      updated: new Date(n.updated).toISOString(),
    }));

    blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    name = "atlas-notes-" + day + ".json";

  } else {
    const body = notesCache
      .map((n) =>
        (n.title ? n.title + "\n" : "") +
        new Date(n.updated).toLocaleString() + (n.pinned ? "  *" : "") + "\n\n" +
        n.text
      )
      .join("\n\n----------\n\n");

    blob = new Blob(["\ufeff" + body + "\n"], {
      type: "text/plain;charset=utf-8",
    });
    name = "atlas-notes-" + day + ".txt";
  }

  downloadBlob(blob, name);
  notice(t("exportDone"));
}

$("export-txt-btn").addEventListener("click", () => exportNotes("txt"));
$("export-json-btn").addEventListener("click", () => exportNotes("json"));

// ---------- AI summarize ----------
$("ai-btn").addEventListener("click", async () => {
  if (!currentUser || !Vault.isUnlocked()) return;

  if (!notesCache.length) {
    return notice(t("aiNoNotes"));
  }

  if (!confirm(t("aiConfirm"))) return;

  const box = $("ai-result");

  box.classList.remove("hidden");
  box.textContent = t("aiWorking");

  $("ai-btn").disabled = true;

  try {
    const { data } = await sb.auth.getSession();

    const token =
      data && data.session && data.session.access_token;

    if (!token) {
      throw new Error("Not logged in");
    }

    const text = notesCache
      .map((n) => (n.title ? n.title + ": " : "") + n.text)
      .join("\n---\n")
      .slice(0, 20000);

    const res = await fetch(API_URL + "/summarize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        text,
        language: lang,
      }),
    });

    const out = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(out.detail || "HTTP " + res.status);
    }

    box.textContent = out.summary;

  } catch (e) {
    box.textContent = t("aiFailed") + errText(e);

  } finally {
    $("ai-btn").disabled = false;
  }
});

// ---------- Password manager ----------
let pwCache = [];
let editingPwId = null;
let clipTimer = null;

ICONS.eye =
  SVG_OPEN + "none" + SVG_MID +
  '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
ICONS.copy =
  SVG_OPEN + "none" + SVG_MID +
  '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';

function updatePwMeter() {
  const v = $("pw-pass").value;
  const bar = $("pw-meter-bar");
  if (!v) {
    bar.style.width = "0";
    bar.dataset.s = "0";
    $("pw-meter-label").textContent = "";
    return;
  }
  const r = PwTools.strength(v);
  bar.style.width = (r.score + 1) * 20 + "%";
  bar.dataset.s = String(r.score);
  $("pw-meter-label").textContent = t("pwS" + r.score);
}

function setPwFormMode() {
  $("pw-save").textContent = editingPwId ? t("pwUpdate") : t("pwSave");
  $("pw-cancel").classList.toggle("hidden", !editingPwId);
}

function resetPwForm() {
  editingPwId = null;
  ["pw-title", "pw-user", "pw-pass", "pw-totp", "pw-url", "pw-note"].forEach((id) => { $(id).value = ""; });
  $("pw-pass").type = "password";
  $("pw-toggle").textContent = t("pwShow");
  setPwFormMode();
  updatePwMeter();
}

async function renderPasswords() {
  pwCache = await Vault.listPasswords();
  drawPasswords();
}

// Live authenticator codes: one timer for all visible entries; stops when there are none or the vault is cleared.
let totpItems = [];
let totpTimer = null;

async function tickTotp() {
  if ($("page-passwords").classList.contains("hidden")) return;
  const now = Date.now();
  for (const it of totpItems) {
    const counter = Math.floor(now / 1000 / it.cfg.period);
    if (counter !== it.counter) {
      it.counter = counter;
      try { it.value = await Totp.code(it.cfg, now); } catch (e) { it.value = ""; }
      const v = it.value;
      it.codeEl.textContent = v.length === 6 ? v.slice(0, 3) + " " + v.slice(3) : v;
    }
    it.left.textContent = Totp.secondsLeft(it.cfg, now) + "s";
  }
}

function startTotp() {
  clearInterval(totpTimer);
  totpTimer = null;
  if (!totpItems.length) return;
  tickTotp();
  totpTimer = setInterval(tickTotp, 1000);
}

function drawPasswords() {
  const q = $("pw-search").value.trim().toLowerCase();
  const list = $("pw-list");
  list.innerHTML = "";
  totpItems = [];

  const shown = pwCache.filter((p) =>
    !q || (p.title + " " + p.user + " " + p.url).toLowerCase().includes(q)
  );

  if (!shown.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t(pwCache.length ? "noMatch" : "pwNone");
    list.appendChild(li);
    return;
  }

  shown.forEach((p) => {
    const li = document.createElement("li");
    const main = document.createElement("div");
    main.className = "item-main";

    const ti = document.createElement("div");
    ti.className = "item-title";
    ti.textContent = p.title;
    main.appendChild(ti);

    if (p.user) {
      const u = document.createElement("div");
      u.className = "item-text";
      u.textContent = p.user;
      main.appendChild(u);
    }

    const secret = document.createElement("div");
    secret.className = "item-text pw-secret";
    secret.textContent = "••••••••";
    main.appendChild(secret);

    if (p.totp) {
      let cfg = null;
      try { cfg = Totp.parse(p.totp); } catch (e) {}
      const row = document.createElement("div");
      row.className = "item-text totp-row";
      const codeEl = document.createElement("span");
      codeEl.className = "totp-code";
      codeEl.textContent = cfg ? "••• •••" : t("pwTotpBad");
      const left = document.createElement("span");
      left.className = "totp-left";
      row.append(codeEl, left);
      main.appendChild(row);
      if (cfg) totpItems.push({ cfg, codeEl, left, counter: -1, value: "" });
    }
    if (p.url) {
      const w = document.createElement("div");
      w.className = "item-sub";
      w.textContent = p.url;
      main.appendChild(w);
    }
    if (p.note) {
      const n = document.createElement("div");
      n.className = "item-sub";
      n.textContent = p.note;
      main.appendChild(n);
    }

    let shownSecret = false;
    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.append(
      iconBtn(ICONS.eye, t("pwShow"), "", () => {
        shownSecret = !shownSecret;
        secret.textContent = shownSecret ? p.password : "••••••••";
      }),
      iconBtn(ICONS.copy, t("pwCopy"), "", () => copySecret(p.password)),
      ...(p.totp ? [iconBtn(ICONS.copy, t("pwTotpCopy"), "", async () => {
        try { copySecret(await Totp.code(Totp.parse(p.totp))); } catch (e) { notice(t("pwTotpBad")); }
      })] : []),
      iconBtn(ICONS.edit, t("edit"), "", () => {
        editingPwId = p.id;
        $("pw-title").value = p.title;
        $("pw-user").value = p.user;
        $("pw-pass").value = p.password;
        $("pw-totp").value = p.totp;
        $("pw-url").value = p.url;
        $("pw-note").value = p.note;
        setPwFormMode();
        updatePwMeter();
        $("pw-form").scrollIntoView({ behavior: "smooth", block: "center" });
      }),
      iconBtn(ICONS.trash, t("delete"), "del", async () => {
        if (!confirm(t("pwDelConfirm"))) return;
        await Vault.deletePassword(p.id);
        if (editingPwId === p.id) resetPwForm();
        await renderPasswords();
      })
    );

    li.append(main, actions);
    list.appendChild(li);
  });
  startTotp();
}

async function copySecret(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    return notice(t("pwCopyFail"));
  }
  notice(t("pwCopied"));
  clearTimeout(clipTimer);
  clipTimer = setTimeout(() => {
    try { navigator.clipboard.writeText(""); } catch (e) {}
  }, 30000);
}

function clearPasswordsUI() {
  pwCache = [];
  totpItems = [];
  clearInterval(totpTimer);
  totpTimer = null;
  if ($("pw-list")) $("pw-list").innerHTML = "";
  resetPwForm();
  $("pw-search").value = "";
}

$("pw-pass").addEventListener("input", updatePwMeter);

$("pw-toggle").addEventListener("click", () => {
  const hidden = $("pw-pass").type === "password";
  $("pw-pass").type = hidden ? "text" : "password";
  $("pw-toggle").textContent = hidden ? t("pwHide") : t("pwShow");
});

$("pw-len").addEventListener("input", () => {
  $("pw-len-val").textContent = $("pw-len").value;
});

$("pw-generate").addEventListener("click", () => {
  try {
    $("pw-pass").value = PwTools.generate(Number($("pw-len").value), {
      lower: $("pw-o-lower").checked,
      upper: $("pw-o-upper").checked,
      digits: $("pw-o-digits").checked,
      symbols: $("pw-o-symbols").checked,
    });
  } catch (e) {
    return notice(t("pwNoType"));
  }
  $("pw-pass").type = "text";
  $("pw-toggle").textContent = t("pwHide");
  updatePwMeter();
});

$("pw-search").addEventListener("input", drawPasswords);
$("pw-cancel").addEventListener("click", resetPwForm);
$("go-notes-3").addEventListener("click", () => showPage("notes"));

$("pw-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!Vault.isUnlocked()) return;

  const entry = {
    title: $("pw-title").value.trim(),
    user: $("pw-user").value.trim(),
    password: $("pw-pass").value,
    totp: $("pw-totp").value.trim(),
    url: $("pw-url").value.trim(),
    note: $("pw-note").value.trim(),
  };
  if (!entry.title) return notice(t("pwNeedTitle"));
  if (!entry.password) return notice(t("pwNeedPass"));
  if (entry.totp) { try { Totp.parse(entry.totp); } catch (err) { return notice(t("pwTotpBad")); } }

  $("pw-save").disabled = true;
  try {
    if (editingPwId) await Vault.updatePassword(editingPwId, entry);
    else await Vault.addPassword(entry);
    resetPwForm();
    await renderPasswords();
  } catch (err) {
    notice(errText(err));
  } finally {
    $("pw-save").disabled = false;
  }
});

// ---------- Search (notes, files, passwords; everything stays on this device) ----------
let searchTimer = null;
let searchSeq = 0;

function searchSection(box, title, rows, onClick) {
  if (!rows.length) return;
  const h = document.createElement("h4");
  h.textContent = title;
  const ul = document.createElement("ul");
  ul.className = "notes";
  rows.slice(0, 5).forEach((r) => {
    const li = document.createElement("li");
    const main = document.createElement("div");
    main.className = "item-main";
    const a = document.createElement("div");
    a.className = "item-title";
    a.textContent = r.title;
    main.appendChild(a);
    if (r.sub) {
      const b = document.createElement("div");
      b.className = "item-sub";
      b.textContent = r.sub;
      main.appendChild(b);
    }
    li.appendChild(main);
    li.addEventListener("click", () => onClick(r));
    ul.appendChild(li);
  });
  box.append(h, ul);
}

async function runSearch() {
  const q = $("global-search").value.trim().toLowerCase();
  const box = $("search-results");
  const seq = ++searchSeq;
  box.innerHTML = "";
  if (!q) return;

  if (!Vault.isUnlocked()) {
    const p = document.createElement("p");
    p.className = "muted center";
    p.textContent = t("searchLocked");
    box.appendChild(p);
    return;
  }

  const [notes, files, pws, contacts] = await Promise.all([
    Vault.listNotes(), Vault.listFiles(), Vault.listPasswords(), Vault.listRecords("contact"),
  ]);
  if (seq !== searchSeq) return; // a newer search started

  const snippet = (n) => {
    const i = n.text.toLowerCase().indexOf(q);
    return i < 0 ? n.text.slice(0, 60) : n.text.slice(Math.max(0, i - 20), i + 40);
  };

  const nRows = notes
    .filter((n) => (n.title + " " + n.text).toLowerCase().includes(q))
    .map((n) => ({ title: n.title || n.text.slice(0, 40), sub: snippet(n) }));
  const fRows = files
    .filter((f) => f.name.toLowerCase().includes(q))
    .map((f) => ({ title: f.name, sub: "" }));
  // Passwords: only title, username and website are searched; the secret itself is never matched or shown here
  const pRows = pws
    .filter((p) => (p.title + " " + p.user + " " + p.url).toLowerCase().includes(q))
    .map((p) => ({ title: p.title, sub: p.user }));

  const cRows = contacts
    .filter((c) => [c.name, c.phone, c.email, c.org].join(" ").toLowerCase().includes(q))
    .map((c) => ({ title: c.name, sub: c.phone || c.email || "" }));

  if (!nRows.length && !fRows.length && !pRows.length && !cRows.length) {
    const p = document.createElement("p");
    p.className = "muted center";
    p.textContent = t("searchNone");
    box.appendChild(p);
    return;
  }

  searchSection(box, t("notes"), nRows, () => {
    $("note-search").value = $("global-search").value.trim();
    showPage("notes");
    drawNotes();
  });
  searchSection(box, t("files"), fRows, () => showPage("files"));
  searchSection(box, t("contacts"), cRows, () => {
    $("ct-search").value = $("global-search").value.trim();
    showPage("contacts");
    drawContacts();
  });
  searchSection(box, t("passwords"), pRows, () => {
    $("pw-search").value = $("global-search").value.trim();
    showPage("passwords");
    drawPasswords();
  });
}

$("global-search").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(runSearch, 200);
});

function clearSearch() {
  searchSeq++;
  $("global-search").value = "";
  $("search-results").innerHTML = "";
}

// ---------- Notifications ----------
let notifCache = [];
let notifPoll = null;

function notifText(n) {
  const d = n.data || {};
  return t("n_" + n.kind, {
    plan: d.plan || "",
    email: d.email || "",
    label: d.label || "",
    subject: d.subject || "",
    expires: d.expires ? new Date(d.expires).toLocaleDateString() : "",
  });
}

function updateBell() {
  const unread = notifCache.filter((n) => !n.read_at).length;
  const b = $("bell-badge");
  b.textContent = unread > 9 ? "9+" : String(unread);
  b.classList.toggle("hidden", unread === 0);
}

function renderNotifications() {
  const list = $("notif-list");
  list.innerHTML = "";

  if (!notifCache.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t("notifNone");
    list.appendChild(li);
    return;
  }

  notifCache.forEach((n) => {
    const li = document.createElement("li");
    if (!n.read_at) li.classList.add("unread");

    const main = document.createElement("div");
    main.className = "item-main";
    const txt = document.createElement("div");
    txt.className = "item-text";
    txt.textContent = notifText(n);
    const sub = document.createElement("div");
    sub.className = "item-sub";
    sub.textContent = fmtDate(n.created_at);
    main.append(txt, sub);

    li.appendChild(main);
    li.addEventListener("click", async () => {
      if (!n.read_at) {
        n.read_at = new Date().toISOString();
        updateBell();
        renderNotifications();
        await sb.from("notifications").update({ read_at: n.read_at }).eq("id", n.id);
      }
      if (n.kind === "request_new") showPage("profile");
      if (n.kind === "ticket_new" || n.kind === "ticket_reply") showPage("support");
    });
    list.appendChild(li);
  });
}

async function loadNotifications() {
  if (!currentUser) return;
  const { data, error } = await sb
    .from("notifications")
    .select("id,kind,data,read_at,created_at")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) return;
  notifCache = data || [];
  updateBell();
  if (!$("page-notifications").classList.contains("hidden")) renderNotifications();
}

function startNotifPolling() {
  stopNotifPolling();
  loadNotifications();
  notifPoll = setInterval(() => {
    if (!document.hidden) loadNotifications();
  }, 60000);
}

function stopNotifPolling() {
  clearInterval(notifPoll);
  notifPoll = null;
  notifCache = [];
  updateBell();
}

$("bell-btn").addEventListener("click", () => showPage("notifications"));

$("notif-read-all").addEventListener("click", async () => {
  if (!notifCache.some((n) => !n.read_at)) return;
  const now = new Date().toISOString();
  const { error } = await sb.from("notifications").update({ read_at: now }).is("read_at", null);
  if (error) return notice(error.message);
  notifCache.forEach((n) => { if (!n.read_at) n.read_at = now; });
  updateBell();
  renderNotifications();
});

$("notif-delete-all").addEventListener("click", async () => {
  if (!notifCache.length || !confirm(t("notifDeleteConfirm"))) return;
  const { error } = await sb.from("notifications").delete().in("id", notifCache.map((n) => n.id));
  if (error) return notice(error.message);
  notifCache = [];
  updateBell();
  renderNotifications();
});

// ---------- Start ----------
Object.assign(I18N.en, I18N_APPS.en);
Object.assign(I18N.si, I18N_APPS.si);
initApps();
initBackup();
initShare();
initPwa();
initAi();
initSupport();
initAccount();

sb.auth.onAuthStateChange((_event, session) => {
  if (recoveryActive || passwordChangeBusy) return;
  setTimeout(() => showView(session), 0);
});

lang = load("atlas-lang") === "si" ? "si" : "en";

applyTheme(
  load("atlas-theme") === "light" ? "light" : "dark"
);

applyI18n();