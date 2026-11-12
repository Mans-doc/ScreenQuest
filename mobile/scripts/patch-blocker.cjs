// Pinned expo-app-blocker 0.1.78: add server-deadline enforcement and child authorization.
// Reapplied on npm install; fail loudly if an upstream layout changes.
const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'../node_modules/expo-app-blocker');
function patch(file,marker,anchor,insert){const p=path.join(root,file);let s=fs.readFileSync(p,'utf8');if(s.includes(marker))return;if(!s.includes(anchor))throw new Error(`Blocker patch anchor missing: ${file}`);fs.writeFileSync(p,s.replace(anchor,insert));}
patch('android/src/main/java/expo/modules/appblocker/ExpoAppBlockerModule.kt','screenquest_deadline_ms','    Function("temporaryUnlockAndroid")',`    Function("setSessionDeadline") { timestamp: Double ->
      AppBlockerPrefs.get(context).edit().putLong("screenquest_deadline_ms", timestamp.toLong()).apply()
    }
    Function("temporaryUnlockAndroid")`);
patch('android/src/main/java/expo/modules/appblocker/TemporaryUnlockController.kt','screenquest_deadline_ms',`    private fun remainingMs(context: Context): Long =
      AppBlockerPrefs.get(context).getLong(KEY_REMAINING_MS, 0L).coerceAtLeast(0L)`, `    private fun remainingMs(context: Context): Long {
      val prefs = AppBlockerPrefs.get(context)
      if (prefs.contains("screenquest_deadline_ms")) {
        return (prefs.getLong("screenquest_deadline_ms", 0L) - System.currentTimeMillis()).coerceAtLeast(0L)
      }
      return prefs.getLong(KEY_REMAINING_MS, 0L).coerceAtLeast(0L)
    }`);
const swift='ios/ExpoAppBlockerModule.swift';
patch(swift,'requestChildAuthorization','    AsyncFunction("requestAuthorization")',`    AsyncFunction("requestChildAuthorization") { (promise: Promise) in
      Task {
        do {
          try await self.authCenter.requestAuthorization(for: .child)
          promise.resolve(["authorized": self.authCenter.authorizationStatus == .approved])
        } catch { promise.reject("CHILD_AUTHORIZATION", error.localizedDescription) }
      }
    }
    AsyncFunction("setSessionDeadline") { (timestamp: Double, promise: Promise) in
      self.stateQueue.async {
        let end = Date(timeIntervalSince1970: timestamp / 1000)
        self.cancelRelockActivity()
        self.sharedDefaults?.set(end, forKey: "screenquest.sessionDeadline")
        if end <= Date() {
          self.relockApps()
          promise.resolve(nil)
          return
        }
        let start = min(Date(), end.addingTimeInterval(-16 * 60))
        let components: Set<Calendar.Component> = [.year,.month,.day,.hour,.minute,.second]
        let schedule = DeviceActivitySchedule(
          intervalStart: Calendar.current.dateComponents(components, from: start),
          intervalEnd: Calendar.current.dateComponents(components, from: end), repeats: false)
        do {
          try self.activityCenter.startMonitoring(DeviceActivityName(self.unlockActivityName), during: schedule)
          DispatchQueue.main.async {
            self.store.shield.applications = nil
            self.store.shield.applicationCategories = nil
            self.store.shield.webDomains = nil
            promise.resolve(nil)
          }
        } catch {
          self.sharedDefaults?.removeObject(forKey: "screenquest.sessionDeadline")
          self.relockApps()
          promise.reject("DEADLINE_SCHEDULE", error.localizedDescription)
        }
      }
    }
    AsyncFunction("requestAuthorization")`);
patch(swift,'// ScreenQuest persisted deadline','  private func checkAndApplyUnlockState() {',`  private func checkAndApplyUnlockState() {
    // ScreenQuest persisted deadline, independent of the JavaScript process.
    if let end = sharedDefaults?.object(forKey: "screenquest.sessionDeadline") as? Date {
      if end > Date() {
        DispatchQueue.main.async {
          self.store.shield.applications = nil
          self.store.shield.applicationCategories = nil
          self.store.shield.webDomains = nil
        }
      } else { self.relockApps() }
      return
    }`);
patch(swift,'// ScreenQuest clear deadline','    Function("clearAllBlocks") {',`    Function("clearAllBlocks") {
      // ScreenQuest clear deadline on explicit parent disable.
      self.sharedDefaults?.removeObject(forKey: "screenquest.sessionDeadline")`);
patch('targets/DeviceActivityMonitor/DeviceActivityMonitor.swift','// ScreenQuest wall-clock expiry','    super.intervalDidEnd(for: activity)',`    super.intervalDidEnd(for: activity)
    // ScreenQuest wall-clock expiry; ignore stale callbacks after an extension.
    if let end = sharedDefaults?.object(forKey: "screenquest.sessionDeadline") as? Date {
      guard Date() >= end else { return }
      clearUnlockState()
      reapplyBlockConfiguration()
      return
    }`);
console.log('ScreenQuest native deadline and child-authorization patches applied.');
const moduleFile='android/src/main/java/expo/modules/appblocker/ExpoAppBlockerModule.kt';
patch(moduleFile,'configurePolicySync','    Function("setSessionDeadline")',`    Function("configurePolicySync") { server: String, token: String ->
      AppBlockerPrefs.get(context).edit().putString("screenquest_policy_server", server).putString("screenquest_policy_token", token).apply()
    }
    Function("setSessionDeadline")`);
const service='android/src/main/java/expo/modules/appblocker/AppBlockerService.kt';
patch(service,'private val policySync','  private val handler = Handler(Looper.getMainLooper())','  private val handler = Handler(Looper.getMainLooper())\n  private val policySync by lazy { PolicySync(this) }');
patch(service,'policySync.start()','    handler.post(pollRunnable)','    handler.post(pollRunnable)\n    policySync.start()');
patch(service,'policySync.stop()','    handler.removeCallbacks(pollRunnable)','    handler.removeCallbacks(pollRunnable)\n    policySync.stop()');
patch(service,'PolicySync.hasAccess(this)','  private fun tick() {','  private fun tick() {\n    if (!PolicySync.hasAccess(this)) { currentForeground = null; clearBlock(); return }');
fs.copyFileSync(path.join(__dirname,'../native/PolicySync.kt'),path.join(root,'android/src/main/java/expo/modules/appblocker/PolicySync.kt'));
patch(swift,'Function("setRequiredTask")','    AsyncFunction("setSessionDeadline")',`    Function("setRequiredTask") { (title: String) in
      self.sharedDefaults?.set(title, forKey: "screenquest.requiredTask")
    }
    AsyncFunction("setSessionDeadline")`);
patch('targets/ShieldConfiguration/ShieldConfigurationExtension.swift','screenquest.requiredTask','    let subtitle = shieldSubtitle.replacingOccurrences',`    let requiredTask = UserDefaults(suiteName: appGroupIdentifier)?.string(forKey: "screenquest.requiredTask") ?? shieldSubtitle
    let subtitle = requiredTask.replacingOccurrences`);
