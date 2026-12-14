// Simulator-only UI test host. No GPS entitlement, native sensor, or release signing.
#if !targetEnvironment(simulator)
#error("iOS simulator required")
#endif
import Foundation
import UIKit
import WebKit

@main
final class Harness: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let cfg = UISceneConfiguration(name: nil, sessionRole: session.role)
        cfg.delegateClass = Session.self
        return cfg
    }
}

final class Session: UIResponder, UIWindowSceneDelegate, WKNavigationDelegate {
    var window: UIWindow?
    var web: WKWebView?
    var entry: URL?
    var phase = "start"
    var background = false
    var began = false
    private let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    private func path(_ stage:String) -> URL {
        return directory.appendingPathComponent("gis-check-" + stage + ".json")
    }
    private func store(_ stage:String, _ row:[String:Any]) {
        guard let bytes = try? JSONSerialization.data(withJSONObject:row) else { return }
        try? bytes.write(to:path(stage),options:.atomic)
    }
    private func fail(_ name:String) { store(phase,["ok":false,"reason":name]) }
    func scene(_ scene:UIScene, willConnectTo session:UISceneSession, options:UIScene.ConnectionOptions) {
        guard let host=scene as? UIWindowScene else { return }
        guard let step=CommandLine.arguments.first(where:{["start","partial","complete"].contains($0)}) else { return }
        phase=step
        guard let addr=Bundle.main.object(forInfoDictionaryKey:"GISLoopback") as? String,
              let url=URL(string:addr), url.scheme=="http",url.host=="127.0.0.1",url.path=="/gis",
              url.port != nil,url.user==nil,url.password==nil,url.query==nil,url.fragment==nil,
              let script=Bundle.main.url(forResource:"checks",withExtension:"js"),
              let source=try? String(contentsOf:script,encoding:.utf8) else { fail("fixture configuration");return }
        entry=url
        let cfg=WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.userContentController.addUserScript(WKUserScript(source:source,injectionTime:.atDocumentStart,
                                                            forMainFrameOnly:true))
        let appWindow=UIWindow(windowScene:host)
        let root=UIViewController()
        let page=WKWebView(frame:host.coordinateSpace.bounds,configuration:cfg)
        page.navigationDelegate=self
        web=page
        root.view=page
        appWindow.rootViewController=root
        window=appWindow
        appWindow.makeKeyAndVisible()
        page.load(URLRequest(url:url,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:25))
    }
    func webView(_ view:WKWebView,decidePolicyFor action:WKNavigationAction,
                 decisionHandler:@escaping (WKNavigationActionPolicy)->Void) {
        decisionHandler(action.request.url == entry ? .allow : .cancel)
    }
    func webView(_ view:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
        fail("provisional navigation \((error as NSError).code)")
    }
    func webView(_ view:WKWebView,didFail navigation:WKNavigation!,withError error:Error){
        fail("navigation \((error as NSError).code)")
    }
    func webViewWebContentProcessDidTerminate(_ view:WKWebView) { fail("web process ended") }
    func webView(_ view:WKWebView,didFinish navigation:WKNavigation!){
        guard !began else {fail("unexpected document");return}
        began=true
        test(phase)
    }
    func sceneDidEnterBackground(_ scene:UIScene){
        if phase=="start" && began {
            background=true
            store("away",["ok":true,"state":"enteredBackground"])
        }
    }
    func sceneDidBecomeActive(_ scene:UIScene){
        guard phase=="start" && background else {return}
        phase="return"
        test(phase)
    }
    private func test(_ stage:String){
        let inputs=["return":"start","partial":"return","complete":"partial"]
        var prior:[String:Any]=[:]
        if let previous=inputs[stage] {
            guard let b=try? Data(contentsOf:path(previous)),
                  let p=try? JSONSerialization.jsonObject(with:b) as? [String:Any],
                  (p["ok"] as? Bool)==true else { fail("prior stage");return }
            prior=p
        }
        web?.callAsyncJavaScript("return await window.iosFieldCheck(stage,prior)",
            arguments:["stage":stage,"prior":prior],in:nil,in:.page){ [weak self] result in
            guard let self=self else { return }
            switch result {
            case .success(let value):
                guard let obj=value as? [String:Any] else {self.fail("no result");return}
                self.store(stage,obj)
            case .failure(let error):
                let e=error as NSError
                self.fail("WebKit \(e.code): \(e.localizedDescription.prefix(110))")
            }
        }
    }
}
