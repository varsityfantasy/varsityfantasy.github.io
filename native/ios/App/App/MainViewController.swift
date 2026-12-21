import UIKit
import Capacitor

class MainViewController: CAPBridgeViewController {

    // Capacitor would otherwise replace AppDelegate as the notification delegate
    // when the bridge loads, and foreground banners would not show.
    override func instanceDescriptor() -> InstanceDescriptor {
        let descriptor = super.instanceDescriptor()
        descriptor.handleApplicationNotifications = false
        return descriptor
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(VarsityNativePlugin())
    }
}
