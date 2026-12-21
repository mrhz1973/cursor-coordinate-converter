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
    @Published private(set) var locating = false
    @Published private(set) var position: Fix?
    @Published private(set) var course: Double?
    @Published private(set) var speed: Double?
    @Published private(set) var sampleMS: Int64 = 0
    @Published private(set) var ellipsoid: Double?
    @Published private(set) var verticalAccuracy: Double?
    @Published private(set) var trueCourse: Double?
    @Published private(set) var heading: CLHeading?
    @Published var compassEnabled = (UserDefaults.standard.object(forKey: "gpsCompass") as? Bool) ?? true {
        didSet {
            UserDefaults.standard.set(compassEnabled, forKey: "gpsCompass")
            updateCompass()
        }
    }
    func updateCompass() {
        guard let manager else { return }
        guard compassEnabled, !waiting, UIApplication.shared.applicationState == .active,
              CLLocationManager.headingAvailable() else {
            manager.stopUpdatingHeading()
            heading = nil
            return
        }
        manager.headingFilter = 1
        manager.startUpdatingHeading()
    }
    func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        guard manager === self.manager, compassEnabled, UIApplication.shared.applicationState == .active else { return }
        heading = newHeading.headingAccuracy >= 0 ? newHeading : nil
    }
    func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool { false }
    @Published var selected: Int64?
    var onMap: Track? { current ?? archive.first { $0.id == selected } }
    var fresh: Bool {
        guard let p = position else { return false }
        return (running || locating) && !missed && (-1000...15000).contains(Date().ms - p.ms)
    }
    private var journal: Journal?
    private var manager: CLLocationManager?
    private var waypointTimeout: Task<Void, Never>?
    private(set) var waypointStoppedAt: Int64 = 0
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
        sampleMS = try current.map { try journal.sampleDuration($0.id) } ?? 0
        archive = try journal.tracks(saved: true)
        preview = try current.map { try journal.samples($0.id) } ?? []
    }
    private func failed() {
        disconnect()
        problem = true
        error = "Registrazione ferma. Scrittura o lettura non riuscita. Controlla lo spazio libero e riapri l’archivio per recuperare i punti confermati."
    }
    func requestMapPosition() {
        guard current?.recording != true else { return }
        start(locateOnly: true)
    }

    func requestWaypointPosition() {
        guard current?.recording != true else { return }
        if let waypointTimeout {
            waypointTimeout.cancel()
        } else {
            guard manager == nil else { return }
            start(locateOnly: true)
            guard manager != nil, locating else { return }
        }
        // Bound the GPS session even if the map stops delivering updates.
        waypointTimeout = Task { [weak self] in
            do { try await Task.sleep(for: .seconds(21)) } catch { return }
            guard !Task.isCancelled else { return }
            self?.finishWaypointPosition()
        }
    }

    func finishWaypointPosition() {
        guard waypointTimeout != nil else { return }
        disconnect()
    }

    func keepWaypointPositionForNavigation() {
        waypointTimeout?.cancel()
        waypointTimeout = nil
    }

    func start(locateOnly: Bool = false) {
        if locateOnly, waypointTimeout != nil {
            keepWaypointPositionForNavigation()
            return
        }
        guard UIApplication.shared.applicationState == .active, manager == nil, !problem else { return }
        error = nil
        missed = false
        locating = locateOnly
        position = nil
        course = nil
        speed = nil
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
                if !locating {
                    try journal.start(Date().ms)
                    selected = nil
                    try refresh()
                }
            } catch { failed(); return }
            waiting = false
            m.activityType = .fitness
            m.desiredAccuracy = kCLLocationAccuracyBest
            m.distanceFilter = kCLDistanceFilterNone
            m.pausesLocationUpdatesAutomatically = false
            m.showsBackgroundLocationIndicator = true
            m.allowsBackgroundLocationUpdates = !locating
            m.startUpdatingLocation()
            updateCompass()
        case .notDetermined: break
        default:
            interrupt("Posizione non disponibile. Consenti la posizione mentre usi l’app nelle impostazioni di iPhone.")
        }
    }
    func scene(_ phase: ScenePhase) {
        if phase == .active { updateCompass() }
        else { manager?.stopUpdatingHeading(); heading = nil }
        if phase == .background && locating { disconnect(); return }
        guard waiting, let m = manager else { return }
        if phase == .active { authorize(m) }
        if phase == .background { disconnect() }
    }
    private func disconnect() {
        waypointTimeout?.cancel()
        waypointTimeout = nil
        let m = manager
        manager = nil
        locating = false
        position = nil
        speed = nil
        course = nil
        m?.delegate = nil
        m?.stopUpdatingHeading()
        heading = nil
        ellipsoid = nil
        verticalAccuracy = nil
        trueCourse = nil
        m?.stopUpdatingLocation()
        m?.allowsBackgroundLocationUpdates = false
        waiting = false
        reduced = false
        missed = false
    }
    func end(save: Bool) {
        let justLocation = locating
        if justLocation { waypointStoppedAt = Date().ms }
        disconnect()
        if justLocation { return }
        error = nil
        guard current != nil, let journal else { return }
        do {
            try journal.end(Date().ms, save: save)
            if save { selected = current?.id }
            try refresh()
        } catch { failed() }
    }
    private func interrupt(_ reason: String) {
        end(save: false)
        if !problem { error = reason }
    }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { authorize(manager) }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard manager === self.manager, !waiting, running || locating, let journal else { return }
        let now = Date().ms
        let ordered = locations.sorted { $0.timestamp < $1.timestamp }
        let fixes = ordered.map { loc in
            Fix(ms: loc.timestamp.ms, lat: loc.coordinate.latitude, lon: loc.coordinate.longitude,
                accuracy: loc.horizontalAccuracy, altitude: loc.verticalAccuracy >= 0 ? loc.altitude : nil)
        }
        do {
            let n = locating ? 0 : try journal.append(fixes, now: now)
            guard locating || n > 0 else { return }
            if !locating { sampleMS += journal.batchSampleMS }
            if let (loc, p) = zip(ordered, fixes).reversed().first(where: {
                $0.1.valid && $0.1.ms <= now + 1000 && $0.1.ms >= (self.position?.ms ?? 0) &&
                (self.locating ? $0.1.ms >= now - 15000 : $0.1.ms >= (self.current?.since ?? now))
            }) {
                position = p
                verticalAccuracy = loc.verticalAccuracy.isFinite && loc.verticalAccuracy >= 0 ? loc.verticalAccuracy : nil
                ellipsoid = verticalAccuracy != nil && loc.ellipsoidalAltitude.isFinite ? loc.ellipsoidalAltitude : nil
                trueCourse = (0..<360).contains(loc.course) ? loc.course : nil
                speed = loc.speed.isFinite && loc.speed >= 0 ? loc.speed : nil
                course = (0..<360).contains(loc.course) && (speed ?? 0) >= 0.8 ? loc.course : nil
            }
            if locating { missed = position == nil; return }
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
        if (error as? CLError)?.code == .headingFailure { heading = nil; return }
        if (error as? CLError)?.code == .locationUnknown { missed = true; return }
        interrupt("Posizione interrotta da iOS. Controlla il permesso GPS e riprova.")
    }
    func locationManagerDidPauseLocationUpdates(_ manager: CLLocationManager) {
        if manager === self.manager { interrupt("iOS ha sospeso la posizione. Riprendi la traccia quando sei pronto.") }
    }
    func mapBatch(id: Int64, after: Int64) throws -> [Sample] {
        guard let journal, onMap?.id == id, !problem else { throw Journal.Failure.state }
        return try journal.samples(id, limit: 2048, newest: false, after: after)
    }
    var canRename: Bool { !problem && !running && !waiting }
    func rename(_ id: Int64, to name: String?) throws {
        guard canRename, let journal, let index = archive.firstIndex(where: { $0.id == id }) else {
            throw Journal.Failure.state
        }
        // Publish only a committed edit. No GPS or preview refresh is needed.
        let updated = try journal.renameSaved(id, to: name)
        archive[index] = updated
    }
    func remove(_ track: Track) throws {
        guard let journal, track.saved, !problem, !running, !waiting else { throw Journal.Failure.state }
        try journal.removeSaved(track.id)
        archive.removeAll { $0.id == track.id }
        if selected == track.id { selected = nil }
    }
    func timing(_ track: Track) async throws -> TrackTiming {
        guard let journal, !problem else { throw Journal.Failure.storage }
        let value = try await journal.timing(track)
        guard self.journal === journal, !problem, archive.contains(where: { $0.id == track.id }) else {
            throw Journal.Failure.state
        }
        return value
    }
    func timing(_ track: Track, in minutes: ClosedRange<Int64>) async throws -> TrackWindow {
        guard let journal, !problem else { throw Journal.Failure.storage }
        let value = try await journal.timing(track, startMS: minutes.lowerBound, endMS: minutes.upperBound)
        guard self.journal === journal, !problem, archive.contains(where: { $0.id == track.id }) else {
            throw Journal.Failure.state
        }
        return value
    }
    func segmentPage(_ index: SegmentIndex, page: Int) async throws -> [TrackSegment] {
        guard let journal, !problem else { throw Journal.Failure.storage }
        let rows = try await journal.segmentPage(index, page: page)
        guard self.journal === journal, !problem, archive.contains(where: { $0.id == index.trackID }) else {
            throw Journal.Failure.state
        }
        return rows
    }
    func export(_ track: Track, part: Int) throws -> Data {
        guard let journal, !problem else { throw Journal.Failure.storage }
        return try journal.gpx(track, part: part)
    }
}
