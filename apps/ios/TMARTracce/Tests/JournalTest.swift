import Foundation
import SQLite3
#if canImport(FoundationXML)
import FoundationXML
#endif

@main
struct JournalTest {
    static func check(_ value: @autoclosure () throws -> Bool, _ message: String) throws {
        if try !value() { fatalError(message) }
    }

    @MainActor
    static func testNames(in dir: URL) async throws {
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let file = dir.appendingPathComponent("tracce.sqlite")
        var db: OpaquePointer?
        try check(sqlite3_open(file.path, &db) == SQLITE_OK, "names fixture")
        defer { sqlite3_close(db) }
        func execute(_ sql: String) throws {
            try check(sqlite3_exec(db, sql, nil, nil, nil) == SQLITE_OK, "names fixture SQL")
        }
        func scalar(_ sql: String) throws -> Int64 {
            var statement: OpaquePointer?
            try check(sqlite3_prepare_v2(db, sql, -1, &statement, nil) == SQLITE_OK, "prepare fixture check")
            defer { sqlite3_finalize(statement) }
            try check(sqlite3_step(statement) == SQLITE_ROW, "read fixture check")
            return sqlite3_column_int64(statement, 0)
        }

        // Independent fixture with the 0.19 tables and a gap in track numbers.
        try execute("""
            CREATE TABLE tracks(
              id INTEGER PRIMARY KEY AUTOINCREMENT, start INTEGER NOT NULL, since INTEGER NOT NULL,
              elapsed INTEGER NOT NULL DEFAULT 0, recording INTEGER NOT NULL DEFAULT 1,
              saved INTEGER NOT NULL DEFAULT 0, segment INTEGER NOT NULL DEFAULT 1,
              n INTEGER NOT NULL DEFAULT 0, meters REAL NOT NULL DEFAULT 0);
            CREATE UNIQUE INDEX one_open ON tracks(saved) WHERE saved=0;
            CREATE TABLE points(
              track INTEGER REFERENCES tracks(id), ts INTEGER NOT NULL, lat REAL NOT NULL,
              lon REAL NOT NULL, accuracy REAL NOT NULL, altitude REAL, segment INTEGER NOT NULL,
              PRIMARY KEY(track,ts)) WITHOUT ROWID;
            INSERT INTO tracks VALUES(7,1000,1000,2000,0,1,1,2,0),(17,5000,5000,1000,0,1,1,1,0);
            INSERT INTO points VALUES(7,1000,0,0,4,1,1),(7,2000,0,0,4,NULL,1),(17,5000,0,0,4,NULL,1);
            """)
        let before = try Data(contentsOf: file)
        let custom = "Caffè d'inverno & <valle> \"A\" 👩‍🚀 /../ ]]>"
        let original: Data
        do {
            let j = try Journal(directory: dir)
            let tracks = try j.tracks(saved: true)
            try check(tracks.map(\.id) == [17, 7] && tracks.allSatisfy { $0.name == nil }, "legacy list")
            let first = tracks[1]
            original = try j.gpx(first, part: 0)
            try check(String(decoding: original, as: UTF8.self).contains("<name>Traccia 7</name>"), "legacy GPX")
            try check(try Data(contentsOf: file) == before, "opening and reading 0.19 leaves the file byte-identical")
            let named = try j.renameSaved(7, to: "  \(custom)  ")
            try check(named.name == custom && named.label == "Traccia 7" &&
                      named.matchesArchiveSearch("CAFFE valle") && named.matchesArchiveSearch("7") &&
                      named.matchesArchiveSearch("traccia 7") && !named.matchesArchiveSearch("17") &&
                      named.matchesArchiveSearch("valle \(named.archiveDateLabel)"), "number, name and date search")
            let xml = try XMLDocument(data: j.gpx(first, part: 0), options: [])
            let names = try xml.nodes(forXPath: "/*[local-name()='gpx']/*[local-name()='trk']/*[local-name()='name']")
            try check(names.count == 1 && names.first?.stringValue == custom, "fresh GPX name round-trip")
            let timing = try await j.timing(named)
            let window = try await j.timing(named, startMS: 1000, endMS: 2000)
            try check(timing.summaryText(for: named) == timing.summaryText(for: first) &&
                      window.summaryText(for: named) == window.summaryText(for: first), "names stay out of copied times")
            let year = try j.renameSaved(17, to: "Giro 2026")
            try check(year.matchesArchiveSearch("2026") && !year.matchesArchiveSearch("26") &&
                      year.matchesArchiveSearch("17") && !year.matchesArchiveSearch("Traccia 2026"),
                      "numeric name token, exact ID and no partial number")
            let numeric = try j.renameSaved(17, to: "7")
            try check(numeric.matchesArchiveSearch("7") && numeric.matchesArchiveSearch("Traccia 17") &&
                      !numeric.matchesArchiveSearch("Traccia 7"), "numeric name and explicit ID")
            let literal = try j.renameSaved(17, to: "Traccia 42")
            try check(literal.matchesArchiveSearch("traccia 42"), "literal numbered name")
            let longest = String(repeating: "👩‍🚀", count: Track.nameLimit)
            try j.renameSaved(17, to: longest)
            for bad in ["  ", "\u{200B}", "a\0b", "a\tb", "a\nb", "a\u{2028}b", "a\u{202E}b",
                        "a\u{FFFE}", "a\u{FFFF}", longest + "X", "x" + String(repeating: "\u{301}", count: 3000)] {
                do {
                    try j.renameSaved(17, to: bad)
                    fatalError("invalid name accepted")
                } catch is Track.NameError {}
            }
            try check(try j.tracks(saved: true).first?.name == longest, "invalid edits preserve the previous name")
            try j.renameSaved(17, to: custom)
        }

        let j = try Journal(directory: dir)
        let saved = try j.tracks(saved: true)
        try check(saved.map(\.id) == [17, 7] && saved.allSatisfy { $0.name == custom },
                  "duplicate names retain independent numbers and order after restart")
        try execute("""
            CREATE TRIGGER reject_rename AFTER UPDATE ON track_names
            BEGIN SELECT RAISE(FAIL,'write failed'); END;
            """)
        do {
            try j.renameSaved(7, to: "Sostituzione")
            fatalError("failed rename committed")
        } catch Journal.Failure.storage {}
        try check(try j.tracks(saved: true).last?.name == custom, "rollback after a simulated write failure")
        try execute("DROP TRIGGER reject_rename")
        try j.renameSaved(7, to: nil)
        try check(try j.gpx(saved[1], part: 0) == original && scalar("SELECT count(*) FROM track_names") == 1,
                  "reset restores the exact original GPX and removes only one name")
        try j.start(7000)
        let current = try j.current()!
        try check(current.id == 18 && current.name == nil, "stable numbering for new recordings")
        try j.append([Fix(ms: 7001, lat: 0, lon: 0, accuracy: 4, altitude: nil)], now: 7001)
        try j.removeSaved(17)
        for id in [current.id, 17] {
            do {
                try j.renameSaved(id, to: "Non salvata")
                fatalError("renamed an open or deleted track")
            } catch Journal.Failure.state {}
        }
        try check(try j.current()?.count == 1 && j.current()?.recording == true &&
                  j.gpx(saved[1], part: 0) == original && scalar("SELECT count(*) FROM track_names") == 0,
                  "cascade leaves no orphan names and preserves other saved and active samples")
    }

    @MainActor
    static func testDistances(in dir: URL, start: Int64) async throws {
        let j = try Journal(directory: dir)
        func point(_ second: Int64, _ lon: Double) -> Fix {
            Fix(ms: start + second * 1000, lat: 0, lon: lon, accuracy: 4, altitude: Double(second) * 500)
        }
        // The first segment crosses the antimeridian. Resume far away after a short pause.
        try j.start(start)
        try j.append([point(0, 179.998), point(1, 179.999), point(2, -179.999), point(3, -179.998)],
                     now: start + 3000)
        try j.end(start + 3500, save: false)
        try j.start(start + 4000)
        try j.append([point(5, 0.123456), point(6, 0.124456), point(7, 0.124456), point(8, 0.125456)],
                     now: start + 8000)
        try j.end(start + 9000, save: true)
        let saved = try j.tracks(saved: true)[0]
        let timing = try await j.timing(saved)
        let rows = try await j.segmentPage(timing.segmentIndex, page: 0)
        let unit = 6_371_000.0 * Double.pi / 180_000 // 0.001 degrees on the equator
        try check(rows.count == 2 && abs((rows[0].meters ?? -1) - 4 * unit) < 0.001 &&
                  abs((rows[1].meters ?? -1) - 2 * unit) < 0.001,
                  "short route across the antimeridian, without elevation or movement during a pause")
        try check(abs((timing.segmentIndex.meters ?? -1) - 6 * unit) < 0.001 &&
                  timing.segmentIndex.meters == saved.meters, "recomputed total agrees with recording")
        let window = try await j.timing(saved, startMS: start + 1000, endMS: start + 6000)
        let clipped = try await j.segmentPage(window.segmentIndex!, page: 0)
        try check(abs((window.segmentIndex?.meters ?? -1) - 4 * unit) < 0.001 &&
                  abs((clipped[0].meters ?? -1) - 3 * unit) < 0.001 &&
                  abs((clipped[1].meters ?? -1) - unit) < 0.001, "only pairs fully inside the selection")
        let pause = try await j.timing(saved, startMS: start + 3000, endMS: start + 5000)
        let vertical = try await j.timing(saved, startMS: start + 6000, endMS: start + 7000)
        try check(pause.segmentIndex?.meters == 0 && vertical.segmentIndex?.meters == 0,
                  "two isolated points or only an altitude change give zero horizontal distance")
        let report = window.summaryText(for: saved)
        try check(!report.contains("123456") && !report.contains("179.999") && !report.contains("Distanza"),
                  "copied times exclude coordinates and distance")

        // Reject invalid fixes without spoiling other segments or the timing report.
        var db: OpaquePointer?
        try check(sqlite3_open(dir.appendingPathComponent("tracce.sqlite").path, &db) == SQLITE_OK, "distance fixture")
        defer { sqlite3_close(db) }
        for values in ["'bad',-179.999,4", "91,-179.999,4", "0,181,4", "0,1e999,4", "0,-179.999,-1"] {
            let sql = "UPDATE points SET (lat,lon,accuracy)=(\(values)) WHERE track=\(saved.id) AND ts=\(start + 2000)"
            try check(sqlite3_exec(db, sql, nil, nil, nil) == SQLITE_OK && sqlite3_changes(db) == 1,
                      "prepare an invalid saved fix")
            let damaged = try await j.timing(saved, startMS: start + 1000, endMS: start + 6000)
            let parts = try await j.segmentPage(damaged.segmentIndex!, page: 0)
            try check(damaged.segmentIndex?.meters == nil && parts[0].meters == nil &&
                      parts[1].meters == clipped[1].meters && damaged.summaryText(for: saved) == report,
                      "no fabricated zero, skipped leg or partial total for bad coordinates")
            let intact = try await j.timing(saved, startMS: start + 5000, endMS: start + 6000)
            try check(intact.segmentIndex?.meters == clipped[1].meters, "bad fix outside the window is excluded")
        }
    }

    @MainActor
    static func testSegments(in dir: URL, start: Int64) async throws {
        let j = try Journal(directory: dir)
        let size = SegmentIndex.pageSize
        let total = size * 2 + 1
        func stamp(_ i: Int) -> Int64 { start + Int64(i) * 67_000 }
        let unit = 6_371_000.0 * Double.pi / 180_000
        func point(_ ms: Int64) -> Fix {
            let offset = ms - start
            let lon = (offset / 67_000).isMultiple(of: 2) ? 0.0 : 100.0
            return Fix(ms: ms, lat: 0, lon: lon + Double(offset % 67_000) * 0.001, accuracy: 4, altitude: nil)
        }
        var fixes = [Fix]()
        for i in 0..<total {
            for k in 0...(i % 3) { fixes.append(point(stamp(i) + Int64(k))) }
        }
        try j.start(start)
        try j.append(fixes, now: stamp(total))
        try j.end(stamp(total), save: true)
        let saved = try j.tracks(saved: true)[0]
        let db = dir.appendingPathComponent("tracce.sqlite")
        let before = try Data(contentsOf: db)
        let index = try await j.timing(saved).segmentIndex
        try check(index.count == total && index.pages == 3 && index.range == nil, "three pages of segments")
        try check(abs((index.meters ?? -1) - Double(fixes.count - total) * unit) < 0.001,
                  "no distance across long gaps or page boundaries")
        // Read out of order to exercise both directions without relying on a previous page in memory.
        for page in [2, 0, 1] {
            let rows = try await j.segmentPage(index, page: page)
            try check(rows.count == (page == 2 ? 1 : size), "last segment page not padded")
            for (offset, row) in rows.enumerated() {
                let i = page * size + offset
                let gap: Int64? = i == 0 ? nil : 67_000 - Int64((i - 1) % 3)
                try check(row.number == Int64(i + 1) && row.count == i % 3 + 1 &&
                          row.firstMS == stamp(i) && row.lastMS == stamp(i) + Int64(i % 3) &&
                          row.gapMS == gap, "stable order, counts, timestamps and gaps across page boundaries")
                try check(abs((row.meters ?? -1) - Double(i % 3) * unit) < 0.001,
                          "segment distance is independent of the previous page")
            }
        }
        let window = try await j.timing(saved, startMS: stamp(1) + 1, endMS: stamp(total - 1))
        let subset = window.segmentIndex!
        let first = try await j.segmentPage(subset, page: 0)
        let last = try await j.segmentPage(subset, page: 1)
        try check(abs((subset.meters ?? -1) - Double(window.count - subset.count) * unit) < 0.001 &&
                  first.first?.meters == 0 && last.last?.meters == 0, "filtered total across both pages")
        try check(subset.pages == 2 && subset.count == 2 * size && subset.range == (stamp(1) + 1)...stamp(total - 1) &&
                  first.first?.number == 2 && first.first?.count == 1 && first.first?.gapMS == nil &&
                  last.count == size && last.first?.gapMS == 67_000 - Int64(size % 3) && last.last?.count == 1,
                  "exact page multiple, clipped endpoints and no borrowed predecessor outside the window")
        for page in [-1, index.pages] {
            do {
                _ = try await j.segmentPage(index, page: page)
                fatalError("invalid page accepted")
            } catch Journal.Failure.state {}
        }
        let cancelled = Task { @MainActor in try await j.segmentPage(index, page: 0) }
        cancelled.cancel()
        do {
            _ = try await cancelled.value
            fatalError("cancelled page returned a result")
        } catch is CancellationError {}
        try check(try Data(contentsOf: db) == before, "summary and segment pages leave the database byte-identical")
        try j.start(stamp(total + 1))
        try j.append([point(stamp(total + 1))], now: stamp(total + 1))
        let duringRecording = try await j.segmentPage(index, page: 1)
        try check(try duringRecording.count == size && j.current()?.recording == true && j.current()?.count == 1,
                  "reading a saved page leaves the recording untouched")
        try j.removeSaved(saved.id)
        do {
            _ = try await j.segmentPage(index, page: 0)
            fatalError("page returned for deleted track")
        } catch Journal.Failure.state {}
    }

    @MainActor
    static func testWindow(in dir: URL) async throws {
        let j = try Journal(directory: dir)
        let midnight: Int64 = 1_699_999_200_000 // 2023-11-15 00:00:00 +02:00
        let zone = TimeZone(secondsFromGMT: 7200)!
        let day = Date(timeIntervalSince1970: Double(midnight) / 1000)
        let previous = day.addingTimeInterval(-0.0001)
        let start = midnight - 60_000, end = midnight + 59_999
        try check(TrackWindow.minuteRange(from: previous, through: day) == (start...end),
                  "minute selection across midnight includes the entire final minute")
        try check(TrackWindow.minuteRange(from: day.addingTimeInterval(59.9999), through: day) == (midnight...end),
                  "seconds within the same selected minute are ignored")
        try check(TrackWindow.minuteRange(from: day, through: previous) == nil, "inverted selected minutes")
        for seconds in [-1.0, Double.infinity, Double.nan, 253_402_300_800.0] {
            let invalid = Date(timeIntervalSince1970: seconds)
            try check(TrackWindow.minuteRange(from: invalid, through: invalid) == nil, "invalid date rejected")
        }
        let lastDate = Date(timeIntervalSince1970: 253_402_300_799)
        try check(TrackWindow.minuteRange(from: Date(timeIntervalSince1970: 0), through: lastDate) == TrackWindow.validMS,
                  "complete supported minutes at date limits")

        func point(_ offset: Int64) -> Fix {
            Fix(ms: midnight + offset, lat: 44.123456, lon: 8.765432, accuracy: 4, altitude: nil)
        }
        try j.start(midnight - 70_000)
        try j.append([point(-65_000), point(-25_000), point(-21_000)], now: midnight - 20_000)
        try j.end(midnight - 18_000, save: false)
        try j.start(midnight + 1000)
        try j.append([point(6000), point(12_000), point(70_000)], now: midnight + 70_000)
        try j.end(midnight + 71_000, save: true)
        let saved = try j.tracks(saved: true)[0]
        let gpx = try j.gpx(saved, part: 0)
        let window = try await j.timing(saved, startMS: start, endMS: end)
        try check(window.startMS == start && window.endMS == end && window.count == 4 &&
                  window.firstMS == midnight - 25_000 && window.lastMS == midnight + 12_000 &&
                  window.initialWaitMS == 35_000 && window.finalWaitMS == 47_999,
                  "requested minutes cross midnight and retain both margins")
        try check(window.longestWithin?.startMS == midnight + 6000 && window.longestWithin?.durationMS == 6000 &&
                  window.longestBreak?.startMS == midnight - 21_000 && window.longestBreak?.durationMS == 27_000,
                  "only compare selected pairs, including short changes of segment")
        let text = window.summaryText(for: saved, timeZone: zone)
        try check(text.contains("2023-11-14T23:59:00.000+02:00") && text.contains("2023-11-15T00:00:59.999+02:00") &&
                  text.contains("Punti nell’intervallo 4") && text.contains("35,000 s") && text.contains("47,999 s") &&
                  text.contains("Massimo nello stesso segmento") && text.contains("Massimo tra segmenti") &&
                  !text.contains("123456") && !text.contains("765432") && !text.contains("<trkpt"),
                  "window text includes time zone and waits without coordinates")

        let exact = try await j.timing(saved, startMS: midnight - 21_000, endMS: midnight + 6000)
        try check(exact.count == 2 && exact.initialWaitMS == 0 && exact.finalWaitMS == 0 &&
                  exact.longestWithin == nil && exact.longestBreak?.durationMS == 27_000,
                  "both endpoints included without borrowing adjacent points")
        let single = try await j.timing(saved, startMS: midnight + 6000, endMS: midnight + 6000)
        let rows = try await j.segmentPage(single.segmentIndex!, page: 0)
        try check(single.segmentIndex?.meters == 0 && rows.first?.meters == 0, "one point gives zero distance")
        try check(rows.count == 1 && rows[0].number == 2 && rows[0].count == 1 &&
                  rows[0].gapMS == nil && rows[0].firstMS == rows[0].lastMS, "one instant starts a fresh page")
        try check(single.count == 1 && single.firstMS == single.lastMS && single.initialWaitMS == 0 &&
                  single.finalWaitMS == 0 && single.longestWithin == nil && single.longestBreak == nil,
                  "single instant includes a sample without inventing an interval")
        for (lower, upper) in [(Int64(0), midnight - 65_001), (midnight - 20_999, midnight + 5999),
                               (midnight + 70_001, TrackWindow.validMS.upperBound)] {
            let empty = try await j.timing(saved, startMS: lower, endMS: upper)
            try check(empty.startMS == lower && empty.endMS == upper && empty.count == 0 && empty.segmentIndex == nil &&
                      empty.firstMS == nil && empty.lastMS == nil && empty.initialWaitMS == nil &&
                      empty.finalWaitMS == nil && empty.longestWithin == nil && empty.longestBreak == nil,
                      "empty window before, between or after samples")
        }
        let empty = try await j.timing(saved, startMS: midnight, endMS: midnight)
        let emptyText = empty.summaryText(for: saved, timeZone: zone)
        try check(emptyText.contains("Nessun punto") && !emptyText.contains("Primo punto") &&
                  !emptyText.contains("Massimo"), "empty report has no invented sample times")
        for (lower, upper) in [(end, start), (Int64.min, end), (start, TrackWindow.validMS.upperBound + 1)] {
            do {
                _ = try await j.timing(saved, startMS: lower, endMS: upper)
                fatalError("invalid window accepted")
            } catch Journal.Failure.state {}
        }
        try check(try j.gpx(saved, part: 0) == gpx && j.current() == nil &&
                  j.tracks(saved: true)[0].count == 6, "window analysis leaves saved samples and state intact")

        // Simulate a damaged timestamp outside the requested minutes.
        var db: OpaquePointer?
        try check(sqlite3_open(dir.appendingPathComponent("tracce.sqlite").path, &db) == SQLITE_OK, "window fixture")
        for invalid in [0, -1, 99] {
            // A first segment of 99 followed by a smaller ID is also invalid.
            let update = "UPDATE points SET segment=\(invalid) WHERE track=\(saved.id) AND ts=(SELECT MIN(ts) FROM points WHERE track=\(saved.id))"
            try check(sqlite3_exec(db, update, nil, nil, nil) == SQLITE_OK &&
                      sqlite3_changes(db) == 1, "prepare invalid segment")
            do {
                _ = try await j.timing(saved, startMS: start, endMS: end)
                fatalError("window accepted a damaged segment number")
            } catch Journal.Failure.state {}
        }
        let restore = "UPDATE points SET segment=1 WHERE track=\(saved.id) AND ts=(SELECT MIN(ts) FROM points WHERE track=\(saved.id))"
        try check(sqlite3_exec(db, restore, nil, nil, nil) == SQLITE_OK, "restore first synthetic segment")
        try check(try j.gpx(saved, part: 0) == gpx, "original synthetic segments restored")
        let sql = "UPDATE points SET ts=\(Int64.max) WHERE track=\(saved.id) AND ts=\(midnight + 70_000)"
        let rc = sqlite3_exec(db, sql, nil, nil, nil)
        sqlite3_close(db)
        try check(rc == SQLITE_OK, "simulate invalid saved date")
        do {
            _ = try await j.timing(saved, startMS: start, endMS: end)
            fatalError("window accepted invalid saved date")
        } catch Journal.Failure.state {}
        try check(sqlite3_open(dir.appendingPathComponent("tracce.sqlite").path, &db) == SQLITE_OK, "type fixture")
        let change = "UPDATE points SET ts='bad' WHERE track=\(saved.id) AND ts=\(Int64.max)"
        let changed = sqlite3_exec(db, change, nil, nil, nil) == SQLITE_OK && sqlite3_changes(db) == 1
        sqlite3_close(db)
        try check(changed, "simulate nonnumeric timestamp")
        do {
            _ = try await j.timing(saved, startMS: start, endMS: end)
            fatalError("window silently converted invalid text to zero")
        } catch Journal.Failure.state {}
    }

    @MainActor
    static func testTiming(in dir: URL, start: Int64) async throws {
        func point(_ offset: Int64) -> Fix {
            Fix(ms: start + offset, lat: 0, lon: 0, accuracy: 4, altitude: nil)
        }

        do {
            let j = try Journal(directory: dir)
            try j.start(start)
            let firstBatch = (1...2047).map { point(Int64($0)) } + [point(62_046)]
            try j.append(firstBatch, now: start + 63_000)
            let delayedOffsets: [Int64] = [182_046, 122_046, 2047, 242_047, 542_047, 842_047]
            try check(try j.append(delayedOffsets.map(point), now: start + 850_000) == 5,
                      "delayed, unsorted batch ignores stale sample")
            try check(try j.samples(1, limit: 7).map(\.segment) == [1, 1, 1, 1, 2, 3, 4],
                      "59,999 and 60,000 ms stay together, 60,001 ms splits")
            try j.end(start + 850_000, save: true)
        }

        let j = try Journal(directory: dir)
        let saved = try j.tracks(saved: true)[0]
        try check(saved.matchesArchiveSearch("   ") &&
                  saved.matchesArchiveSearch(String(saved.id)) &&
                  saved.matchesArchiveSearch("traccia \(saved.id)") &&
                  saved.matchesArchiveSearch(saved.archiveDateLabel) &&
                  !saved.matchesArchiveSearch(String(saved.id + 10)) &&
                  !saved.matchesArchiveSearch("voce inesistente"),
                  "saved track search matches number or visible date")
        let cancelled = Task { @MainActor in try await j.timing(saved) }
        cancelled.cancel()
        do {
            _ = try await cancelled.value
            fatalError("cancelled scan returned a result")
        } catch is CancellationError {}
        let timing = try await j.timing(saved)
        let summary = timing.summaryText(for: saved, timeZone: TimeZone(secondsFromGMT: 10_800)!)
        try check(summary.contains("+03:00") && summary.contains("Punti \(saved.count)") &&
                  summary.contains("5 di 6 mostrati") && summary.contains("Massimo nello stesso segmento") &&
                  summary.contains("Massimo tra segmenti") && !summary.contains("<trkpt"),
                  "copyable GPS timing summary includes timezone, sample count and bounded intervals")
        try check(timing.firstMS == start + 1 && timing.lastMS == start + 842_047 && timing.segments == 4,
                  "timing survives relaunch")
        try check(timing.longestWithin?.durationMS == 60_000 && timing.longestWithin?.startMS == start + 62_046 &&
                  timing.longestWithin?.endMS == start + 122_046, "earliest within-segment maximum crosses the 2048-point boundary")
        try check(timing.longestBreak?.durationMS == 300_000 && timing.longestBreak?.startMS == start + 242_047 &&
                  timing.longestBreak?.endMS == start + 542_047, "earliest five-minute break")
        try check(timing.gapCount == 6 && timing.gaps.map { $0.interval.durationMS } ==
                  [300_000, 300_000, 60_001, 60_000, 60_000], "ranked gaps across page boundaries")
        try check(timing.gaps.map(\.crossesSegment) == [true, true, true, false, false] &&
                  timing.gaps[0].id == start + 242_047, "segment labels and chronological ties")

        let paged = try await j.timing(saved, startMS: start + 62_046, endMS: start + 182_046)
        try check(paged.count == 3 && paged.longestWithin?.startMS == start + 62_046 &&
                  paged.longestWithin?.durationMS == 60_000 && paged.longestBreak == nil,
                  "window preserves first tied maximum across page boundary")
        let tail = try await j.timing(saved, startMS: start + 242_047, endMS: start + 842_047)
        try check(tail.count == 3 && tail.longestWithin == nil && tail.longestBreak?.startMS == start + 242_047 &&
                  tail.longestBreak?.durationMS == 300_000, "window after a fully excluded page")
        let cancelledWindow = Task { @MainActor in try await j.timing(saved, startMS: start, endMS: start) }
        cancelledWindow.cancel()
        do {
            _ = try await cancelledWindow.value
            fatalError("cancelled window returned a result")
        } catch is CancellationError {}

        let next: Int64 = 900_000
        try j.start(start + next)
        try j.append([point(next + 1)], now: start + next + 1)
        let open = try j.current()!
        do {
            _ = try await j.timing(open)
            fatalError("timing accepted open track")
        } catch Journal.Failure.state {}
        do {
            _ = try await j.timing(open, startMS: start, endMS: start)
            fatalError("window accepted open track")
        } catch Journal.Failure.state {}
        try j.end(start + next + 2, save: true)
        let singleTrack = try j.tracks(saved: true)[0]
        let single = try await j.timing(singleTrack)
        try check(single.firstMS == start + next + 1 && single.lastMS == single.firstMS && single.segments == 1 &&
                  single.longestWithin == nil && single.longestBreak == nil, "single-point timing")
        try j.removeSaved(singleTrack.id)
        try check(try !j.tracks(saved: true).contains { $0.id == singleTrack.id }, "single-point track deleted")
        do {
            _ = try await j.timing(singleTrack)
            fatalError("timing accepted deleted track")
        } catch Journal.Failure.state {}
        do {
            _ = try await j.timing(singleTrack, startMS: start, endMS: start)
            fatalError("deleted track treated as empty window")
        } catch Journal.Failure.state {}

        try j.start(start + next + 1000)
        try j.append([point(next + 1000)], now: start + next + 1000)
        try j.end(start + next + 1100, save: false)
        try j.start(start + next + 1200)
        try j.end(start + next + 1300, save: false)
        try j.start(start + next + 1400)
        try j.append([point(next + 1500)], now: start + next + 1500)
        try j.end(start + next + 1500, save: true)
        let paused = try await j.timing(j.tracks(saved: true)[0])
        let segments = try await j.segmentPage(paused.segmentIndex, page: 0)
        try check(segments.map(\.number) == [1, 3] && segments.last?.gapMS == 500,
                  "original segment numbers skip an empty resume")
        try check(paused.segments == 2 && paused.longestWithin == nil && paused.longestBreak?.durationMS == 500,
                  "brief pause separates nonempty segments")
        try check(paused.gapCount == 0 && paused.gaps.isEmpty, "short pause omitted from long intervals")

        let gapStart = next + 2000
        let offsets: [Int64] = [0, 9999, 19_999, 29_999, 39_999, 49_999, 59_999, 69_999]
        try j.start(start + gapStart)
        try j.append(offsets.map { point(gapStart + $0) }, now: start + gapStart + 70_000)
        try j.end(start + gapStart + 70_000, save: true)
        let capped = try await j.timing(j.tracks(saved: true)[0])
        try check(capped.gapCount == 6 && capped.gaps.count == 5 &&
                  capped.gaps.allSatisfy { $0.interval.durationMS == 10_000 } &&
                  capped.gaps.last?.id == start + gapStart + 49_999, "inclusive threshold and capped list")

        // Corrupt only the synthetic fixture after all successful reads.
        var db: OpaquePointer?
        let path = dir.appendingPathComponent("tracce.sqlite").path
        try check(sqlite3_open(path, &db) == SQLITE_OK, "timing fixture")
        let rc = sqlite3_exec(db, "UPDATE tracks SET n=2048 WHERE id=\(saved.id)", nil, nil, nil)
        sqlite3_close(db)
        try check(rc == SQLITE_OK, "simulate an underestimated count")
        let short = try j.tracks(saved: true).first { $0.id == saved.id }!
        try check(short.count == 2048, "inconsistent count at a full page")
        do {
            _ = try await j.timing(short)
            fatalError("partial timing accepted")
        } catch Journal.Failure.state {}
        for track in [saved, short] {
            do {
                _ = try await j.timing(track, startMS: start, endMS: start)
                fatalError("stale or understated count accepted for empty window")
            } catch Journal.Failure.state {}
        }
    }

    @MainActor
    static func main() async throws {
        let root = URL(filePath: CommandLine.arguments[1], directoryHint: .isDirectory)
        let dir = root.appendingPathComponent("testdb")
        let start: Int64 = 1_700_000_000_000
        func p(_ x: Int64, _ lat: Double = 0, _ acc: Double = 4) -> Fix {
            Fix(ms: x + start, lat: lat, lon: Double(x % 9000) / 1e6, accuracy: acc, altitude: x == 1000 ? 10.75 : nil)
        }
        do {
            let j = try Journal(directory: dir)
            try check(try j.current() == nil, "empty")
            try j.start(start)
            let batch = [p(3000), p(1000), p(2000), p(2000), p(0, 91), p(-1000), p(9999), p(4000, 0, -1), p(20, .nan)]
            try check(try j.append(batch, now: start + 4000) == 3, "sorting or rejection")
            try check(try j.append([p(2000),p(3000)], now: start + 4000) == 0, "duplicate")
            try check(try j.sampleDuration(1) == 2000 && j.batchSampleMS == 0, "sample duration and duplicate")
            try j.end(start + 4000, save: false)
            do {
                try j.append([p(4500)], now: start + 4500)
                fatalError("append during pause")
            } catch Journal.Failure.state {}
            try j.start(start + 5000)
            try check(try j.append([p(4999), p(5000), p(66000)], now: start + 66000) == 2, "gap")
            try check(try j.sampleDuration(1) == 2000 && j.batchSampleMS == 0, "ignore pause and gap")
            try check(try j.samples(1).map(\.segment) == [1,1,1,2,3], "segments")
            try check((try j.current()?.meters ?? 0) < 230, "no false distance")
        }
        let j = try Journal(directory: dir)
        try check(try j.sampleDuration(1) == 2000, "sample clock survives relaunch")
        try check(try j.current()?.recording == false, "crash recovery")
        try check(try j.current()?.activeMS == 65000, "duration")
        try j.start(start + 70000)
        // Abort the second row of a batch at the SQLite boundary. Nothing partial can remain.
        var db: OpaquePointer?
        let path = dir.appendingPathComponent("tracce.sqlite").path
        try check(sqlite3_open(path, &db) == SQLITE_OK, "fixture")
        try check(sqlite3_exec(db, """
        CREATE TRIGGER disk_full BEFORE INSERT ON points WHEN NEW.ts = \(start + 72000)
        BEGIN SELECT RAISE(ABORT,'error'); END;
        """, nil, nil, nil) == SQLITE_OK, "fault")
        do {
            try j.append([p(71000), p(72000)], now: start + 72000)
            fatalError("write failure missed")
        } catch Journal.Failure.storage {}
        try check(try j.samples(1).count == 5 && j.current()?.count == 5, "batch rollback")
        try check(sqlite3_exec(db, "DROP TRIGGER disk_full", nil, nil, nil) == SQLITE_OK, "release")
        sqlite3_close(db)
        try j.append([p(71000), p(72000)], now: start + 72000)
        try j.end(start + 74000, save: true)
        let saved = try j.tracks(saved: true)[0]
        try check(saved.count == 7 && saved.activeMS == 69000, "saved state")
        try j.gpx(saved, part: 0).write(to: root.appendingPathComponent("small.gpx"))
        try j.start(start + 75000)
        try j.end(start + 76000, save: true)
        try check(try j.tracks(saved: true).count == 1 && j.current() == nil, "empty")
        try j.start(start + 77000)
        let series = (0...Journal.limit).map { p(78000 + Int64($0) * 1000) }
        try j.append(series, now: series.last!.ms)
        try j.end(series.last!.ms, save: true)
        let large = try j.tracks(saved: true)[0]
        try check(large.count == Journal.limit + 1 && large.parts == 2, "pagination")
        let largeTiming = try await j.timing(large)
        let largePage = try await j.segmentPage(largeTiming.segmentIndex, page: 0)
        try check(largeTiming.segmentIndex.meters == large.meters && largePage.first?.meters == large.meters,
                  "carry the previous point over all SQLite batches")
        let boundary = try await j.timing(large, startMS: series[2047].ms, endMS: series[2048].ms)
        try check(boundary.segmentIndex?.meters == series[2048].meters(from: series[2047]),
                  "one pair at the 2048-point read boundary")
        try check(largePage.count == 1 && largePage[0].count == series.count &&
                  largePage[0].firstMS == series.first?.ms && largePage[0].lastMS == series.last?.ms &&
                  largePage[0].gapMS == nil, "one segment spans many SQLite reads and both GPX parts")
        try check(largeTiming.segments == 1 && largeTiming.lastMS == series.last!.ms, "timing spans both GPX parts")
        for i in 0..<large.parts {
            try j.gpx(large, part: i).write(to: root.appendingPathComponent("large\(i).gpx"))
        }
        try j.renameSaved(large.id, to: "Salita & discesa")
        for i in 0..<large.parts {
            let original = try String(contentsOf: root.appendingPathComponent("large\(i).gpx"), encoding: .utf8)
            let renamed = String(decoding: try j.gpx(large, part: i), as: UTF8.self)
            let suffix = " · \(i + 1)/\(large.parts)</name>"
            try check(renamed.contains("<name>Salita &amp; discesa\(suffix)") &&
                      renamed == original.replacingOccurrences(of: "<name>\(large.label)", with: "<name>Salita &amp; discesa"),
                      "renaming changes only the GPX title across the 50,000-point boundary")
        }
        do {
            _ = try j.gpx(large, part: 2)
            fatalError("overflow")
        } catch Journal.Failure.state {}
        try j.start(series.last!.ms + 5000)
        let open = try j.current()!
        try j.append([p(series.last!.ms - start + 6000)], now: series.last!.ms + 6000)
        do {
            try j.removeSaved(open.id)
            fatalError("deleted active track")
        } catch Journal.Failure.state {}
        try j.removeSaved(saved.id)
        try check(try j.samples(saved.id).isEmpty && j.current()?.count == 1, "delete isolation")
        try check(try j.tracks(saved: true).map(\.id) == [large.id], "other track")
        try await testNames(in: root.appendingPathComponent("namesdb"))
        try await testDistances(in: root.appendingPathComponent("distancedb"), start: start)
        try await testSegments(in: root.appendingPathComponent("segmentsdb"), start: start)
        try await testTiming(in: root.appendingPathComponent("timingdb"), start: start)
        try await testWindow(in: root.appendingPathComponent("windowdb"))
        print("JOURNAL_PASS")
    }
}
