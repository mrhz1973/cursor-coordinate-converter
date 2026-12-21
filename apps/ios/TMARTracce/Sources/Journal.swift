import Foundation
import SQLite3

struct Fix {
    let ms: Int64
    let lat, lon, accuracy: Double
    let altitude: Double?
    var valid: Bool {
        (-90...90).contains(lat) && (-180...180).contains(lon) &&
            accuracy.isFinite && accuracy >= 0
    }
    func meters(from p: Fix) -> Double {
        let r = Double.pi / 180
        let x = pow(sin((lat - p.lat) * r / 2), 2) +
            cos(lat * r) * cos(p.lat * r) * pow(sin((lon - p.lon) * r / 2), 2)
        return 12_742_000 * asin(sqrt(min(1, max(0, x))))
    }
}

struct Sample {
    let fix: Fix
    let segment: Int
}
struct SampleInterval {
    let startMS, endMS: Int64
    var durationMS: Int64 { endMS - startMS }
}

struct TrackGap: Identifiable {
    let interval: SampleInterval
    let crossesSegment: Bool
    var id: Int64 { interval.startMS }
}

struct TrackSegment: Identifiable {
    let number, firstMS: Int64
    let gapMS: Int64?
    var lastMS: Int64
    var count: Int
    var meters: Double?
    var id: Int64 { firstMS }
}

// Keep the previous fix only while scanning. A missing fix invalidates the
// affected sum, never a reason to join the points on either side.
private struct GPSDistance {
    private var previous: (fix: Fix, segment: Int64)?
    private(set) var meters: Double? = 0

    mutating func append(_ fix: Fix?, segment: Int64) {
        guard let fix, let total = meters else { meters = nil; return }
        if let previous, previous.segment == segment {
            meters = total + fix.meters(from: previous.fix)
        }
        previous = (fix, segment)
    }
}

// Keep one bookmark per display page, not every point or segment.
struct SegmentIndex {
    static let pageSize = 25
    fileprivate struct Bookmark {
        let firstMS: Int64
        let previousMS: Int64?
        let pointOffset: Int
    }
    fileprivate let bookmarks: [Bookmark]
    fileprivate let trackCount, pointCount: Int
    fileprivate let lastMS: Int64
    let trackID: Int64
    let count: Int
    let meters: Double?
    let range: ClosedRange<Int64>?
    var pages: Int { bookmarks.count }
}

private struct TimingText {
    private let formatter = ISO8601DateFormatter()

    init(_ timeZone: TimeZone) {
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        formatter.timeZone = timeZone
    }

    func stamp(_ ms: Int64) -> String {
        formatter.string(from: Date(timeIntervalSince1970: Double(ms) / 1000))
    }

    func seconds(_ ms: Int64) -> String {
        String(format: "%.3f", locale: Locale(identifier: "it_IT"), Double(ms) / 1000) + " s"
    }

    func line(_ title: String, _ interval: SampleInterval) -> String {
        "\(title) · \(seconds(interval.durationMS)) · \(stamp(interval.startMS)) → \(stamp(interval.endMS))"
    }

    func maxima(within: SampleInterval?, between: SampleInterval?) -> [String] {
        var lines = [String]()
        if let within { lines.append(line("Massimo nello stesso segmento", within)) }
        if let between { lines.append(line("Massimo tra segmenti", between)) }
        return lines
    }
}

struct TrackTiming {
    let firstMS, lastMS: Int64
    let segmentIndex: SegmentIndex
    var segments: Int { segmentIndex.count }
    let longestWithin, longestBreak: SampleInterval?
    let gaps: [TrackGap]
    let gapCount: Int
    static let gapThresholdMS: Int64 = 10_000
    static let gapListLimit = 5

    func summaryText(for track: Track, timeZone: TimeZone = .current) -> String {
        let text = TimingText(timeZone)
        var lines = [
            "\(track.label) · Intervalli GPS",
            "Punti \(track.count) · Segmenti con punti \(segments)",
            "Primo punto \(text.stamp(firstMS))",
            "Ultimo punto \(text.stamp(lastMS))"
        ]
        lines += text.maxima(within: longestWithin, between: longestBreak)
        if !gaps.isEmpty {
            let threshold = Self.gapThresholdMS / 1000
            lines.append("Intervalli da \(threshold) s · \(gaps.count) di \(gapCount) mostrati")
            lines += gaps.map { gap in
                text.line(gap.crossesSegment ? "Tra segmenti" : "Nello stesso segmento", gap.interval)
            }
        }
        return lines.joined(separator: "\n")
    }
}

struct TrackWindow {
    static let validMS: ClosedRange<Int64> = 0...253_402_300_799_999 // 1970–9999 UTC
    let startMS, endMS: Int64
    let count: Int
    let firstMS, lastMS: Int64?
    let segmentIndex: SegmentIndex?
    let longestWithin, longestBreak: SampleInterval?
    var initialWaitMS: Int64? { firstMS.map { $0 - startMS } }
    var finalWaitMS: Int64? { lastMS.map { endMS - $0 } }

    // Discard fractional seconds before converting to avoid rounding an
    // instant just before a minute boundary into the next minute.
    static func minuteRange(from start: Date, through end: Date) -> ClosedRange<Int64>? {
        func minuteStart(_ date: Date) -> Int64? {
            let seconds = date.timeIntervalSince1970
            guard seconds.isFinite, seconds >= 0, seconds < Double(validMS.upperBound + 1) / 1000 else {
                return nil
            }
            return Int64(seconds) / 60 * 60_000
        }
        guard let first = minuteStart(start), let last = minuteStart(end), first <= last else { return nil }
        return first...(last + 59_999)
    }

    func summaryText(for track: Track, timeZone: TimeZone = .current) -> String {
        let text = TimingText(timeZone)
        var lines = [
            "\(track.label) · Verifica intervallo GPS",
            "Estremi inclusi · \(text.stamp(startMS)) → \(text.stamp(endMS))",
            "Punti nell’intervallo \(count)"
        ]
        if let firstMS, let lastMS, let initialWaitMS, let finalWaitMS {
            lines.append("Primo punto \(text.stamp(firstMS))")
            lines.append("Ultimo punto \(text.stamp(lastMS))")
            lines.append("Dall’inizio al primo punto · \(text.seconds(initialWaitMS))")
            lines.append("Dall’ultimo punto alla fine · \(text.seconds(finalWaitMS))")
            lines += text.maxima(within: longestWithin, between: longestBreak)
        } else {
            lines.append("Nessun punto salvato nell’intervallo.")
        }
        return lines.joined(separator: "\n")
    }
}

struct Track: Identifiable {
    let id, start, since: Int64
    let activeMS: Int64
    let recording, saved: Bool
    let segment, count: Int
    let meters: Double
    let name: String?
    var date: Date { Date(timeIntervalSince1970: Double(start) / 1000) }
    // Keep the permanent number separate from names in copied GPS reports.
    var label: String { "Traccia \(id)" }
    var archiveDateLabel: String { date.formatted(date: .abbreviated, time: .shortened) }

    static let nameLimit = 80
    enum NameError: Error { case empty, tooLong, invalidCharacter }

    static func validatedName(_ input: String) throws -> String {
        // Bound even a single grapheme containing thousands of combining marks.
        guard input.utf8.count <= 4096 else { throw NameError.tooLong }
        for scalar in input.unicodeScalars {
            let properties = scalar.properties
            guard properties.generalCategory != .control, !properties.isBidiControl,
                  properties.generalCategory != .lineSeparator, properties.generalCategory != .paragraphSeparator,
                  scalar.value != 0xFFFE, scalar.value != 0xFFFF else { throw NameError.invalidCharacter }
        }
        let name = input.trimmingCharacters(in: .whitespaces)
        guard name.unicodeScalars.contains(where: {
            !$0.properties.isWhitespace && !$0.properties.isDefaultIgnorableCodePoint
        }) else { throw NameError.empty }
        guard name.count <= nameLimit else { throw NameError.tooLong }
        return name
    }

    func matchesArchiveSearch(_ query: String) -> Bool {
        let terms = query.split(whereSeparator: \.isWhitespace)
        guard !terms.isEmpty else { return true }
        let number = terms.count == 2 && terms.first?.localizedStandardCompare("Traccia") == .orderedSame
            ? terms.last : (terms.count == 1 ? terms.first : nil)
        if let number, let requested = Int64(number) {
            if id == requested { return true }
            // Numeric searches must not match the date or part of a different ID.
            guard let name else { return false }
            if terms.count == 2 && !name.localizedStandardContains("Traccia") { return false }
            return name.split(whereSeparator: { !$0.isNumber }).contains(number)
        }
        let text = "\(label) \(archiveDateLabel) \(name ?? "")"
        return terms.allSatisfy { text.localizedStandardContains($0) }
    }
    var parts: Int { max(1, (count + Journal.limit - 1) / Journal.limit) }
    func duration(at now: Int64) -> Int64 { activeMS + (recording ? max(0, now - since) : 0) }
}

extension Date {
    var ms: Int64 { Int64((timeIntervalSince1970 * 1000).rounded()) }
}

// One writer. Each delegate batch is committed in full before the UI reports it.
final class Journal {
    static let limit = 50_000
    static let gap: Int64 = 60_000
    enum Failure: Error { case storage, state, empty }
    private enum Value { case i(Int64), d(Double), text(String), none }
    private var db: OpaquePointer?

    init(directory: URL) throws {
        let fm = FileManager.default
        var folder = directory
        try fm.createDirectory(at: folder, withIntermediateDirectories: true)
        #if os(iOS)
        let protection = [FileAttributeKey.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]
        try fm.setAttributes(protection, ofItemAtPath: folder.path)
        var flags = URLResourceValues()
        flags.isExcludedFromBackup = true
        try folder.setResourceValues(flags)
        #endif
        let file = folder.appendingPathComponent("tracce.sqlite")
        guard sqlite3_open(file.path, &db) == SQLITE_OK else { throw Failure.storage }
        sqlite3_busy_timeout(db, 1000)
        #if os(iOS)
        try fm.setAttributes(protection, ofItemAtPath: file.path)
        #endif
        try sql("PRAGMA journal_mode=DELETE")
        try sql("PRAGMA synchronous=FULL")
        try sql("PRAGMA foreign_keys=ON")
        try sql("PRAGMA secure_delete=ON")
        try sql("""
        CREATE TABLE IF NOT EXISTS tracks(
          id INTEGER PRIMARY KEY AUTOINCREMENT, start INTEGER NOT NULL, since INTEGER NOT NULL,
          elapsed INTEGER NOT NULL DEFAULT 0, recording INTEGER NOT NULL DEFAULT 1,
          saved INTEGER NOT NULL DEFAULT 0, segment INTEGER NOT NULL DEFAULT 1,
          n INTEGER NOT NULL DEFAULT 0, meters REAL NOT NULL DEFAULT 0)
        """)
        try sql("CREATE UNIQUE INDEX IF NOT EXISTS one_open ON tracks(saved) WHERE saved=0")
        try sql("""
        CREATE TABLE IF NOT EXISTS points(
          track INTEGER REFERENCES tracks(id), ts INTEGER NOT NULL, lat REAL NOT NULL,
          lon REAL NOT NULL, accuracy REAL NOT NULL, altitude REAL, segment INTEGER NOT NULL,
          PRIMARY KEY(track,ts)) WITHOUT ROWID
        """)
        // A process restart never reactivates the GPS. Count only the observed interval.
        try sql("""
        UPDATE tracks SET recording=0, elapsed=elapsed+max(0,
          coalesce((SELECT max(ts) FROM points WHERE track=tracks.id),since)-since)
          WHERE recording=1
        """)
    }
    deinit { sqlite3_close_v2(db) }

    private func sql(_ query: String, _ args: [Value] = [], row: (OpaquePointer) -> Void = { _ in }) throws {
        var p: OpaquePointer?
        guard sqlite3_prepare_v2(db, query, -1, &p, nil) == SQLITE_OK, let s = p else { throw Failure.storage }
        defer { sqlite3_finalize(s) }
        for (k, v) in args.enumerated() {
            let i = Int32(k + 1)
            let rc: Int32
            switch v {
            case .i(let n): rc = sqlite3_bind_int64(s, i, n)
            case .d(let d): rc = sqlite3_bind_double(s, i, d)
            case .text(let value):
                rc = sqlite3_bind_text(s, i, value, -1, unsafeBitCast(-1, to: sqlite3_destructor_type.self))
            case .none: rc = sqlite3_bind_null(s, i)
            }
            guard rc == SQLITE_OK else { throw Failure.storage }
        }
        while true {
            switch sqlite3_step(s) {
            case SQLITE_ROW: row(s)
            case SQLITE_DONE: return
            default: throw Failure.storage
            }
        }
    }
    private func commit<Result>(_ body: () throws -> Result) throws -> Result {
        try sql("BEGIN IMMEDIATE")
        do {
            let result = try body()
            try sql("COMMIT")
            return result
        } catch {
            try? sql("ROLLBACK")
            throw error
        }
    }
    // Older archives must stay byte-identical until the first explicit edit.
    private func hasNames() throws -> Bool {
        var found = false
        try sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='track_names'") { _ in found = true }
        return found
    }

    private func storedName(_ row: OpaquePointer) -> String? {
        // A damaged optional field must not hide the track or corrupt the XML.
        guard sqlite3_column_type(row, 9) == SQLITE_TEXT,
              let bytes = sqlite3_column_text(row, 9) else { return nil }
        let data = UnsafeBufferPointer(start: bytes, count: Int(sqlite3_column_bytes(row, 9)))
        guard data.count <= 4096, let name = String(bytes: data, encoding: .utf8) else { return nil }
        return try? Track.validatedName(name)
    }

    func tracks(saved: Bool, id: Int64? = nil) throws -> [Track] {
        var result = [Track]()
        let named = saved ? try hasNames() : false
        let join = named ? " LEFT JOIN track_names ON track_names.track=tracks.id" : ""
        var query = "SELECT id,start,since,elapsed,recording,saved,segment,n,meters"
        if named { query += ",track_names.name" }
        query += " FROM tracks\(join) WHERE saved=?"
        var args = [Value.i(saved ? 1 : 0)]
        if let id { query += " AND id=?"; args.append(.i(id)) }
        try sql(query + " ORDER BY id DESC", args) { s in
            let i = { (n: Int32) in sqlite3_column_int64(s, n) }
            result.append(Track(id: i(0), start: i(1), since: i(2), activeMS: i(3),
                                recording: i(4) == 1, saved: i(5) == 1,
                                segment: Int(i(6)), count: Int(i(7)), meters: sqlite3_column_double(s, 8),
                                name: named ? storedName(s) : nil))
        }
        return result
    }

    @discardableResult
    func renameSaved(_ id: Int64, to input: String?) throws -> Track {
        let name = try input.map(Track.validatedName)
        return try commit {
            guard try !tracks(saved: true, id: id).isEmpty else { throw Failure.state }
            if let name {
                try sql("""
                    CREATE TABLE IF NOT EXISTS track_names(
                      track INTEGER PRIMARY KEY REFERENCES tracks(id) ON DELETE CASCADE,
                      name TEXT NOT NULL)
                    """)
                try sql("""
                    INSERT INTO track_names(track,name) VALUES(?,?)
                    ON CONFLICT(track) DO UPDATE SET name=excluded.name
                    """, [.i(id), .text(name)])
            } else if try hasNames() {
                try sql("DELETE FROM track_names WHERE track=?", [.i(id)])
            }
            guard let updated = try tracks(saved: true, id: id).first, updated.name == name else {
                throw Failure.storage
            }
            return updated
        }
    }

    @MainActor
    func timing(_ track: Track) async throws -> TrackTiming {
        let scan = try await scanTiming(track, in: nil)
        guard let timing = scan.timing else { throw Failure.state }
        return timing
    }

    @MainActor
    func timing(_ track: Track, startMS: Int64, endMS: Int64) async throws -> TrackWindow {
        guard TrackWindow.validMS.contains(startMS), TrackWindow.validMS.contains(endMS),
              startMS <= endMS else { throw Failure.state }
        let scan = try await scanTiming(track, in: startMS...endMS)
        return TrackWindow(startMS: startMS, endMS: endMS, count: scan.count,
                           firstMS: scan.timing?.firstMS, lastMS: scan.timing?.lastMS,
                           segmentIndex: scan.timing?.segmentIndex,
                           longestWithin: scan.timing?.longestWithin, longestBreak: scan.timing?.longestBreak)
    }

    private static func distanceFix(_ row: OpaquePointer, ms: Int64) -> Fix? {
        // sqlite3_column_double also accepts nonnumeric text as zero.
        for column: Int32 in 2...4 {
            let type = sqlite3_column_type(row, column)
            guard type == SQLITE_FLOAT || type == SQLITE_INTEGER else { return nil }
        }
        let fix = Fix(ms: ms, lat: sqlite3_column_double(row, 2), lon: sqlite3_column_double(row, 3),
                      accuracy: sqlite3_column_double(row, 4), altitude: nil)
        return fix.valid ? fix : nil
    }

    // Release each statement before yielding so an ongoing recording can commit.
    // A page has inclusive bounds. A summary still validates the entire track,
    // including rows outside the selected minutes.
    @MainActor
    private func scanTimes(trackID: Int64, trackCount: Int, expected: Int,
                           bounds: ClosedRange<Int64>? = nil, visit: (Int64, Int64, Fix?) -> Void) async throws {
        var cursor = (bounds?.lowerBound ?? 0) - 1
        var previousSegment: Int64 = 0
        var scanned = 0
        while scanned < expected {
            try Task.checkCancellation()
            let before = scanned
            // Probe one extra row on the final batch, including at an exact boundary.
            let remaining = expected - scanned
            let limit = remaining <= 2048 ? remaining + 1 : 2048
            var valid = true
            var args = [Value.i(trackID), .i(cursor)]
            if let bounds { args.append(.i(bounds.upperBound)) }
            args += [.i(trackID), .i(Int64(trackCount)), .i(Int64(limit))]
            try sql("""
                SELECT ts,segment,lat,lon,accuracy FROM points WHERE track=? AND ts>? AND ts>=0
                \(bounds == nil ? "" : "AND ts<=?")
                AND EXISTS (SELECT 1 FROM tracks WHERE id=? AND saved=1 AND n=?)
                ORDER BY ts LIMIT ?
                """, args) { row in
                // SQLite can coerce text to zero. Validate before conversion.
                guard sqlite3_column_type(row, 0) == SQLITE_INTEGER,
                      sqlite3_column_type(row, 1) == SQLITE_INTEGER else { valid = false; return }
                let ms = sqlite3_column_int64(row, 0)
                let segment = sqlite3_column_int64(row, 1)
                guard segment > 0, segment >= previousSegment else { valid = false; return }
                previousSegment = segment
                scanned += 1
                cursor = ms
                visit(ms, segment, Self.distanceFix(row, ms: ms))
            }
            guard valid, scanned > before, scanned <= expected else { throw Failure.state }
            if scanned < expected { await Task.yield() }
        }
        try Task.checkCancellation()
    }

    @MainActor
    private func scanTiming(_ track: Track, in range: ClosedRange<Int64>?) async throws
        -> (timing: TrackTiming?, count: Int) {
        guard track.saved, track.count > 0 else { throw Failure.state }
        var first: Int64?
        var previous: (ms: Int64, segment: Int64)?
        var within, between: SampleInterval?
        var gaps = [TrackGap]()
        var bookmarks = [SegmentIndex.Bookmark]()
        var gapCount = 0
        var count = 0, segments = 0
        var lastScanned: Int64 = 0
        var distance = GPSDistance()
        try await scanTimes(trackID: track.id, trackCount: track.count, expected: track.count) { ms, segment, fix in
            lastScanned = ms
            if let range, !range.contains(ms) { return }
            distance.append(fix, segment: segment)
            if previous?.segment != segment {
                if segments.isMultiple(of: SegmentIndex.pageSize) {
                    bookmarks.append(.init(firstMS: ms, previousMS: previous?.ms, pointOffset: count))
                }
                segments += 1
            }
            if let last = previous {
                let interval = SampleInterval(startMS: last.ms, endMS: ms)
                let crossesSegment = segment != last.segment
                if range == nil && interval.durationMS >= TrackTiming.gapThresholdMS {
                    gapCount += 1
                    // Scan chronologically. Insert after equal durations so
                    // ties keep their original order across read pages.
                    let index = gaps.firstIndex { $0.interval.durationMS < interval.durationMS } ?? gaps.endIndex
                    if index < TrackTiming.gapListLimit {
                        gaps.insert(TrackGap(interval: interval, crossesSegment: crossesSegment), at: index)
                        if gaps.count > TrackTiming.gapListLimit { gaps.removeLast() }
                    }
                }
                if !crossesSegment {
                    if interval.durationMS > (within?.durationMS ?? 0) { within = interval }
                } else {
                    if interval.durationMS > (between?.durationMS ?? 0) { between = interval }
                }
            } else {
                first = ms
            }
            previous = (ms, segment)
            count += 1
        }
        if range != nil && !TrackWindow.validMS.contains(lastScanned) { throw Failure.state }
        guard let first, let last = previous else { return (nil, 0) }
        let index = SegmentIndex(bookmarks: bookmarks, trackCount: track.count, pointCount: count,
                                 lastMS: last.ms, trackID: track.id, count: segments,
                                 meters: distance.meters, range: range)
        let timing = TrackTiming(firstMS: first, lastMS: last.ms, segmentIndex: index,
                                 longestWithin: within, longestBreak: between, gaps: gaps, gapCount: gapCount)
        return (timing, count)
    }

    @MainActor
    func segmentPage(_ index: SegmentIndex, page: Int) async throws -> [TrackSegment] {
        guard index.bookmarks.indices.contains(page) else { throw Failure.state }
        let start = index.bookmarks[page]
        let next = page + 1 < index.pages ? index.bookmarks[page + 1] : nil
        let endMS = next?.previousMS ?? index.lastMS
        let expected = (next?.pointOffset ?? index.pointCount) - start.pointOffset
        guard TrackWindow.validMS.contains(endMS) else { throw Failure.state }
        var rows = [TrackSegment]()
        var distance = GPSDistance()
        try await scanTimes(trackID: index.trackID, trackCount: index.trackCount, expected: expected,
                            bounds: start.firstMS...endMS) { ms, number, fix in
            if rows.last?.number != number { distance = GPSDistance() }
            distance.append(fix, segment: number)
            if rows.last?.number == number {
                let i = rows.count - 1
                rows[i].lastMS = ms
                rows[i].count += 1
                rows[i].meters = distance.meters
            } else {
                let prior = rows.last?.lastMS ?? start.previousMS
                rows.append(TrackSegment(number: number, firstMS: ms, gapMS: prior.map { ms - $0 },
                                         lastMS: ms, count: 1, meters: distance.meters))
            }
        }
        let expectedRows = min(SegmentIndex.pageSize, index.count - page * SegmentIndex.pageSize)
        guard rows.count == expectedRows, rows.first?.firstMS == start.firstMS,
              rows.last?.lastMS == endMS else { throw Failure.state }
        return rows
    }

    // Sum only intervals between consecutive samples within a segment.
    // Restore once at open/resume. No schema migration or per-fix scan.
    func sampleDuration(_ id: Int64) throws -> Int64 {
        var duration: Int64 = 0
        try sql("SELECT coalesce(sum(span),0) FROM (SELECT max(ts)-min(ts) AS span FROM points WHERE track=? GROUP BY segment)",
                [.i(id)]) { duration = sqlite3_column_int64($0, 0) }
        return duration
    }
    private(set) var batchSampleMS: Int64 = 0
    func current() throws -> Track? { try tracks(saved: false).first }

    func start(_ now: Int64) throws {
        try commit {
            if let t = try current() {
                guard !t.recording else { throw Failure.state }
                try sql("UPDATE tracks SET recording=1,since=?,segment=segment+1 WHERE id=?", [.i(now), .i(t.id)])
            } else {
                try sql("INSERT INTO tracks(start,since) VALUES(?,?)", [.i(now), .i(now)])
            }
        }
    }
    func end(_ now: Int64, save: Bool) throws {
        try commit {
            guard let t = try current() else { throw Failure.state }
            if save && t.count == 0 {
                try sql("DELETE FROM tracks WHERE id=? AND n=0", [.i(t.id)])
            } else {
                try sql("UPDATE tracks SET elapsed=?,recording=0,saved=? WHERE id=?",
                        [.i(t.duration(at: now)), .i(save ? 1 : 0), .i(t.id)])
            }
        }
    }
    func samples(_ id: Int64, limit: Int = 400, offset: Int = 0, newest: Bool = true,
                 after: Int64 = 0) throws -> [Sample] {
        var points = [Sample]()
        let order = newest ? "DESC" : "ASC"
        try sql("SELECT ts,lat,lon,accuracy,altitude,segment FROM points WHERE track=? AND ts>? ORDER BY ts \(order) LIMIT ? OFFSET ?",
                [.i(id), .i(after), .i(Int64(limit)), .i(Int64(offset))]) { s in
            let d = { (n: Int32) in sqlite3_column_double(s, n) }
            let p = Fix(ms: sqlite3_column_int64(s, 0), lat: d(1), lon: d(2), accuracy: d(3),
                        altitude: sqlite3_column_type(s, 4) == SQLITE_NULL ? nil : d(4))
            points.append(Sample(fix: p, segment: Int(sqlite3_column_int(s, 5))))
        }
        if newest { points.reverse() }
        return points
    }
    @discardableResult func append(_ fixes: [Fix], now: Int64) throws -> Int {
        var n = 0
        var added: Int64 = 0
        try commit {
            guard let t = try current(), t.recording else { throw Failure.state }
            var prior = try samples(t.id, limit: 1).last
            var segment = t.segment
            var distance = t.meters
            for p in fixes.sorted(by: { $0.ms < $1.ms }) {
                guard p.valid, p.ms >= t.since, p.ms <= now + 1000, p.ms > (prior?.fix.ms ?? 0) else { continue }
                if let last = prior, segment == last.segment {
                    if p.ms - last.fix.ms > Self.gap { segment += 1 }
                    else { distance += p.meters(from: last.fix); added += p.ms - last.fix.ms }
                }
                let alt = p.altitude.flatMap { $0.isFinite ? Value.d($0) : nil } ?? .none
                try sql("INSERT INTO points VALUES(?,?,?,?,?,?,?)", [
                    .i(t.id), .i(p.ms), .d(p.lat), .d(p.lon), .d(p.accuracy), alt, .i(Int64(segment))
                ])
                prior = Sample(fix: p, segment: segment)
                n += 1
            }
            if n > 0 {
                try sql("UPDATE tracks SET segment=?,n=n+?,meters=? WHERE id=?",
                        [.i(Int64(segment)), .i(Int64(n)), .d(distance), .i(t.id)])
            }
        }
        batchSampleMS = added
        return n
    }

    func removeSaved(_ id: Int64) throws {
        try commit {
            try sql("DELETE FROM points WHERE track=? AND EXISTS (SELECT 1 FROM tracks WHERE id=? AND saved=1)",
                    [.i(id), .i(id)])
            try sql("DELETE FROM tracks WHERE id=? AND saved=1", [.i(id)])
            guard sqlite3_changes(db) == 1 else { throw Failure.state }
        }
    }

    func gpx(_ track: Track, part: Int) throws -> Data {
        guard track.saved, let track = try tracks(saved: true, id: track.id).first,
              (0..<track.parts).contains(part) else { throw Failure.state }
        let points = try samples(track.id, limit: Self.limit, offset: part * Self.limit, newest: false)
        guard !points.isEmpty else { throw Failure.empty }
        let clock = ISO8601DateFormatter()
        clock.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let suffix = track.parts > 1 ? " · \(part + 1)/\(track.parts)" : ""
        var title = ""
        for scalar in (track.name ?? track.label).unicodeScalars {
            switch scalar {
            case "&": title += "&amp;"
            case "<": title += "&lt;"
            case ">": title += "&gt;"
            case "\"": title += "&quot;"
            case "'": title += "&apos;"
            default: title.unicodeScalars.append(scalar)
            }
        }
        var xml = """
        <?xml version="1.0" encoding="UTF-8"?>
        <gpx version="1.1" creator="TMAR Tracce" xmlns="http://www.topografix.com/GPX/1/1">
        <trk><name>\(title)\(suffix)</name>
        """
        func decimal(_ d: Double) -> String { String(format: "%.8f", d) }
        var segment: Int?
        for p in points {
            if segment != p.segment {
                if segment != nil { xml += "</trkseg>\n" }
                xml += "<trkseg>\n"
                segment = p.segment
            }
            let f = p.fix
            let time = clock.string(from: Date(timeIntervalSince1970: Double(f.ms) / 1000))
            xml += "<trkpt lat=\"\(decimal(f.lat))\" lon=\"\(decimal(f.lon))\">"
            if let alt = f.altitude { xml += "<ele>\(decimal(alt))</ele>" }
            xml += "<time>\(time)</time></trkpt>\n"
        }
        xml += "</trkseg></trk></gpx>\n"
        return Data(xml.utf8)
    }
}
