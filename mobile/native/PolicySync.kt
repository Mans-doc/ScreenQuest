package expo.modules.appblocker

import android.content.Context
import android.os.Handler
import android.os.Looper
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import org.json.JSONObject

// The device token can only read this device's policy and acknowledge it; it cannot
// read media, create rewards, or change parent rules. Stored in app-private prefs.
class PolicySync(private val context: Context) {
  private val executor = Executors.newSingleThreadScheduledExecutor()
  private val main = Handler(Looper.getMainLooper())
  fun start() { executor.scheduleWithFixedDelay({ fetch() }, 0, 15, TimeUnit.SECONDS) }
  fun stop() { executor.shutdownNow() }
  private fun connection(path: String): HttpURLConnection? {
    val prefs = AppBlockerPrefs.get(context)
    val base = prefs.getString("screenquest_policy_server", null) ?: return null
    val token = prefs.getString("screenquest_policy_token", null) ?: return null
    val url = URL(base + "/api/" + path)
    if (url.protocol != "https" && url.protocol != "http") return null
    return (url.openConnection() as HttpURLConnection).apply {
      connectTimeout = 5000; readTimeout = 5000
      setRequestProperty("Authorization", "Bearer " + token)
      setRequestProperty("X-ScreenQuest-Client", "expo")
    }
  }
  private fun fetch() {
    try {
      val request = connection("device-policy") ?: return
      val json = try { if (request.responseCode != 200) return; JSONObject(request.inputStream.bufferedReader().use { it.readText() }) } finally { request.disconnect() }
      val enabled = json.getBoolean("enabled")
      val apps = json.getJSONArray("apps")
      val packages = if (enabled) (0 until apps.length()).map { apps.getString(it) } else emptyList()
      // No general inventory or account token is transmitted by this service.
      AppBlockerPrefs.setBlockedPackages(context, packages)
      AppBlockerPrefs.get(context).edit()
        .putLong("screenquest_deadline_ms", if (enabled) json.getLong("deadline") else 0L)
        .putString("overlay_text", json.getString("title"))
        .putString("notification_text", json.getString("title"))
        .apply()
      val ack = connection("device-policy-ack") ?: return
      try {
        ack.requestMethod = "POST"; ack.doOutput = true
        ack.setRequestProperty("Content-Type", "application/json")
        val state = if (!enabled) "disabled" else if (hasAccess(context)) "active" else "permissions_required"
        val body = JSONObject().put("revision", json.getInt("revision")).put("state", state).toString()
        ack.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
        ack.responseCode
      } finally { ack.disconnect() }
    } catch (_: Exception) { /* Keep the last authorized policy and deadline offline. */ }
  }
  companion object {
    fun hasAccess(context: Context): Boolean {
      if (!android.provider.Settings.canDrawOverlays(context)) return false
      val ops = context.getSystemService(Context.APP_OPS_SERVICE) as android.app.AppOpsManager
      return ops.checkOpNoThrow(android.app.AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), context.packageName) == android.app.AppOpsManager.MODE_ALLOWED
    }
  }
}
