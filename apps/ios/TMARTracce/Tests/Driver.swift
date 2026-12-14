#if TMAR_SIM_QA && targetEnvironment(simulator)
import Foundation
import UIKit

// Compiled only by Tests/check.py for an isolated simulator with synthetic coordinates.
@MainActor
enum Driver {
    static let dir = URL.documentsDirectory
    static var backgroundPoints = 0
    static var timer: Timer?
    static func committed(_ n: Int) {
        if UIApplication.shared.applicationState == .background {
            backgroundPoints += n
            write("background", "\(backgroundPoints)")
        }
    }
    static func write(_ name: String, _ s: String) {
        try! Data(s.utf8).write(to: dir.appendingPathComponent(name), options: .atomic)
    }
    static func attach(_ r: Recorder) {
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { _ in
            Task { @MainActor in
                guard UIApplication.shared.applicationState == .active else { return }
                let url = dir.appendingPathComponent("step")
                guard let cmd = try? String(contentsOf: url, encoding: .utf8) else { return }
                try! FileManager.default.removeItem(at: url)
                switch cmd {
                case "start": r.start()
                case "pause": r.end(save: false)
                case "finish": r.end(save: true)
                case "export":
                    let data = try! r.export(r.archive[0], part: 0)
                    try! data.write(to: dir.appendingPathComponent("export.gpx"), options: .atomic)
                case "state": break
                default: fatalError()
                }
                let state = r.running ? "running" : r.waiting ? "waiting" : r.current != nil ? "paused" : "idle"
                write("ack", state + (r.error != nil ? "-error" : ""))
            }
        }
    }
}
#endif
