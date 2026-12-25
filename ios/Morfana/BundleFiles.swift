import UniformTypeIdentifiers
import WebKit

/// Serves the prototype's files from inside the app as morfana://app/…
/// Pages opened as plain files are not allowed to load modules or the 3D model, a scheme of our own is.
final class BundleFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "morfana"
    static let start = URL(string: "morfana://app/beta.html")!

    private let root = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true).standardizedFileURL
    private let queue = DispatchQueue(label: "files", qos: .userInitiated, attributes: .concurrent)
    private var active = Set<ObjectIdentifier>()     // main thread only: WebKit may cancel a request while its file is being read

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let id = ObjectIdentifier(task), url = task.request.url!
        active.insert(id)
        queue.async { [root] in
            let file = root.appendingPathComponent(url.path).standardizedFileURL
            let data = file.path.hasPrefix(root.path + "/") ? try? Data(contentsOf: file, options: .mappedIfSafe) : nil
            DispatchQueue.main.async {
                guard self.active.remove(id) != nil else { return }
                let headers = ["Content-Type": Self.type(of: file), "Content-Length": String(data?.count ?? 0), "Cache-Control": "no-store"]
                task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
                task.didReceive(data ?? Data())
                task.didFinish()
            }
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { active.remove(ObjectIdentifier(task)) }

    private static func type(of file: URL) -> String {
        switch file.pathExtension {
        case "html": return "text/html; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json", "webmanifest": return "application/json"
        case "woff2": return "font/woff2"
        case let other: return UTType(filenameExtension: other)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}
