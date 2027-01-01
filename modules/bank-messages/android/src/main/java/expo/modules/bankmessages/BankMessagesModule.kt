package expo.modules.bankmessages

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.provider.Telephony.Sms
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Reads messages that banks may have sent. What people write to each other stays out of the rest
 * of the app: only messages from a named sender, such as "JX-HDFCBK-S", are handed over, and
 * those come from businesses.
 *
 * Never log, store or send a message here.
 */
class BankMessagesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("BankMessages")

    /** Messages received since `since` (milliseconds), newest first. */
    AsyncFunction("read") { since: Double ->
      if (context.checkSelfPermission(Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) {
        throw Exceptions.MissingPermissions(Manifest.permission.READ_SMS)
      }
      val messages = mutableListOf<Map<String, Any>>()
      context.contentResolver.query(
        Sms.Inbox.CONTENT_URI,
        arrayOf(Sms._ID, Sms.ADDRESS, Sms.BODY, Sms.DATE),
        // A letter in the sender means a name rather than a phone number.
        "${Sms.DATE} >= ? AND ${Sms.ADDRESS} GLOB '*[A-Za-z]*' AND ${Sms.ADDRESS} NOT LIKE '%@%'",
        arrayOf(since.toLong().toString()),
        "${Sms.DATE} DESC"
      )?.use { cursor ->
        while (cursor.moveToNext()) {
          val date = cursor.getLong(3)
          messages.add(
            mapOf(
              // Android may use a number again after a message is deleted, so the time is added.
              "id" to "${cursor.getLong(0)}-$date",
              "sender" to (cursor.getString(1) ?: continue),
              "body" to (cursor.getString(2) ?: continue),
              "receivedAt" to date.toDouble()
            )
          )
        }
      }
      messages
    }
  }
}
