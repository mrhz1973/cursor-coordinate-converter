import WebKit
import AppKit

// Run each unmodified spatial codec on an ephemeral WebKit page without loading GIS or a server.
@MainActor
final class CodecCheck: NSObject, WKNavigationDelegate {
    let web: WKWebView
    let dir: URL
    let cases: [(String, String)]
    var index = 0
    var finished = false
    init(_ dir: URL, names: [String]) {
        self.dir = dir
        cases = ["337", "345"].flatMap { build in names.map { (build, $0) } }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        web = WKWebView(frame: .zero, configuration: config)
        super.init()
        web.navigationDelegate = self
        web.loadHTMLString("<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'\">",
                           baseURL: URL(string: "https://tmar.invalid/"))
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { next() }
    func next() {
        guard index < cases.count else { finished = true; return }
        let (build, name) = cases[index]
        let script = try! String(contentsOf: dir.appendingPathComponent(build + ".js"), encoding: .utf8)
        let xml = try! String(contentsOf: dir.appendingPathComponent(name), encoding: .utf8)
        let test = """
        const result = createSpatialTrackCodec().parse(xml,'gpx');
        const s = result.tracks[0].segments, p = s.flatMap(g => g.points);
        if (result.tracks.length !== 1 || p.length !== result.pointCount || !p.every(a => !!a.time)) throw Error('metadata');
        if (xml.includes('<name>Traccia 1</name>') && p.length === 7 && p[0].altitude !== 10.75) throw Error('elevation');
        return [result.pointCount, s.length, new Set(p.map(a=>a.time)).size];
        """
        web.callAsyncJavaScript(script + "\n" + test, arguments: ["xml": xml], in: nil, in: .page) { result in
            switch result {
            case .success(let value):
                guard let counts = value as? [Int], counts.count == 3, counts[0] == counts[2] else { exit(3) }
                print("CODEC", build, name, counts[0], counts[1])
                self.index += 1
                self.next()
            case .failure(let error):
                print("CODEC_ERROR", build, name, String(describing: error).prefix(350))
                exit(2)
            }
        }
    }
}

MainActor.assumeIsolated {
    _ = NSApplication.shared
    let args = CommandLine.arguments
    let check = CodecCheck(URL(filePath: args[1], directoryHint: .isDirectory), names: Array(args.dropFirst(2)))
    let deadline = Date().addingTimeInterval(120)
    while !check.finished && Date() < deadline { RunLoop.main.run(until: Date().addingTimeInterval(0.1)) }
    if !check.finished { exit(4) }
}
