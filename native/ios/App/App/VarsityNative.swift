import Foundation
import UIKit
import UserNotifications
import Capacitor

/// Native features exposed to the web layer as `Capacitor.Plugins.VarsityNative`.
///
/// Events: `pushToken` ({ token }) and `pushError` ({ message }).
@objc(VarsityNativePlugin)
class VarsityNativePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "VarsityNativePlugin"
    let jsName = "VarsityNative"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestPush", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getPushToken", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setBadge", returnType: CAPPluginReturnPromise)
    ]

    private static let pushTokenKey = "VarsityPushToken"

    override func load() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handlePushRegistration(_:)),
            name: .capacitorDidRegisterForRemoteNotifications,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handlePushFailure(_:)),
            name: .capacitorDidFailToRegisterForRemoteNotifications,
            object: nil
        )
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: - Share

    /// share({ title?, text?, url? }) -> { completed, activityType }
    /// Resolves when the share sheet closes; `completed` is false if the user cancelled.
    @objc func share(_ call: CAPPluginCall) {
        let title = call.getString("title") ?? ""
        let text = call.getString("text") ?? ""
        let urlString = call.getString("url") ?? ""

        var values: [Any] = []
        if !text.isEmpty {
            values.append(text)
        }
        if !urlString.isEmpty {
            guard let url = URL(string: urlString), url.scheme != nil else {
                call.reject("Invalid url")
                return
            }
            values.append(url)
        }
        if values.isEmpty && !title.isEmpty {
            values.append(title)
        }
        guard !values.isEmpty else {
            call.reject("Provide a title, text or url to share")
            return
        }

        DispatchQueue.main.async { [weak self] in
            guard let root = self?.bridge?.viewController else {
                call.reject("No view controller to present from")
                return
            }

            // Present from the top so an already open native screen doesn't block the sheet.
            var presenter: UIViewController = root
            while let next = presenter.presentedViewController, !next.isBeingDismissed {
                presenter = next
            }

            let items = values.map { ShareItem(value: $0, subject: title) }
            let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
            sheet.completionWithItemsHandler = { activityType, completed, _, error in
                if let error = error {
                    call.reject(error.localizedDescription)
                    return
                }
                call.resolve([
                    "completed": completed,
                    "activityType": activityType?.rawValue ?? ""
                ])
            }

            // iPad presents this as a popover and crashes without a source.
            if let popover = sheet.popoverPresentationController, let sourceView = presenter.view {
                popover.sourceView = sourceView
                popover.sourceRect = CGRect(x: sourceView.bounds.midX, y: sourceView.bounds.midY, width: 0, height: 0)
                popover.permittedArrowDirections = []
            }

            presenter.present(sheet, animated: true, completion: nil)
        }
    }

    // MARK: - Push

    /// requestPush() -> { granted }
    /// The device token arrives later through the `pushToken` event.
    @objc func requestPush(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, error in
            if let error = error {
                call.reject(error.localizedDescription)
                return
            }
            guard granted else {
                call.resolve(["granted": false])
                return
            }
            DispatchQueue.main.async {
                UIApplication.shared.registerForRemoteNotifications()
                call.resolve(["granted": true])
            }
        }
    }

    /// getPushToken() -> { token }, an empty string until APNs has issued one.
    @objc func getPushToken(_ call: CAPPluginCall) {
        let token = UserDefaults.standard.string(forKey: VarsityNativePlugin.pushTokenKey) ?? ""
        call.resolve(["token": token])
    }

    @objc private func handlePushRegistration(_ notification: Notification) {
        guard let deviceToken = notification.object as? Data else {
            notifyListeners("pushError", data: ["message": "Unreadable device token"], retainUntilConsumed: true)
            return
        }
        let token = deviceToken.map { String(format: "%02x", $0) }.joined()
        UserDefaults.standard.set(token, forKey: VarsityNativePlugin.pushTokenKey)
        notifyListeners("pushToken", data: ["token": token], retainUntilConsumed: true)
    }

    @objc private func handlePushFailure(_ notification: Notification) {
        let message = (notification.object as? Error)?.localizedDescription ?? "Push registration failed"
        notifyListeners("pushError", data: ["message": message], retainUntilConsumed: true)
    }

    // MARK: - Badge

    /// setBadge({ count })
    @objc func setBadge(_ call: CAPPluginCall) {
        guard let count = call.getInt("count"), count >= 0 else {
            call.reject("count must be zero or more")
            return
        }
        AppBadge.set(count) { error in
            if let error = error {
                call.reject(error.localizedDescription)
            } else {
                call.resolve()
            }
        }
    }
}

/// App icon badge, using the API that matches the running iOS version.
enum AppBadge {
    static func set(_ count: Int, completion: ((Error?) -> Void)? = nil) {
        if #available(iOS 16.0, *) {
            UNUserNotificationCenter.current().setBadgeCount(count, withCompletionHandler: completion)
        } else {
            DispatchQueue.main.async {
                UIApplication.shared.applicationIconBadgeNumber = count
                completion?(nil)
            }
        }
    }
}

/// Wraps a shared value so Mail and similar targets get the title as their subject.
private final class ShareItem: NSObject, UIActivityItemSource {
    private let value: Any
    private let subject: String

    init(value: Any, subject: String) {
        self.value = value
        self.subject = subject
        super.init()
    }

    func activityViewControllerPlaceholderItem(_ activityViewController: UIActivityViewController) -> Any {
        return value
    }

    func activityViewController(_ activityViewController: UIActivityViewController,
                                itemForActivityType activityType: UIActivity.ActivityType?) -> Any? {
        return value
    }

    func activityViewController(_ activityViewController: UIActivityViewController,
                                subjectForActivityType activityType: UIActivity.ActivityType?) -> String {
        return subject
    }
}
