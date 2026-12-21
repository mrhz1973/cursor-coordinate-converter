import SwiftUI
import Combine
import CoreLocation
import UniformTypeIdentifiers
import UIKit

@main
struct TMARTracce: App {
    @StateObject private var recorder = Recorder()
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        WindowGroup {
            MapHome(rec: recorder)
                .preferredColorScheme(.dark)
                .tint(.mint)
                .onChange(of: phase) { _, new in
                    recorder.scene(new)
                    if new == .active { recorder.visible() }
                }
                #if TMAR_SIM_QA && targetEnvironment(simulator)
                .onAppear { Driver.attach(recorder) }
                #endif
        }
    }
}

private let navy = Color(red: 0.034, green: 0.079, blue: 0.135)
private let panel = Color(red: 0.065, green: 0.134, blue: 0.193)

private func distance(_ meters: Double?) -> String {
    guard let meters, meters.isFinite, meters >= 0 else { return "Non disponibile" }
    return meters < 1000 ? "\(Int(meters.rounded())) m" : String(format: "%.2f km", meters / 1000)
}
private func duration(_ ms: Int64) -> String {
    let seconds = ms / 1000
    return String(format: "%02lld:%02lld:%02lld", seconds / 3600, seconds / 60 % 60, seconds % 60)
}

private enum GPSField: Int, CaseIterable, Identifiable {
    case speed, distance, samples, count, altitude, accuracy, course, compass
    var id: Int { rawValue }
    var bit: Int { 1 << rawValue }
    var title: String {
        ["Velocità GPS","Distanza","Tempo campioni","Punti salvati","Quota GPS (ellissoide)",
         "Precisione orizzontale","Rotta GPS (N vero)","Bussola"][rawValue]
    }
    var compact: String {
        ["Velocità","Distanza","Campioni","Punti","Quota GPS","Precisione","Rotta","Bussola"][rawValue]
    }
}

private struct GPSMetrics: View {
    @ObservedObject var rec: Recorder
    let now: Date
    var compact = false
    var singleRow = false
    @AppStorage("gpsDisplayMask") private var mask = 255

    private func value(_ field: GPSField) -> String {
        let unknown = "—"
        let fresh = rec.fresh && (rec.position.map { now.ms - $0.ms <= 15000 } ?? false)
        switch field {
        case .distance: return distance(rec.current?.meters ?? 0)
        case .count: return (rec.current?.count ?? 0).formatted()
        case .samples: return duration(rec.sampleMS)
        case .compass:
            guard rec.compassEnabled else { return "Spenta" }
            guard CLLocationManager.headingAvailable() else { return "N/D" }
            guard let h = rec.heading, h.magneticHeading.isFinite, h.magneticHeading >= 0 else { return unknown }
            return "\(Int(h.magneticHeading.rounded()) % 360)° M"
        case .speed:
            guard fresh, let speed = rec.speed else { return unknown }
            return String(format:"%.1f km/h",speed * 3.6)
        case .accuracy:
            guard fresh, let p = rec.position else { return unknown }
            return String(format:"±%.1f m",p.accuracy)
        case .course:
            guard fresh, let course = rec.trueCourse else { return unknown }
            return "\(Int(course.rounded()) % 360)° T"
        case .altitude:
            guard fresh, let alt = rec.ellipsoid, let error = rec.verticalAccuracy else { return unknown }
            return compact ? String(format:"%.0f m",alt) : String(format:"%.1f ±%.1f m",alt,error)
        }
    }
    var body: some View {
        let fields = GPSField.allCases.filter { !compact || (mask & $0.bit) != 0 }
        if singleRow {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 4) { readings(fields) }
            }.fixedSize(horizontal: false, vertical: true)
        } else {
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(minimum: 0), spacing: 4), count: compact ? 4 : 2), spacing: 4) {
                readings(fields)
            }
        }
    }

    private func readings(_ fields: [GPSField]) -> some View {
        ForEach(fields) { field in
            let reading = value(field)
            VStack(alignment: .leading, spacing: 2) {
                Text(compact ? field.compact : field.title)
                    .font(compact ? .caption2.weight(.medium) : .caption)
                    .foregroundStyle(.secondary)
                Text(reading)
                    .font(compact ? .subheadline.bold() : .headline)
                    .monospacedDigit().foregroundStyle(field == .distance ? Color.mint : Color.white)
            }
            .lineLimit(1).minimumScaleFactor(0.62)
            .padding(.horizontal, compact ? 5 : 9).padding(.vertical, compact ? 4 : 8)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.white.opacity(0.065), in: RoundedRectangle(cornerRadius: 8))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(field.title).accessibilityValue(reading)
            .accessibilityIdentifier("metric-\(field.id)")
        }
    }
}

private struct GPSOptions: View {
    @ObservedObject var rec: Recorder
    @ObservedObject var map: GISMap
    @State private var enteredCartoKey = ""
    @State private var cartoMessage = ""
    @Environment(\.dismiss) private var dismiss
    @AppStorage("gpsDisplayMask") private var mask = 255
    var body: some View {
        NavigationStack {
            Form {
                Section("Sensori") {
                    Toggle("Bussola magnetica",isOn:$rec.compassEnabled)
                    Text("La bussola indica il nord magnetico (M). La rotta GPS è riferita al nord vero (T) e può mancare da fermo.").font(.footnote)
                }
                Section("Dati sulla mappa") {
                    ForEach(GPSField.allCases) { field in
                        Toggle(field.title, isOn: Binding(get: { mask & field.bit != 0 },
                            set: { mask = $0 ? mask | field.bit : mask & ~field.bit }))
                    }
                    Button("Mostra tutti i dati") { mask = 255 }
                }
                Section("CARTO Voyager") {
                    Text(map.hasCartoKey ? "Chiave configurata" : "Chiave richiesta per caricare la mappa online")
                    SecureField(map.hasCartoKey ? "Nuova chiave CARTO" : "Chiave CARTO", text: $enteredCartoKey)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                    Button("Salva chiave") {
                        if map.setCartoKey(enteredCartoKey) {
                            enteredCartoKey = ""
                            cartoMessage = "Chiave salvata. Seleziona CARTO Voyager in Livelli."
                        } else {
                            cartoMessage = "Impossibile salvare la chiave nel Portachiavi."
                        }
                    }.disabled(enteredCartoKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    if map.hasCartoKey {
                        Button("Rimuovi chiave", role: .destructive) {
                            cartoMessage = map.setCartoKey("") ? "Chiave rimossa." : "Impossibile rimuovere la chiave."
                        }
                    }
                    if !cartoMessage.isEmpty { Text(cartoMessage).font(.footnote) }
                }
                Section {
                    Text("Tempo REC esclude le pause. Tempo campioni somma gli intervalli fra punti dello stesso segmento. Il trattino indica un dato non disponibile.").font(.footnote)
                }
            }
            .navigationTitle("GPS e mappe").navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Fine") { dismiss() } }
        }
    }
}

struct MapHome: View {
    @ObservedObject var rec: Recorder
    @StateObject private var map = GISMap()
    @Environment(\.scenePhase) private var phase
    @State private var history = false
    @State private var confirm = false
    @State private var note = false
    @State private var options = false
    @Environment(\.verticalSizeClass) private var verticalSize
    private let beat = Timer.publish(every: 0.5, on: .main, in: .common).autoconnect()

    private var mapEdges: Edge.Set {
        if #available(iOS 27.1, *), verticalSize != .compact { return .horizontal }
        return []
    }

    private var idleTrack: some View {
        HStack(spacing: 0) {
            Button { rec.start() } label: {
                VStack(spacing: 2) {
                    Image(systemName: "record.circle").font(.system(size: 16, weight: .bold)).foregroundStyle(.red)
                    Text("Avvia")
                }
                .frame(width: 46, height: 44)
                .contentShape(Rectangle())
            }
            .accessibilityLabel("Avvia registrazione traccia")
            .accessibilityIdentifier("track-quick-start")
            Rectangle().fill(Color.mint.opacity(0.35)).frame(width: 1, height: 26)
            Button { setTrackPanel(true) } label: {
                VStack(spacing: 2) {
                    Image(systemName: "chevron.down").font(.system(size: 14, weight: .bold)).frame(height: 16)
                    Text("Apri")
                }
                .foregroundStyle(.mint)
                .frame(width: 44, height: 44)
                .contentShape(Rectangle())
            }
            .accessibilityLabel("Apri pannello traccia")
            .accessibilityIdentifier("track-panel-open")
        }
        .lineLimit(1).minimumScaleFactor(0.7)
        .buttonStyle(.plain).font(.caption2.bold())
        .background(navy, in: RoundedRectangle(cornerRadius: 11))
        .overlay(RoundedRectangle(cornerRadius: 11).stroke(Color.mint.opacity(0.48)).allowsHitTesting(false))
    }

    private var restoreTrack: some View {
        TimelineView(.periodic(from: .now, by: 1)) { tick in
            Button { setTrackPanel(true) } label: {
                VStack(spacing: 1) {
                    HStack(spacing: 4) {
                        if rec.running {
                            Circle().fill(Color.red).frame(width: 7, height: 7)
                        }
                        Text(rec.error != nil ? "Errore" : rec.waiting ? "Attesa" : rec.running ? "REC" : rec.current != nil ? "Pausa" : rec.locating ? "GPS" : "Traccia")
                            .font(.caption.bold())
                        Image(systemName: "chevron.down").font(.caption2.bold())
                    }
                    if let track = rec.current {
                        Text(duration(track.duration(at: tick.date.ms)))
                            .font(.caption2.bold()).monospacedDigit().foregroundStyle(.white)
                    }
                }
                .lineLimit(1).minimumScaleFactor(0.7)
                .frame(width: 82, height: 36)
                .foregroundStyle(rec.error != nil ? Color.orange : Color.mint)
                .background(navy, in: RoundedRectangle(cornerRadius: 11))
                .overlay(RoundedRectangle(cornerRadius: 11).stroke(Color.mint.opacity(0.48)))
                .frame(height: 44)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(rec.running ? "Apri pannello. Registrazione in corso" : "Apri pannello traccia")
            .accessibilityValue(rec.current.map { duration($0.duration(at: tick.date.ms)) } ?? "")
            .accessibilityIdentifier("track-panel-open")
        }
    }

    private func setTrackPanel(_ open: Bool) {
        map.panelOpen = open
        map.update(rec)
    }

    private var navigationData: some View {
        TimelineView(.periodic(from: .now, by: 1)) { tick in
            HStack(spacing: 6) {
                VStack(spacing: 1) {
                    HStack(spacing: 4) {
                        Circle().fill(rec.running ? Color.red : rec.fresh ? Color.mint : Color.orange)
                            .frame(width: 7, height: 7)
                        Text(rec.running ? "REC" : rec.locating ? "GPS" : "Pausa")
                    }
                    if let track = rec.current {
                        Text(duration(track.duration(at: tick.date.ms))).monospacedDigit()
                    }
                }.font(.caption.bold()).fixedSize()
                GPSMetrics(rec: rec, now: tick.date, compact: true, singleRow: true)
            }.padding(.horizontal, 8).padding(.vertical, 3).background(navy)
        }
    }

    private var trackPanel: some View {
        VStack(spacing: 6) {
            TimelineView(.periodic(from: .now, by: 1)) { tick in
                let recording = rec.current != nil
                let showData = recording || rec.locating
                VStack(spacing: 4) {
                    HStack(spacing: 6) {
                        HStack(spacing: 5) {
                            if rec.running {
                                Circle().fill(Color.red).frame(width: 9, height: 9)
                            }
                            Text(rec.running ? "REC" : recording ? "Pausa" : rec.locating ? "GPS" : "Traccia")
                                .foregroundStyle(rec.running ? Color.red : Color.mint)
                            if let track = rec.current {
                                Text(duration(track.duration(at: tick.date.ms))).monospacedDigit()
                            }
                        }.font(.subheadline.bold()).lineLimit(1).minimumScaleFactor(0.8)
                        Circle().fill(rec.fresh ? Color.mint : .gray).frame(width: 7, height: 7)
                        Text(status).font(.caption.weight(.semibold)).lineLimit(2).minimumScaleFactor(0.7)
                        Spacer(minLength: 0)
                        if !showData, let track = rec.onMap {
                            Text(distance(track.meters)).font(.subheadline.bold()).monospacedDigit()
                        }
                        Button { options = true } label: {
                            Image(systemName: "slider.horizontal.3").frame(width: 40,height: 40)
                        }.accessibilityLabel("Impostazioni GPS e mappe")
                        if !showData {
                            Button { note = true } label: {
                                Image(systemName: "info.circle").frame(width: 38, height: 40)
                            }.accessibilityLabel("Informazioni sulla mappa e sul GPS")
                        }
                        Button { setTrackPanel(false) } label: {
                            Image(systemName: "chevron.up")
                                .font(.subheadline.bold())
                                .frame(width: 42, height: 32)
                                .foregroundStyle(.white)
                                .background(panel, in: RoundedRectangle(cornerRadius: 10))
                                .frame(width: 44, height: 44).contentShape(Rectangle())
                        }
                        .accessibilityLabel("Riduci pannello traccia e mostra la barra GIS")
                        .accessibilityIdentifier("track-panel-minimize")
                    }
                    if showData {
                        GPSMetrics(rec: rec, now: tick.date, compact: true)
                    }
                }
            }
            if let error = rec.error {
                Text(error).font(.footnote).foregroundStyle(.orange)
            } else if rec.reduced {
                Text("Posizione approssimativa. Per orientarti attiva Posizione esatta.").font(.footnote).foregroundStyle(.orange)
            }
            HStack(spacing: 8) {
                button("Tracce", "list.bullet", .white, false) { history = true }
                if rec.problem {
                    button("Recupera", "arrow.clockwise", .orange) { rec.open() }
                } else if rec.waiting || rec.locating {
                    button(rec.waiting ? "Annulla" : "Ferma GPS", "stop.fill", .orange) { rec.end(save: false) }
                } else if rec.current != nil {
                    if rec.running {
                        button("Pausa", "pause.fill", .yellow) { rec.end(save: false) }
                    } else {
                        button("Riprendi", "play.fill", .mint) { rec.start() }
                    }
                    button("Termina", "stop.fill", .red) { confirm = true }
                } else {
                    button("Solo GPS", "location.fill", .cyan) { rec.start(locateOnly: true); map.recenter(rec) }
                    button("Avvia traccia", "record.circle", .mint) { rec.start() }
                }
                if rec.onMap != nil || rec.locating {
                    button(map.following ? "Ricentra" : "Segui", "location.viewfinder", .mint, false) {
                        rec.keepWaypointPositionForNavigation()
                        map.recenter(rec)
                    }.disabled(map.pointPicking || map.failed)
                } else {
                    button("Ricentra", "location.viewfinder", .mint, false) {
                        map.runTrackAction(.recenter, rec)
                    }.disabled(map.pointPicking || map.failed)
                }
            }
            HStack(spacing: 16) {
                Button(map.rangeActive ? "Chiudi R/B" : "R/B") { map.runTrackAction(.range, rec) }
                    .disabled(map.pointPicking)
                let title = map.waypointPending ? "Annulla attesa GPS" : "Salva waypoint"
                if map.rangeHasTarget {
                    Menu {
                        Button("Salva bersaglio R/B") { map.runTrackAction(.target, rec) }
                    } label: {
                        Text(title)
                    } primaryAction: {
                        map.runTrackAction(.waypoint, rec)
                    }
                } else {
                    Button(title) { map.runTrackAction(.waypoint, rec) }
                }
                Button(map.pointPicking ? "Annulla punto" : "Nuovo punto") { map.runTrackAction(.pick, rec) }
                    .disabled(map.rangeActive && !map.pointPicking)
            }
            .font(.subheadline)
            .frame(maxWidth: .infinity, alignment: .leading)
            .disabled(map.failed || rec.problem)
            if !map.trackToolStatus.isEmpty {
                Text(map.trackToolStatus).font(.footnote).foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            if rec.current == nil && rec.onMap != nil {
                HStack {
                    Menu("Inquadra traccia") {
                        Button("Intera traccia") { map.frameSavedTrack(rec, framing: .entire) }
                        Button("Vai alla partenza") { map.frameSavedTrack(rec, framing: .start) }
                        Button("Vai all’arrivo") { map.frameSavedTrack(rec, framing: .end) }
                    }
                    Spacer()
                    Button("Nascondi traccia salvata") { rec.selected = nil }
                }.font(.footnote)
            }
        }.padding(.horizontal, 12).padding(.top, 2).padding(.bottom, 9).background(navy)
    }

    var body: some View {
        VStack(spacing: 0) {
            if map.fullScreen {
                if rec.current != nil || rec.locating { navigationData }
            } else if map.panelOpen { trackPanel }
            ZStack {
                navy
                if let page = map.view {
                    MapDocument(page: page).id(ObjectIdentifier(page))
                        .ignoresSafeArea(.container, edges: mapEdges)
                }
                if map.failed {
                    VStack(spacing: 14) {
                        Text("Mappa non disponibile").font(.headline)
                        Text("Il GPS e il salvataggio restano indipendenti dalla mappa.").font(.footnote)
                        Button("Riapri la mappa") { map.load() }.buttonStyle(.borderedProminent)
                    }.padding().background(navy, in: RoundedRectangle(cornerRadius: 18))
                } else if !map.ready {
                    ProgressView("Apro GIS Tool…").padding().background(navy, in: RoundedRectangle(cornerRadius: 16))
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay(alignment: verticalSize == .compact ? .top : .topLeading) {
                if !map.panelOpen && !map.fullScreen {
                    Group {
                        if rec.current == nil && !rec.waiting && !rec.locating && !rec.problem && rec.error == nil {
                            idleTrack
                        } else {
                            restoreTrack
                        }
                    }.padding(.leading, verticalSize == .compact ? 0 : 7)
                }
            }
        }
        .background(navy.ignoresSafeArea())
        .overlay { if phase != .active { navy.ignoresSafeArea().overlay(Text("TMAR GIS Tool").font(.headline)) } }
        .onAppear {
            if map.view == nil { map.load() }
            #if TMAR_SIM_QA && targetEnvironment(simulator)
            Driver.map = map
            #endif
        }
        .statusBarHidden(map.fullScreen)
        .onChange(of: map.fullScreen) { _, full in
            if full && (rec.error != nil || rec.waiting || rec.problem) { map.fullScreen = false }
            map.update(rec)
        }
        .onChange(of: map.failed) { _, failed in
            if failed { map.fullScreen = false }
        }
        .onReceive(beat) { _ in
            if phase == .active && !history { map.update(rec) }
        }
        .onChange(of: phase) { _, state in
            if state == .background && !map.fullScreen && rec.current == nil && !rec.waiting && rec.error == nil {
                map.panelOpen = false
            }
            if state == .active { map.resume(rec) }
        }
        .onChange(of: rec.running) { _, running in
            // Only the start/resume transition expands the panel. Keep manual minimization during REC.
            if running {
                history = false
                map.panelOpen = true
                map.recenter(rec)
            }
        }
        .onChange(of: rec.error, initial: true) { _, error in
            if error != nil { map.fullScreen = false; setTrackPanel(true) }
        }
        .onChange(of: rec.selected) { _, value in
            if value != nil { history = false; map.recenter(rec) }
        }
        .sheet(isPresented: $options) { GPSOptions(rec: rec, map: map) }
        .sheet(isPresented: $history, onDismiss: { map.update(rec) }) {
            Home(rec: rec, close: { history = false })
        }
        .confirmationDialog("Terminare la registrazione?", isPresented: $confirm, titleVisibility: .visible) {
            Button(rec.current?.count == 0 ? "Termina senza punti" : "Termina e salva") { rec.end(save: true) }
            Button("Annulla", role: .cancel) {}
        }
        .alert("Orientarsi sulla mappa", isPresented: $note) {
            Button("Ho capito", role: .cancel) {}
        } message: {
            Text("La freccia indica la direzione del movimento. Il grigio indica una posizione passata. Trascina per esplorare e premi Segui per tornare al GPS.\n\nSolo GPS non salva e si ferma in background. Avvia traccia registra anche a schermo bloccato, finché non termini, metti in pausa o chiudi forzatamente l’app.\n\nGoogle e Bing caricano le immagini mancanti dal VPS con Tailscale. Anche il fornitore può dedurre l’area consultata. Per usare solo le immagini salvate, attiva la modalità offline nelle impostazioni GIS.")
        }
    }
    private var status: String {
        if rec.problem { return "GPS fermo" }
        if rec.waiting { return "Consenti la posizione" }
        if rec.current != nil && !rec.running { return "In pausa" }
        if rec.fresh, let p = rec.position {
            return p.accuracy <= 5 ? "GPS ottimo" : p.accuracy <= 15 ? "GPS buono" : p.accuracy <= 50 ? "GPS debole" : "GPS scarso"
        }
        if rec.position != nil || (rec.onMap?.count ?? 0) > 0 {
            return rec.running || rec.locating ? "Ultimo punto · attendo GPS" : "Ultimo punto salvato"
        }
        if rec.running || rec.locating { return "Cerco la posizione…" }
        return map.offline ? "Mappa offline · GPS spento" : "GPS spento"
    }
    private func button(_ title: String, _ icon: String, _ color: Color, _ filled: Bool = true,
                        action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 4) {
                Image(systemName: icon).font(.headline)
                Text(title).font(.caption.bold()).lineLimit(1).minimumScaleFactor(0.75)
            }
            .frame(minWidth: 52, maxWidth: .infinity, minHeight: 52)
            .foregroundStyle(filled ? Color.black : color)
            .background(filled ? color : panel, in: RoundedRectangle(cornerRadius: 14))
        }
    }
}

struct Home: View {
    @ObservedObject var rec: Recorder
    let close: () -> Void
    @State private var confirm = false
    @State private var hide = false
    @State private var archiveSearch = ""
    @Environment(\.scenePhase) private var phase

    private var matchingTracks: [Track] {
        rec.archive.filter { $0.matchesArchiveSearch(archiveSearch) }
    }
    private var state: String {
        if rec.problem { return "Registrazione ferma" }
        if rec.waiting { return "In attesa del permesso" }
        if rec.running { return "In registrazione" }
        return rec.current == nil ? "Pronto a partire" : "In pausa"
    }
    private func signal(_ date: Date) -> String {
        if !rec.running { return rec.current == nil ? "GPS spento" : "Punti salvati sul telefono" }
        guard let last = rec.preview.last?.fix, last.ms >= (rec.current?.since ?? 0) else { return "Cerco la posizione…" }
        if rec.missed || date.ms - last.ms > 15_000 { return "In attesa di un nuovo punto GPS" }
        return "GPS ±\(last.accuracy.formatted(.number.precision(.fractionLength(0)))) m"
    }
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    HStack {
                        Image(systemName: "point.topleft.down.to.point.bottomright.curvepath.fill")
                            .foregroundStyle(.mint)
                        Text("Registrazione GPS").font(.title2.bold())
                        Spacer()
                        Button("Mappa", action: close).buttonStyle(.bordered)
                    }
                    VStack(alignment: .leading, spacing: 12) {
                        Label(state, systemImage: rec.running ? "record.circle.fill" : "location.circle")
                            .font(.headline)
                            .foregroundStyle(rec.running ? Color.red : .mint)
                        TimelineView(.periodic(from: .now, by: 1)) { tick in
                            VStack(alignment: .leading, spacing: 6) {
                                Text(duration(rec.current?.duration(at: tick.date.ms) ?? 0))
                                    .font(.system(size: 52, weight: .medium, design: .rounded))
                                    .monospacedDigit().minimumScaleFactor(0.6).lineLimit(1)
                                Text(signal(tick.date)).font(.subheadline).foregroundStyle(.secondary)
                                GPSMetrics(rec: rec, now: tick.date)
                            }
                        }
                        if rec.reduced { Text("Posizione approssimativa. Attiva Posizione esatta per una traccia più precisa.").foregroundStyle(.orange) }
                        if !rec.preview.isEmpty {
                            Trace(points: rec.preview).frame(height: 130)
                            if (rec.current?.count ?? 0) > rec.preview.count {
                                Text("Anteprima degli ultimi \(rec.preview.count) punti").font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }.padding(20).background(panel, in: RoundedRectangle(cornerRadius: 22))
                    if let error = rec.error { Text(error).foregroundStyle(.orange) }
                    controls
                    Text(rec.running
                         ? "Puoi bloccare lo schermo o cambiare app. Lascia GIS Tool in background. Se la chiudi forzatamente, la registrazione si interrompe."
                         : "Avvia il GPS per registrare anche a schermo bloccato. Le tracce restano su questo iPhone. Esporta un GPX per conservarne una copia.")
                        .font(.footnote).foregroundStyle(.secondary)
                    Divider()
                    HStack {
                        Text("Tracce salvate").font(.title3.bold())
                        Spacer()
                        Text(rec.archive.count.formatted()).foregroundStyle(.secondary)
                    }
                    if rec.archive.isEmpty {
                        Text("Quando termini una traccia la trovi qui, pronta per l’esportazione in GPX.")
                            .foregroundStyle(.secondary)
                    } else {
                        TextField("Cerca per nome, numero o data", text: $archiveSearch)
                            .textFieldStyle(.roundedBorder)
                            .submitLabel(.search)
                            .autocorrectionDisabled()
                        let tracks = matchingTracks
                        if tracks.isEmpty {
                            Text("Nessuna traccia corrisponde alla ricerca.")
                                .foregroundStyle(.secondary)
                        }
                        LazyVStack(alignment: .leading, spacing: 12) {
                            ForEach(tracks) { track in
                                NavigationLink(value: track.id) {
                                    HStack {
                                        VStack(alignment: .leading, spacing: 6) {
                                            if let name = track.name {
                                                Text(verbatim: name).bold().lineLimit(2)
                                                Text(track.label)
                                            } else {
                                                Text(track.label).bold()
                                            }
                                            Text(track.archiveDateLabel)
                                            Text("\(distance(track.meters)) · \(track.count) punti")
                                                .foregroundStyle(.secondary)
                                        }
                                        Spacer()
                                        Image(systemName: "chevron.right")
                                    }.padding().background(panel, in: RoundedRectangle(cornerRadius: 16))
                                }
                            }
                        }
                    }
                }.padding(20)
            }
            .scrollDismissesKeyboard(.interactively)
            // An edit may remove the row from the current search results.
            .navigationDestination(for: Int64.self) { id in
                ExportView(trackID: id, rec: rec, close: close)
            }
            .background(navy.ignoresSafeArea())
            .toolbar(.hidden, for: .navigationBar)
            .confirmationDialog("Terminare la registrazione?", isPresented: $confirm, titleVisibility: .visible) {
                Button(rec.current?.count == 0 ? "Termina senza punti" : "Termina e salva") { rec.end(save: true) }
                Button("Annulla", role: .cancel) {}
            }
            .onChange(of: phase) { _, new in hide = new != .active }
            .overlay { if hide { navy.ignoresSafeArea().overlay(Text("TMAR Tracce").font(.headline)) } }
        }
    }

    @ViewBuilder private var controls: some View {
        VStack(spacing: 12) {
            if rec.problem {
                action("Riapri archivio", "arrow.clockwise", .orange) { rec.open() }
            } else if rec.locating {
                action("Ferma GPS", "stop.fill", .orange) { rec.end(save: false) }
            } else if rec.waiting {
                action("Annulla richiesta", "xmark", .orange) { rec.end(save: false) }
            } else {
                if rec.running {
                    action("Pausa", "pause.fill", .yellow) { rec.end(save: false) }
                } else {
                    action(rec.current == nil ? "Avvia traccia" : "Riprendi", "play.fill", .mint) { rec.start() }
                }
                if rec.current != nil {
                    Button { confirm = true } label: {
                        Label("Termina e salva", systemImage: "stop.fill").font(.headline)
                            .frame(maxWidth: .infinity, minHeight: 48)
                    }.buttonStyle(.bordered).tint(.white)
                }
            }
        }
    }
    private func stat(_ name: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(name).font(.caption).foregroundStyle(.secondary)
            Text(value).font(.title3.bold()).monospacedDigit()
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    private func action(_ title: String, _ icon: String, _ color: Color, _ run: @escaping () -> Void) -> some View {
        Button(action: run) {
            Label(title, systemImage: icon).font(.headline)
                .frame(maxWidth: .infinity, minHeight: 48).foregroundStyle(.black)
        }.buttonStyle(.borderedProminent).tint(color)
    }
}

struct Trace: View {
    let points: [Sample]
    var body: some View {
        Canvas { ctx, size in
            guard let first = points.first?.fix else { return }
            let factor = cos(first.lat * .pi / 180)
            let coords = points.map { p in
                let dx = (p.fix.lon - first.lon).remainder(dividingBy: 360)
                return CGPoint(x: dx * factor, y: first.lat - p.fix.lat)
            }
            let bounds = coords.reduce(CGRect.null) { $0.union(CGRect(origin: $1, size: .zero)) }
            let k = min((size.width - 26) / max(0.0001, bounds.width),
                        (size.height - 26) / max(0.0001, bounds.height))
            var line = Path()
            var last: Int?
            for (i, c) in coords.enumerated() {
                let p = CGPoint(x: (c.x - bounds.midX) * k + size.width / 2,
                                y: (c.y - bounds.midY) * k + size.height / 2)
                if points[i].segment != last { line.move(to: p) } else { line.addLine(to: p) }
                if i == coords.count - 1 || points[i].segment != last {
                    let dot = CGRect(x: p.x - 5, y: p.y - 5, width: 10, height: 10)
                    ctx.fill(Path(ellipseIn: dot), with: .color(i == coords.count - 1 ? .white : .mint))
                }
                last = points[i].segment
            }
            ctx.stroke(line, with: .color(.mint), style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))
        }.background(navy, in: RoundedRectangle(cornerRadius: 14)).accessibilityLabel("Anteprima della traccia")
    }
}

private let gpxType = UTType(filenameExtension: "gpx") ?? UTType(importedAs: "com.topografix.gpx", conformingTo: .xml)
private struct GPXFile: FileDocument {
    static var readableContentTypes: [UTType] { [gpxType] }
    var data: Data
    init(_ data: Data) { self.data = data }
    init(configuration: ReadConfiguration) throws { throw CocoaError(.fileReadUnsupportedScheme) }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper { FileWrapper(regularFileWithContents: data) }
}
private func waitTime(_ ms: Int64) -> String {
    duration(ms) + (ms % 1000 == 0 ? "" : String(format: ",%03lld", ms % 1000))
}

private struct GPSClock {
    private let formatter = DateFormatter()

    init(_ timeZone: TimeZone) {
        formatter.timeZone = timeZone
        formatter.dateFormat = "dd MMM yyyy HH:mm:ss.SSS xxx"
    }

    func stamp(_ ms: Int64) -> String {
        formatter.string(from: Date(timeIntervalSince1970: Double(ms) / 1000))
    }
}

private struct SegmentPageView: View {
    let rec: Recorder
    let index: SegmentIndex
    let page: Int
    @Environment(\.timeZone) private var timeZone
    @State private var rows: [TrackSegment]?
    @State private var unavailable = false

    var body: some View {
        let clock = GPSClock(timeZone)
        List {
            Section {
                Text(verbatim: "Traccia \(index.trackID) · Segmenti con punti \(index.count)").bold()
                if let range = index.range {
                    Text("Solo i punti nella fascia\nda \(clock.stamp(range.lowerBound))\na \(clock.stamp(range.upperBound))")
                } else {
                    Text("Intera traccia · \(timeZone.identifier)")
                }
                LabeledContent(index.range == nil ? "Distanza GPS totale" : "Distanza GPS nella fascia",
                               value: distance(index.meters))
                Text("La distanza GPS somma i tratti tra punti consecutivi dello stesso segmento, senza considerare la quota.")
                    .font(.footnote).foregroundStyle(.secondary)
                Text("Sono indicati i numeri originali dei segmenti con punti. Il tempo tra l’ultimo punto di un segmento e il primo del successivo non rivela la causa dell’interruzione.")
                    .font(.footnote).foregroundStyle(.secondary)
            }
            if let rows {
                ForEach(rows) { row in
                    VStack(alignment: .leading, spacing: 6) {
                        Text(verbatim: "Segmento \(row.number)").font(.headline)
                        if row.count == 1 {
                            Text("Unico punto · \(clock.stamp(row.firstMS))")
                        } else {
                            Text("\(row.count) punti")
                            Text("Primo · \(clock.stamp(row.firstMS))")
                            Text("Ultimo · \(clock.stamp(row.lastMS))")
                            Text("Dal primo all’ultimo · \(waitTime(row.lastMS - row.firstMS))")
                        }
                        Text("Distanza GPS · \(distance(row.meters))")
                        if let gap = row.gapMS {
                            Text("Dal segmento precedente · \(waitTime(gap))").bold()
                        }
                    }.font(.subheadline).monospacedDigit().accessibilityElement(children: .combine)
                }
            } else if unavailable {
                Text("Segmenti non disponibili. Riapri la traccia per riprovare.")
            } else {
                ProgressView("Lettura dei segmenti…")
            }
        }
        .task {
            do {
                let result = try await rec.segmentPage(index, page: page)
                if !Task.isCancelled { rows = result }
            } catch {
                if !Task.isCancelled { unavailable = true }
            }
        }
    }
}

private struct SegmentButton: View {
    let rec: Recorder
    let index: SegmentIndex
    @State private var presented = false
    @State private var page = 0

    var body: some View {
        Button {
            page = 0
            presented = true
        } label: {
            Label("Segmenti GPS", systemImage: "list.number")
        }
        .buttonStyle(.borderless)
        .sheet(isPresented: $presented) {
            NavigationStack {
                SegmentPageView(rec: rec, index: index, page: page)
                    .id(page)
                    .navigationTitle("Segmenti GPS").navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) { Button("Fine") { presented = false } }
                    }
                    .safeAreaInset(edge: .bottom) {
                        if index.pages > 1 {
                            HStack {
                                Button("Pagina precedente", systemImage: "chevron.left") { page = max(0, page - 1) }
                                    .disabled(page == 0)
                                Spacer()
                                Text("Pagina \(page + 1) di \(index.pages)").monospacedDigit()
                                Spacer()
                                Button("Pagina successiva", systemImage: "chevron.right") { page = min(index.pages - 1, page + 1) }
                                    .disabled(page + 1 == index.pages)
                            }
                            .labelStyle(.iconOnly).buttonStyle(.bordered).controlSize(.large)
                            .padding(.horizontal).padding(.vertical, 6).background(.bar)
                        }
                    }
            }
        }
    }
}

private struct TrackWindowView: View {
    let track: Track
    let rec: Recorder
    let timing: TrackTiming
    @Environment(\.dismiss) private var dismiss
    @Environment(\.timeZone) private var timeZone
    @State private var start: Date
    @State private var end: Date
    @State private var request: ClosedRange<Int64>?
    @State private var result: TrackWindow?
    @State private var unavailable = false
    @State private var copied = false

    init(track: Track, rec: Recorder, timing: TrackTiming) {
        self.track = track
        self.rec = rec
        self.timing = timing
        _start = State(initialValue: Date(timeIntervalSince1970: Double(timing.firstMS) / 1000))
        _end = State(initialValue: Date(timeIntervalSince1970: Double(timing.lastMS) / 1000))
    }

    private var minutes: ClosedRange<Int64>? { TrackWindow.minuteRange(from: start, through: end) }

    private func stamp(_ ms: Int64) -> String {
        GPSClock(timeZone).stamp(ms)
    }

    private func gap(_ label: String, _ interval: SampleInterval) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label)
            Text(waitTime(interval.durationMS)).bold().monospacedDigit()
            Text("Da \(stamp(interval.startMS))\na \(stamp(interval.endMS))")
                .font(.footnote).foregroundStyle(.secondary)
        }.accessibilityElement(children: .combine)
    }

    @ViewBuilder private func details(_ value: TrackWindow) -> some View {
        Section("Risultato") {
            LabeledContent("Punti salvati", value: value.count.formatted())
            if let first = value.firstMS, let last = value.lastMS,
               let initial = value.initialWaitMS, let final = value.finalWaitMS {
                LabeledContent("Distanza GPS nella fascia", value: distance(value.segmentIndex?.meters))
                LabeledContent("Primo punto", value: stamp(first))
                if value.count > 1 { LabeledContent("Ultimo punto", value: stamp(last)) }
                LabeledContent("Dall’inizio al primo punto", value: waitTime(initial))
                LabeledContent("Dall’ultimo punto alla fine", value: waitTime(final))
                if let within = value.longestWithin { gap("Attesa massima nello stesso segmento", within) }
                if let change = value.longestBreak { gap("Intervallo massimo tra segmenti", change) }
                if let index = value.segmentIndex { SegmentButton(rec: rec, index: index) }
            } else {
                Text("Nessun punto salvato in questa fascia oraria.")
            }
            if value.startMS < timing.firstMS || value.endMS > timing.lastMS {
                Text("La fascia comprende anche tempo prima del primo punto o dopo l’ultimo.")
                    .font(.footnote).foregroundStyle(.secondary)
            }
            Text("Gli orari non indicano se lo schermo era bloccato o il motivo di un’interruzione.")
                .font(.footnote).foregroundStyle(.secondary)
            Button {
                UIPasteboard.general.string = value.summaryText(for: track, timeZone: timeZone)
                copied = true
            } label: {
                Label(copied ? "Risultato copiato" : "Copia risultato senza coordinate", systemImage: "doc.on.doc")
            }
        }
    }

    var body: some View {
        NavigationStack {
            Form {
                Section(track.label) {
                    DatePicker("Dalle", selection: $start, displayedComponents: [.date, .hourAndMinute])
                    DatePicker("Alle", selection: $end, displayedComponents: [.date, .hourAndMinute])
                    Text("Sono inclusi entrambi i minuti selezionati. Fuso orario del telefono · \(timeZone.identifier)")
                        .font(.footnote).foregroundStyle(.secondary)
                    if let minutes {
                        Text("Da \(stamp(minutes.lowerBound))\na \(stamp(minutes.upperBound))")
                            .font(.footnote).monospacedDigit().foregroundStyle(.secondary)
                    }
                    if minutes == nil {
                        Text("Verifica le date e gli orari. La fine deve seguire o coincidere con l’inizio.")
                            .font(.footnote).foregroundStyle(.orange)
                    }
                    Button("Verifica fascia") { request = minutes }
                        .disabled(minutes == nil || request != nil)
                }
                if let request, request == minutes {
                    if let result { details(result) }
                    else { ProgressView("Verifica in corso…") }
                } else if unavailable {
                    Text("Fascia non disponibile. Riprova o riapri la traccia.")
                }
            }
            .navigationTitle("Fascia oraria GPS").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Fine") { dismiss() } } }
            .onChange(of: minutes) { _, _ in
                request = nil
                result = nil
                unavailable = false
                copied = false
            }
            .task(id: request) {
                guard let pending = request else { return }
                unavailable = false
                do {
                    let value = try await rec.timing(track, in: pending)
                    guard !Task.isCancelled, request == pending, minutes == pending else { return }
                    result = value
                } catch {
                    guard !Task.isCancelled, request == pending else { return }
                    unavailable = true
                    request = nil
                }
            }
        }
    }
}

private struct TrackTimingView: View {
    let track: Track
    let rec: Recorder
    @State private var timing: TrackTiming?
    @State private var unavailable = false
    @State private var showGaps = false
    @State private var showWindow = false
    @State private var copied = false

    private func stamp(_ ms: Int64) -> String {
        let date = Date(timeIntervalSince1970: Double(ms) / 1000)
        return date.formatted(.dateTime.day().month(.abbreviated).year().hour().minute().second()
            .secondFraction(.fractional(3)))
    }

    private func interval(_ title: String, _ value: SampleInterval) -> some View {
        let ms = value.durationMS
        let fraction = ms % 1000 == 0 ? "" : String(format: ",%03lld", ms % 1000)
        return VStack(alignment: .leading, spacing: 4) {
            Text(title)
            Text(duration(ms) + fraction).bold().monospacedDigit()
            Text("Da \(stamp(value.startMS))\na \(stamp(value.endMS))")
                .font(.footnote).foregroundStyle(.secondary)
        }.accessibilityElement(children: .combine)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let timing {
                LabeledContent("Segmenti con punti", value: timing.segments.formatted())
                LabeledContent("Primo punto", value: stamp(timing.firstMS))
                if TrackWindow.validMS.contains(timing.firstMS), TrackWindow.validMS.contains(timing.lastMS) {
                    SegmentButton(rec: rec, index: timing.segmentIndex)
                    Button {
                        showWindow = true
                    } label: {
                        Label("Verifica fascia oraria", systemImage: "clock.badge.checkmark")
                    }
                    .buttonStyle(.borderless)
                    .sheet(isPresented: $showWindow) { TrackWindowView(track: track, rec: rec, timing: timing) }
                }
                if track.count == 1 {
                    Text("Un solo punto salvato. Per misurare un intervallo servono almeno due punti.")
                } else {
                    LabeledContent("Ultimo punto", value: stamp(timing.lastMS))
                    if let within = timing.longestWithin {
                        interval("Attesa più lunga nello stesso segmento", within)
                    } else {
                        Text("Ogni segmento contiene un solo punto.")
                    }
                    if let gap = timing.longestBreak {
                        interval("Intervallo più lungo tra segmenti", gap)
                    }
                    if timing.gapCount > 0 {
                        let seconds = TrackTiming.gapThresholdMS / 1000
                        DisclosureGroup("Intervalli da \(seconds) s in su · \(timing.gapCount)", isExpanded: $showGaps) {
                            VStack(alignment: .leading, spacing: 12) {
                                if timing.gaps.count < timing.gapCount {
                                    Text("I \(timing.gaps.count) intervalli più lunghi")
                                        .font(.footnote).foregroundStyle(.secondary)
                                }
                                ForEach(timing.gaps) { gap in
                                    interval(gap.crossesSegment ? "Tra segmenti" : "Nello stesso segmento", gap.interval)
                                }
                            }.padding(.top, 8)
                        }
                    }
                    Text("Una pausa, una ripresa o più di 60 secondi senza punti possono separare due segmenti. Gli orari da soli non indicano la causa.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
                Button {
                    UIPasteboard.general.string = timing.summaryText(for: track)
                    copied = true
                } label: {
                    Label("Copia riepilogo GPS", systemImage: "doc.on.doc")
                }.buttonStyle(.borderless)
                if copied {
                    Text("Riepilogo copiato.").font(.footnote).foregroundStyle(.secondary)
                }
            } else if unavailable {
                Text("Intervalli non disponibili. Riapri la traccia per riprovare.")
            } else {
                ProgressView("Calcolo degli intervalli…")
            }
        }
        .task(id: track.id) {
            guard timing == nil else { return }
            do {
                let value = try await rec.timing(track)
                if !Task.isCancelled { timing = value }
            } catch {
                if !Task.isCancelled { unavailable = true }
            }
        }
    }
}

private struct TrackNameEditor: View {
    let track: Track
    @ObservedObject var rec: Recorder
    @Environment(\.dismiss) private var dismiss
    @State private var draft: String
    @State private var error: String?

    init(track: Track, rec: Recorder) {
        self.track = track
        self.rec = rec
        _draft = State(initialValue: track.name ?? "")
    }

    private func save(_ name: String?) {
        do {
            try rec.rename(track.id, to: name)
            dismiss()
        } catch Track.NameError.empty {
            error = "Scrivi un nome prima di salvare."
        } catch Track.NameError.tooLong {
            error = "Nome troppo lungo. Accorcialo e riprova."
        } catch Track.NameError.invalidCharacter {
            error = "Usa una sola riga, senza caratteri di controllo."
        } catch {
            self.error = "Nome non modificato. La traccia resta nell’archivio. Riprova."
        }
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Nome della traccia", text: $draft)
                        .autocorrectionDisabled()
                        .submitLabel(.done)
                        .onSubmit { save(draft) }
                    if let error { Text(error).foregroundStyle(.orange) }
                } footer: {
                    Text("Massimo \(Track.nameLimit) caratteri. Il nome compare nell’archivio e nei prossimi GPX esportati.")
                }
                if track.name != nil {
                    Button("Ripristina «\(track.label)»") { save(nil) }
                }
            }
            .navigationTitle(track.label).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Annulla") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button("Salva") { save(draft) } }
            }
        }
    }
}

struct ExportView: View {
    let trackID: Int64
    @ObservedObject var rec: Recorder
    let close: () -> Void
    @State private var file: GPXFile?
    @State private var name = ""
    @State private var saving = false
    @State private var feedback = ""
    @State private var deleting = false
    @State private var editingName = false
    @State private var showTiming = false
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        if let track = rec.archive.first(where: { $0.id == trackID }) {
            details(track)
        } else {
            Text("Traccia non disponibile.")
        }
    }

    private func details(_ track: Track) -> some View {
        List {
            Section("Riepilogo") {
                if let name = track.name { Text(verbatim: name).font(.headline) }
                Button(track.name == nil ? "Aggiungi nome" : "Modifica nome") { editingName = true }
                    .disabled(!rec.canRename)
                Text(track.date.formatted(date: .long, time: .shortened))
                LabeledContent("Durata", value: duration(track.activeMS))
                LabeledContent("Distanza GPS", value: distance(track.meters))
                LabeledContent("Punti", value: track.count.formatted())
            }
            if rec.current == nil {
                Button("Mostra sulla mappa") {
                    rec.selected = track.id
                    close()
                }
            }
            Section {
                DisclosureGroup("Intervalli GPS", isExpanded: $showTiming) {
                    if showTiming { TrackTimingView(track: track, rec: rec).id(track.id) }
                }
            }
            Section("Esporta per altri dispositivi") {
                Text("Salva il GPX in File e importalo da GIS. Il file contiene nome della traccia, posizioni e orari. Scegli «Su iPhone» per conservarlo in locale.")
                if track.parts > 1 { Text("Esporta tutte le \(track.parts) parti in ordine.") }
                ForEach(0..<track.parts, id: \.self) { i in
                    Button {
                        do {
                            name = "TMAR-\(track.id)-\(i + 1)"
                            file = try GPXFile(rec.export(track, part: i))
                            saving = true
                        } catch { feedback = "Esportazione non riuscita. La traccia rimane nell’archivio." }
                    } label: {
                        Label(track.parts == 1 ? "Esporta GPX" : "Esporta GPX \(i + 1) di \(track.parts)", systemImage: "square.and.arrow.up")
                    }
                }
                if !feedback.isEmpty { Text(feedback) }
            }
            if !rec.running && !rec.waiting {
                Section {
                    Button("Elimina dall’archivio", role: .destructive) { deleting = true }
                }
            }
        }
        .navigationTitle(track.label)
        .sheet(isPresented: $editingName) { TrackNameEditor(track: track, rec: rec) }
        .confirmationDialog("Eliminare \(track.label) da questo iPhone?", isPresented: $deleting, titleVisibility: .visible) {
            Button("Elimina definitivamente", role: .destructive) {
                do {
                    try rec.remove(track)
                    dismiss()
                } catch { feedback = "Eliminazione non riuscita." }
            }
            Button("Annulla", role: .cancel) {}
        } message: {
            Text("Non potrai recuperare questa traccia. Le copie GPX già esportate resteranno intatte.")
        }
        .fileExporter(isPresented: $saving, document: file, contentType: gpxType, defaultFilename: name) { result in
            file = nil
            switch result {
            case .success: feedback = "Esportazione completata."
            case .failure: feedback = "File non salvato. Puoi riprovare."
            }
        }
    }
}
