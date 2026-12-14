import SwiftUI
import CoreLocation
import UIKit

@MainActor
final class Recorder: NSObject, ObservableObject, @MainActor CLLocationManagerDelegate {
    @Published private(set) var current: Track?
    @Published private(set) var archive = [Track]()
    @Published private(set) var preview = [Sample]()
    @Published private(set) var waiting = false
    @Published private(set) var reduced = false
    @Published private(set) var error: String?
    @Published private(set) var problem = false
    @Published private(set) var missed = false
    private var journal: Journal?
    private var manager: CLLocationManager?
    var running: Bool { manager != nil && !waiting && current?.recording == true }

    override init() {
        super.init()
        open()
    }

    func open() {
        guard manager == nil else { return }
        do {
            journal = nil
            let dir = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                                  appropriateFor: nil, create: true)
            journal = try Journal(directory: dir.appendingPathComponent("TMAR", isDirectory: true))
            try refresh()
            error = nil
            problem = false
        } catch { failed() }
    }
    private func refresh() throws {
        guard let journal else { throw Journal.Failure.state }
        current = try journal.current()
        archive = try journal.tracks(saved: true)
        preview = try current.map { try journal.samples($0.id) } ?? []
    }
    private func failed() {
        disconnect()
        problem = true
        error = "Registrazione ferma. Scrittura o lettura non riuscita. Controlla lo spazio libero e riapri l’archivio per recuperare i punti confermati."
    }
    func start() {
        guard UIApplication.shared.applicationState == .active, manager == nil, !problem else { return }
        error = nil
        missed = false
        let m = CLLocationManager()
        manager = m
        waiting = true
        m.delegate = self
        if m.authorizationStatus == .notDetermined {
            m.requestWhenInUseAuthorization()
        } else { authorize(m) }
    }
    private func authorize(_ m: CLLocationManager) {
        guard manager === m else { return }
        switch m.authorizationStatus {
        case .authorizedAlways, .authorizedWhenInUse:
            reduced = m.accuracyAuthorization == .reducedAccuracy
            guard waiting else { return }
            // A permission prompt may still cover the app. Wait until it is active.
            guard UIApplication.shared.applicationState == .active else { return }
            guard let journal else { failed(); return }
            do {
                try journal.start(Date().ms)
                try refresh()
            } catch { failed(); return }
            waiting = false
            m.activityType = .fitness
            m.desiredAccuracy = kCLLocationAccuracyBest
            m.distanceFilter = kCLDistanceFilterNone
            m.pausesLocationUpdatesAutomatically = false
            m.showsBackgroundLocationIndicator = true
            m.allowsBackgroundLocationUpdates = true
            m.startUpdatingLocation()
        case .notDetermined: break
        default:
            interrupt("Posizione non disponibile. Consenti la posizione mentre usi l’app nelle impostazioni di iPhone.")
        }
    }
    func scene(_ phase: ScenePhase) {
        guard waiting, let m = manager else { return }
        if phase == .active { authorize(m) }
        if phase == .background { disconnect() }
    }
    private func disconnect() {
        let m = manager
        manager = nil
        m?.delegate = nil
        m?.stopUpdatingLocation()
        m?.allowsBackgroundLocationUpdates = false
        waiting = false
        reduced = false
        missed = false
    }
    func end(save: Bool) {
        disconnect()
        error = nil
        guard current != nil, let journal else { return }
        do {
            try journal.end(Date().ms, save: save)
            try refresh()
        } catch { failed() }
    }
    private func interrupt(_ reason: String) {
        end(save: false)
        if !problem { error = reason }
    }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { authorize(manager) }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard manager === self.manager, running, let journal else { return }
        let fixes = locations.map { loc in
            Fix(ms: loc.timestamp.ms, lat: loc.coordinate.latitude, lon: loc.coordinate.longitude,
                accuracy: loc.horizontalAccuracy, altitude: loc.verticalAccuracy >= 0 ? loc.altitude : nil)
        }
        do {
            let n = try journal.append(fixes, now: Date().ms)
            guard n > 0 else { return }
            missed = false
            current = try journal.current()
            if UIApplication.shared.applicationState == .active, let t = current {
                preview = try journal.samples(t.id)
            }
            #if TMAR_SIM_QA && targetEnvironment(simulator)
            Driver.committed(n)
            #endif
        } catch { failed() }
    }
    func visible() {
        if let t = current, !problem {
            do { preview = try journal?.samples(t.id) ?? [] } catch { failed() }
        }
    }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard manager === self.manager else { return }
        if (error as? CLError)?.code == .locationUnknown { missed = true; return }
        interrupt("Posizione interrotta da iOS. Controlla il permesso GPS e riprova.")
    }
    func locationManagerDidPauseLocationUpdates(_ manager: CLLocationManager) {
        if manager === self.manager { interrupt("iOS ha sospeso la posizione. Riprendi la traccia quando sei pronto.") }
    }
    func remove(_ track: Track) throws {
        guard let journal, track.saved, !problem, !running, !waiting else { throw Journal.Failure.state }
        try journal.removeSaved(track.id)
        archive.removeAll { $0.id == track.id }
    }
    func export(_ track: Track, part: Int) throws -> Data {
        guard let journal, !problem else { throw Journal.Failure.storage }
        return try journal.gpx(track, part: part)
    }
}
