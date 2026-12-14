import SwiftUI
import Combine
import UniformTypeIdentifiers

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

private func distance(_ meters: Double) -> String {
    meters < 1000 ? "\(Int(meters.rounded())) m" : String(format: "%.2f km", meters / 1000)
}
private func duration(_ ms: Int64) -> String {
    let seconds = ms / 1000
    return String(format: "%02lld:%02lld:%02lld", seconds / 3600, seconds / 60 % 60, seconds % 60)
}

struct MapHome: View {
    @ObservedObject var rec: Recorder
    @StateObject private var map = GISMap()
    @Environment(\.scenePhase) private var phase
    @State private var history = false
    @State private var confirm = false
    @State private var note = false
    private let beat = Timer.publish(every: 0.5, on: .main, in: .common).autoconnect()

    var body: some View {
        VStack(spacing: 0) {
            ZStack {
                navy
                if let page = map.view {
                    MapDocument(page: page).id(ObjectIdentifier(page))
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
            VStack(spacing: 8) {
                TimelineView(.periodic(from: .now, by: 1)) { tick in
                    HStack(spacing: 7) {
                        Circle().fill(rec.fresh ? Color.mint : .gray).frame(width: 9, height: 9)
                        Text(status).font(.subheadline.weight(.medium)).lineLimit(2).minimumScaleFactor(0.8)
                        Spacer(minLength: 0)
                        if rec.fresh, let v = rec.speed {
                            Text(String(format: "%.1f km/h", v * 3.6)).monospacedDigit().font(.caption.bold())
                        }
                        if let track = rec.onMap {
                            Text(distance(track.meters)).font(.subheadline.bold()).monospacedDigit()
                        }
                        Button { note = true } label: {
                            Image(systemName: "info.circle").frame(width: 32, height: 32)
                        }.accessibilityLabel("Informazioni sulla mappa e sul GPS")
                    }
                    if let track = rec.current {
                        HStack {
                            Label(rec.running ? "REC" : "In pausa", systemImage: rec.running ? "record.circle" : "pause.fill")
                                .foregroundStyle(rec.running ? Color.red : .orange)
                            Text(duration(track.duration(at: tick.date.ms)))
                            Spacer()
                            Text("\(track.count) punti")
                            if rec.fresh, let course = rec.course {
                                Text(String(format:"  %.0f°", course))
                            }
                        }.font(.footnote.bold()).monospacedDigit()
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
                            button("Riprendi", "play.fill", .mint) { rec.start(); map.recenter(rec) }
                        }
                        button("Termina", "stop.fill", .red) { confirm = true }
                    } else {
                        button("Solo GPS", "location.fill", .cyan) { rec.start(locateOnly: true); map.recenter(rec) }
                        button("Avvia traccia", "record.circle", .mint) { rec.start(); map.recenter(rec) }
                    }
                    if rec.onMap != nil || rec.locating {
                        button(map.following ? "Centra" : "Segui", "location.viewfinder", .mint, false) {
                            map.recenter(rec)
                        }
                    }
                }
                if rec.current == nil && rec.onMap != nil {
                    Button("Nascondi traccia salvata") { rec.selected = nil }.font(.footnote)
                }
            }.padding(.horizontal, 12).padding(.vertical, 8)
        }
        .background(navy.ignoresSafeArea())
        .overlay { if phase != .active { navy.ignoresSafeArea().overlay(Text("TMAR GIS Tool").font(.headline)) } }
        .onAppear {
            if map.view == nil { map.load() }
            #if TMAR_SIM_QA && targetEnvironment(simulator)
            Driver.map = map
            #endif
        }
        .onReceive(beat) { _ in
            if phase == .active && !history { map.update(rec) }
        }
        .onChange(of: phase) { _, state in
            if state == .active { map.recenter(rec) }
        }
        .onChange(of: rec.selected) { _, value in
            if value != nil { history = false; map.recenter(rec) }
        }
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
            Text("La freccia indica la direzione del movimento. Il grigio indica una posizione passata. Trascina per esplorare e premi Segui per tornare al GPS.\n\nSolo GPS non salva e si ferma in background. Avvia traccia registra anche a schermo bloccato, finché non termini, metti in pausa o chiudi forzatamente l’app.\n\nGIS parte offline. Usa le mappe salvate in questa app oppure abilita la rete dai comandi GIS per questa sessione. Il fornitore può vedere l’area consultata.")
        }
    }
    private var status: String {
        if rec.problem { return "GPS fermo" }
        if rec.waiting { return "Consenti la posizione" }
        if rec.fresh, let p = rec.position {
            return "GPS ±\(p.accuracy.formatted(.number.precision(.fractionLength(0)))) m"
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
    @Environment(\.scenePhase) private var phase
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
                        Text("Tracce").font(.title2.bold())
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
                            }
                        }
                        if rec.reduced { Text("Posizione approssimativa. Attiva Posizione esatta per una traccia più precisa.").foregroundStyle(.orange) }
                        if !rec.preview.isEmpty {
                            Trace(points: rec.preview).frame(height: 130)
                            if (rec.current?.count ?? 0) > rec.preview.count {
                                Text("Anteprima degli ultimi \(rec.preview.count) punti").font(.caption).foregroundStyle(.secondary)
                            }
                        }
                        Divider()
                        HStack {
                            stat("Distanza GPS", distance(rec.current?.meters ?? 0))
                            stat("Punti salvati", (rec.current?.count ?? 0).formatted())
                        }
                    }.padding(20).background(panel, in: RoundedRectangle(cornerRadius: 22))
                    if let error = rec.error { Text(error).foregroundStyle(.orange) }
                    controls
                    Text(rec.running
                         ? "Puoi bloccare lo schermo o cambiare app. Tieni aperta TMAR Tracce in background. Se la chiudi forzatamente, la registrazione si interrompe."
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
                    }
                    ForEach(rec.archive) { t in
                        NavigationLink {
                            ExportView(track: t, rec: rec, close: close)
                        } label: {
                            HStack {
                                VStack(alignment: .leading, spacing: 6) {
                                    Text(t.label).bold()
                                    Text(t.date.formatted(date: .abbreviated, time: .shortened))
                                    Text("\(distance(t.meters)) · \(t.count) punti").foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName: "chevron.right")
                            }.padding().background(panel, in: RoundedRectangle(cornerRadius: 16))
                        }
                    }
                }.padding(20)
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
struct ExportView: View {
    let track: Track
    @ObservedObject var rec: Recorder
    let close: () -> Void
    @State private var file: GPXFile?
    @State private var name = ""
    @State private var saving = false
    @State private var feedback = ""
    @State private var deleting = false
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        List {
            Section("Riepilogo") {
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
            Section("Esporta per altri dispositivi") {
                Text("Salva il GPX in File e importalo da GIS. Il file contiene posizioni e orari. Scegli «Su iPhone» per conservarlo in locale.")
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
