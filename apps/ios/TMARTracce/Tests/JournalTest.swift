import Foundation
import SQLite3

@main
struct JournalTest {
    static func check(_ value: @autoclosure () throws -> Bool, _ message: String) throws {
        if try !value() { fatalError(message) }
    }
    static func main() throws {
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
        for i in 0..<large.parts {
            try j.gpx(large, part: i).write(to: root.appendingPathComponent("large\(i).gpx"))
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
        print("JOURNAL_PASS")
    }
}
