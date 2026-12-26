import UIKit
import WebKit

/// The whole app: one full-screen web view with the prototype, plus the few things a page cannot do by itself.
final class WebController: UIViewController {
    private var web: WKWebView!
    private var dark = true { didSet { setNeedsStatusBarAppearanceUpdate() } }
    override var preferredStatusBarStyle: UIStatusBarStyle { dark ? .lightContent : .darkContent }

    /// No page zoom, and the clock on top follows the colours of the screen below it.
    private static let setup = """
    document.querySelector('meta[name=viewport]').content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
    (() => {
      const bar = document.querySelector('.status'), theme = document.querySelector('meta[name=theme-color]');
      const tell = () => window.webkit.messageHandlers.status.postMessage(bar.classList.contains('on-dark') || window.MFAPP.S.mode === 'dark');
      const watch = new MutationObserver(tell); watch.observe(bar, { attributes: true }); watch.observe(theme, { attributes: true }); tell();
    })();
    """

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Launch")
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(BundleFiles(), forURLScheme: BundleFiles.scheme)
        config.userContentController.addUserScript(WKUserScript(source: Self.setup, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        config.userContentController.add(self, name: "status")
        config.userContentController.add(self, name: "share")

        web = WKWebView(frame: view.bounds, configuration: config)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = .clear
        web.navigationDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif
        view.addSubview(web)
        web.load(URLRequest(url: BundleFiles.start))

        // WebKit can leave the page pushed up after typing
        NotificationCenter.default.addObserver(forName: UIResponder.keyboardDidHideNotification, object: nil, queue: .main) { [weak self] _ in
            self?.web.scrollView.setContentOffset(.zero, animated: true)
        }
    }

    /// A picture or a clip made by the page, as a data URL.
    private func share(_ dataURL: String) {
        guard let comma = dataURL.firstIndex(of: ","), let data = Data(base64Encoded: String(dataURL[dataURL.index(after: comma)...])) else { return }
        let item: Any
        if dataURL.hasPrefix("data:video/") {
            // the share sheet offers "Save Video" only for a file
            let file = FileManager.default.temporaryDirectory.appendingPathComponent("morfana-avatar.mp4")
            do { try data.write(to: file, options: .atomic) } catch { return }
            item = file
        } else {
            guard let image = UIImage(data: data) else { return }
            item = image
        }
        let sheet = UIActivityViewController(activityItems: [item], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        present(sheet, animated: true)
    }
}

extension WebController: WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "status": dark = message.body as? Bool ?? false
        case "share": if let url = message.body as? String { share(url) }
        default: break
        }
    }
}

extension WebController: WKNavigationDelegate {
    /// Links to the outside open in Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.navigationType == .linkActivated, let url = action.request.url, url.scheme != BundleFiles.scheme else { return decisionHandler(.allow) }
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    /// iOS may stop the page of a sleeping app to free memory.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: BundleFiles.start)) }
}
